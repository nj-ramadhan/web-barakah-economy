import os
import uuid
from decimal import Decimal
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.files.storage import default_storage
from django.core.validators import validate_email as django_validate_email
from django.db.models import F, Q
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.text import slugify
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.parsers import JSONParser, MultiPartParser, FormParser
from rest_framework.permissions import AllowAny, BasePermission
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    InvitationAsset,
    InvitationTemplate,
    InvitationLandingSetting,
    InvitationReferrer,
    DigitalInvitation,
    InvitationRsvp,
    InvitationOrder,
    generate_unique_invitation_code,
    normalize_wa_number,
    parse_package_price_amount,
)
from .excel_export import build_rsvp_xlsx_bytes, build_rsvp_csv_text
from .presets import ensure_starter_templates
from .serializers import (
    InvitationAssetSerializer,
    InvitationTemplateSerializer,
    InvitationLandingSettingSerializer,
    InvitationReferrerSerializer,
    DigitalInvitationSerializer,
    PublicDigitalInvitationSerializer,
    InvitationRsvpSerializer,
    InvitationOrderSerializer,
)


def is_full_invitation_admin(user):
    """Return True if user is a full admin (can see all orders/clients and assign claim rights)."""
    if not user or not user.is_authenticated:
        return False
    if user.is_superuser or user.is_staff or getattr(user, 'role', '') == 'admin' or getattr(user, 'username', '') == 'admin':
        return True
    if hasattr(user, 'has_menu_access') and user.has_menu_access('*'):
        return True
    return False


class HasInvitationAdminAccess(BasePermission):
    """Allow Superusers, Staff, role='admin', or users granted 'digital_invitations' menu."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_superuser or user.is_staff or getattr(user, 'role', '') == 'admin':
            return True
        if hasattr(user, 'has_menu_access') and (
            user.has_menu_access('digital_invitations') or user.has_menu_access('*')
        ):
            return True
        return False


class InvitationAssetViewSet(viewsets.ModelViewSet):
    queryset = InvitationAsset.objects.all()
    serializer_class = InvitationAssetSerializer
    permission_classes = [HasInvitationAdminAccess]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        qs = super().get_queryset()
        category = self.request.query_params.get('category')
        if category and category != 'all':
            qs = qs.filter(category=category)
        return qs

    def perform_create(self, serializer):
        uploaded = self.request.FILES.get('file')
        name = self.request.data.get('name') or (uploaded.name if uploaded else 'Asset')
        serializer.save(uploaded_by=self.request.user, name=name)

    def perform_destroy(self, instance):
        if not is_full_invitation_admin(self.request.user) and instance.uploaded_by_id != self.request.user.id:
            raise PermissionDenied("Hanya Admin atau pengunggah aset yang dapat menghapus aset ini.")
        instance.delete()


class InvitationTemplateViewSet(viewsets.ModelViewSet):
    queryset = InvitationTemplate.objects.all()
    serializer_class = InvitationTemplateSerializer
    permission_classes = [HasInvitationAdminAccess]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def list(self, request, *args, **kwargs):
        ensure_starter_templates()
        return super().list(request, *args, **kwargs)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def perform_update(self, serializer):
        obj = self.get_object()
        if not is_full_invitation_admin(self.request.user) and obj.created_by_id != self.request.user.id:
            raise PermissionDenied("Template master hanya dapat diubah oleh Admin atau pembuat template. Silakan duplikasi untuk membuat versi Anda.")
        serializer.save()

    def perform_destroy(self, instance):
        if not is_full_invitation_admin(self.request.user) and instance.created_by_id != self.request.user.id:
            raise PermissionDenied("Template master hanya dapat dihapus oleh Admin atau pembuat template.")
        instance.delete()

    @action(detail=True, methods=['post'])
    def duplicate(self, request, pk=None):
        tpl = self.get_object()
        new_name = f"{tpl.name} (Salinan)"
        base_slug = slugify(new_name) or 'template-salinan'
        slug = base_slug
        idx = 1
        while InvitationTemplate.objects.filter(slug=slug).exists():
            idx += 1
            slug = f"{base_slug}-{idx}"
        thumb_url = tpl.thumbnail.url if tpl.thumbnail else (tpl.thumbnail_url or '')
        cloned = InvitationTemplate.objects.create(
            name=new_name,
            slug=slug,
            category=tpl.category,
            description=tpl.description,
            thumbnail_url=thumb_url,
            design_config=tpl.design_config,
            is_active=True,
            is_system_preset=False,
            created_by=request.user,
        )
        return Response(self.get_serializer(cloned).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['post'])
    def seed_presets(self, request):
        from .presets import STARTER_TEMPLATES
        created_names = []
        for tpl in STARTER_TEMPLATES:
            _, created = InvitationTemplate.objects.get_or_create(
                slug=tpl['slug'],
                defaults={
                    'name': tpl['name'],
                    'category': tpl['category'],
                    'description': tpl['description'],
                    'design_config': tpl['design_config'],
                    'is_active': True,
                    'is_system_preset': True,
                    'created_by': request.user,
                },
            )
            if created:
                created_names.append(tpl['name'])
        return Response({'seeded': created_names, 'count': len(created_names)})


class DigitalInvitationViewSet(viewsets.ModelViewSet):
    queryset = DigitalInvitation.objects.select_related('template', 'assigned_pic').all()
    serializer_class = DigitalInvitationSerializer
    permission_classes = [HasInvitationAdminAccess]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if not is_full_invitation_admin(user):
            qs = qs.filter(Q(assigned_pic__user=user) | Q(created_by=user))
        else:
            pic_id = self.request.query_params.get('pic_id')
            if pic_id and str(pic_id).isdigit():
                qs = qs.filter(assigned_pic_id=int(pic_id))

        status_filter = self.request.query_params.get('status')
        search = self.request.query_params.get('q', '').strip()
        if status_filter and status_filter != 'all':
            qs = qs.filter(status=status_filter)
        if search:
            qs = qs.filter(
                Q(title__icontains=search)
                | Q(client_name__icontains=search)
                | Q(unique_code__icontains=search)
                | Q(slug__icontains=search)
            )
        return qs

    def perform_create(self, serializer):
        user = self.request.user
        source_order_id = self.request.data.get('source_order_id') or self.request.query_params.get('order_id')
        source_order = None
        if source_order_id:
            source_order = InvitationOrder.objects.filter(id=source_order_id).first() if str(source_order_id).isdigit() else None
            if not source_order:
                raise PermissionDenied("Pesanan sumber tidak ditemukan.")
            if not is_full_invitation_admin(user) and (not source_order.assigned_pic or source_order.assigned_pic.user_id != user.id):
                raise PermissionDenied("Anda hanya dapat memproses pesanan yang menjadi hak klaim Anda.")

        assigned_pic = serializer.validated_data.get('assigned_pic')
        if not is_full_invitation_admin(user):
            # PIC / referral operator can only assign to their own PIC profile
            if source_order and source_order.assigned_pic and source_order.assigned_pic.user_id == user.id:
                assigned_pic = source_order.assigned_pic
            elif assigned_pic and assigned_pic.user_id == user.id:
                pass
            else:
                assigned_pic = (
                    InvitationReferrer.objects.filter(user=user, is_active=True).first()
                    or InvitationReferrer.objects.filter(user=user).first()
                )
        elif source_order and not assigned_pic and source_order.assigned_pic:
            assigned_pic = source_order.assigned_pic

        inv = serializer.save(created_by=user, assigned_pic=assigned_pic)
        if source_order:
            source_order.invitation = inv
            source_order.fulfillment_status = 'completed' if inv.status == 'published' else 'in_progress'
            source_order.save(update_fields=['invitation', 'fulfillment_status', 'updated_at'])

    def perform_update(self, serializer):
        user = self.request.user
        existing = self.get_object()
        if not is_full_invitation_admin(user):
            # Non-admin PIC cannot reassign invitation away from themselves or to another PIC
            inv = serializer.save(assigned_pic=existing.assigned_pic)
        else:
            inv = serializer.save()

        if inv.status == 'published':
            inv.source_orders.filter(fulfillment_status__in=['new', 'followed_up', 'in_progress']).update(
                fulfillment_status='completed'
            )

    @action(detail=False, methods=['get'])
    def generate_code(self, request):
        return Response({'unique_code': generate_unique_invitation_code()})

    @action(detail=False, methods=['post'], parser_classes=[MultiPartParser, FormParser])
    def upload_media(self, request):
        """Upload client photo, gallery image, or audio file and return its accessible URL."""
        uploaded = request.FILES.get('file')
        if not uploaded:
            return Response({'error': 'File wajib disertakan.'}, status=status.HTTP_400_BAD_REQUEST)
        folder = request.data.get('folder', 'clients')
        safe_folder = 'clients' if folder not in ('clients', 'gallery', 'music', 'templates') else folder
        ext = os.path.splitext(uploaded.name)[1].lower()[:12]
        filename = f"invitations/{safe_folder}/{uuid.uuid4().hex}{ext}"
        saved_path = default_storage.save(filename, uploaded)
        url = default_storage.url(saved_path)
        return Response({'url': url, 'path': saved_path, 'name': uploaded.name}, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def duplicate(self, request, pk=None):
        inv = self.get_object()
        new_code = generate_unique_invitation_code()
        cloned = DigitalInvitation.objects.create(
            template=inv.template,
            unique_code=new_code,
            slug=inv.slug,
            title=f"{inv.title} (Salinan)",
            client_name=inv.client_name,
            client_phone=inv.client_phone,
            event_category=inv.event_category,
            status='draft',
            client_data=inv.client_data,
            custom_design=inv.custom_design,
            created_by=request.user,
        )
        return Response(self.get_serializer(cloned).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['get'])
    def rsvps(self, request, pk=None):
        inv = self.get_object()
        qs = inv.rsvps.all()
        return Response(InvitationRsvpSerializer(qs, many=True).data)

    @action(detail=True, methods=['patch'], url_path='rsvps/(?P<rsvp_id>[^/.]+)')
    def manage_rsvp(self, request, pk=None, rsvp_id=None):
        inv = self.get_object()
        rsvp = get_object_or_404(InvitationRsvp, id=rsvp_id, invitation=inv)
        if 'is_visible' in request.data:
            rsvp.is_visible = bool(request.data.get('is_visible'))
            rsvp.save(update_fields=['is_visible'])
        return Response(InvitationRsvpSerializer(rsvp).data)

    @action(detail=True, methods=['delete'], url_path='rsvps/(?P<rsvp_id>[^/.]+)/delete')
    def delete_rsvp(self, request, pk=None, rsvp_id=None):
        inv = self.get_object()
        rsvp = get_object_or_404(InvitationRsvp, id=rsvp_id, invitation=inv)
        rsvp.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=['get'], url_path='export-rsvp')
    def export_rsvp(self, request, pk=None):
        inv = self.get_object()
        qs = inv.rsvps.all()
        attendance_filter = (request.query_params.get('attendance') or '').strip()
        if attendance_filter in ('hadir', 'tidak_hadir', 'ragu'):
            qs = qs.filter(attendance=attendance_filter)

        fmt = (request.query_params.get('export_format') or request.query_params.get('file_format') or request.query_params.get('format') or 'xlsx').strip().lower()
        safe_slug = slugify(inv.slug or inv.unique_code or 'undangan') or 'undangan'
        if fmt == 'csv':
            csv_text = build_rsvp_csv_text(inv, qs, include_visibility=True)
            resp = HttpResponse(csv_text.encode('utf-8'), content_type='text/csv; charset=utf-8')
            resp['Content-Disposition'] = f'attachment; filename="rsvp_ucapan_{safe_slug}_{inv.unique_code}.csv"'
            return resp

        xlsx_bytes = build_rsvp_xlsx_bytes(inv, qs, include_visibility=True)
        resp = HttpResponse(
            xlsx_bytes,
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        )
        resp['Content-Disposition'] = f'attachment; filename="rsvp_ucapan_{safe_slug}_{inv.unique_code}.xlsx"'
        return resp


class PublicInvitationDetailView(APIView):
    """Public endpoint: GET /api/invitations/public/<unique_code>/<slug>/"""
    permission_classes = [AllowAny]

    def get(self, request, unique_code, slug):
        clean_slug = str(slug or '').split('&', 1)[0].strip()
        inv = DigitalInvitation.objects.select_related('template').filter(
            unique_code__iexact=unique_code.strip(),
            slug__iexact=clean_slug,
        ).first()
        if not inv:
            return Response({'detail': 'Undangan tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)

        is_admin = (
            request.user
            and request.user.is_authenticated
            and (
                request.user.is_staff
                or getattr(request.user, 'role', '') == 'admin'
                or (
                    hasattr(request.user, 'has_menu_access')
                    and (
                        request.user.has_menu_access('digital_invitations')
                        or request.user.has_menu_access('*')
                    )
                )
            )
        )
        if inv.status != 'published' and not is_admin:
            return Response({'detail': 'Undangan sedang dalam mode draft atau arsip.'}, status=status.HTTP_404_NOT_FOUND)

        if not request.query_params.get('preview'):
            DigitalInvitation.objects.filter(pk=inv.pk).update(views_count=F('views_count') + 1)
            inv.refresh_from_db(fields=['views_count'])

        serializer = PublicDigitalInvitationSerializer(inv)
        return Response(serializer.data)


class PublicInvitationRsvpView(APIView):
    """Public RSVP & Wishes submission endpoint."""
    permission_classes = [AllowAny]

    def get(self, request, unique_code, slug):
        clean_slug = str(slug or '').split('&', 1)[0].strip()
        inv = get_object_or_404(
            DigitalInvitation,
            unique_code__iexact=unique_code.strip(),
            slug__iexact=clean_slug,
            status='published',
        )
        qs = inv.rsvps.filter(is_visible=True)[:500]
        return Response(InvitationRsvpSerializer(qs, many=True).data)

    def post(self, request, unique_code, slug):
        clean_slug = str(slug or '').split('&', 1)[0].strip()
        inv = get_object_or_404(
            DigitalInvitation,
            unique_code__iexact=unique_code.strip(),
            slug__iexact=clean_slug,
            status='published',
        )
        serializer = InvitationRsvpSerializer(data=request.data)
        if serializer.is_valid():
            rsvp = serializer.save(invitation=inv, is_visible=True)
            return Response(InvitationRsvpSerializer(rsvp).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class PublicInvitationRsvpExportView(APIView):
    """Self-service client RSVP & Wishes Excel (.xlsx) / CSV download endpoint."""
    permission_classes = [AllowAny]

    def get(self, request, unique_code, slug):
        clean_slug = str(slug or '').split('&', 1)[0].strip()
        inv = get_object_or_404(
            DigitalInvitation,
            unique_code__iexact=unique_code.strip(),
            slug__iexact=clean_slug,
        )
        qs = inv.rsvps.filter(is_visible=True)
        attendance_filter = (request.query_params.get('attendance') or '').strip()
        if attendance_filter in ('hadir', 'tidak_hadir', 'ragu'):
            qs = qs.filter(attendance=attendance_filter)

        fmt = (request.query_params.get('export_format') or request.query_params.get('file_format') or request.query_params.get('format') or 'xlsx').strip().lower()
        safe_slug = slugify(inv.slug or inv.unique_code or 'undangan') or 'undangan'
        if fmt == 'csv':
            csv_text = build_rsvp_csv_text(inv, qs, include_visibility=False)
            resp = HttpResponse(csv_text.encode('utf-8'), content_type='text/csv; charset=utf-8')
            resp['Content-Disposition'] = f'attachment; filename="tamu_ucapan_{safe_slug}_{inv.unique_code}.csv"'
            return resp

        xlsx_bytes = build_rsvp_xlsx_bytes(inv, qs, include_visibility=False)
        resp = HttpResponse(
            xlsx_bytes,
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        )
        resp['Content-Disposition'] = f'attachment; filename="tamu_ucapan_{safe_slug}_{inv.unique_code}.xlsx"'
        return resp


class InvitationLandingSettingView(APIView):
    """Admin / role endpoint to configure Landing Page texts, packages, and default WA number."""
    permission_classes = [HasInvitationAdminAccess]

    def get(self, request):
        setting = InvitationLandingSetting.get_settings()
        return Response(InvitationLandingSettingSerializer(setting).data)

    def put(self, request):
        if not is_full_invitation_admin(request.user):
            return Response({'detail': 'Hanya Admin utama yang dapat mengubah pengaturan Landing Page.'}, status=status.HTTP_403_FORBIDDEN)
        setting = InvitationLandingSetting.get_settings()
        serializer = InvitationLandingSettingSerializer(setting, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class InvitationReferrerViewSet(viewsets.ModelViewSet):
    """CRUD for linking/assigning Users as PIC / Referrers with WA numbers for ?ref= ordering."""
    queryset = InvitationReferrer.objects.select_related('user').all()
    serializer_class = InvitationReferrerSerializer
    permission_classes = [HasInvitationAdminAccess]

    def get_queryset(self):
        qs = super().get_queryset()
        if not is_full_invitation_admin(self.request.user):
            return qs.filter(user=self.request.user)
        return qs

    def perform_create(self, serializer):
        if not is_full_invitation_admin(self.request.user):
            raise PermissionDenied("Hanya Admin utama yang dapat menambahkan PIC / Referral.")
        serializer.save()

    def perform_update(self, serializer):
        if not is_full_invitation_admin(self.request.user):
            raise PermissionDenied("Hanya Admin utama yang dapat mengubah data PIC / Referral.")
        serializer.save()

    def perform_destroy(self, instance):
        if not is_full_invitation_admin(self.request.user):
            raise PermissionDenied("Hanya Admin utama yang dapat menghapus PIC / Referral.")
        instance.delete()

    @action(detail=False, methods=['get'])
    def access_info(self, request):
        my_referrers = InvitationReferrer.objects.filter(user=request.user)
        return Response({
            'is_full_admin': is_full_invitation_admin(request.user),
            'my_referrers': InvitationReferrerSerializer(my_referrers, many=True).data,
        })

    @action(detail=False, methods=['get'])
    def eligible_users(self, request):
        if not is_full_invitation_admin(request.user):
            raise PermissionDenied("Hanya Admin utama yang dapat mencari user PIC.")
        from accounts.models import User
        q = request.query_params.get('q', '').strip()
        users = User.objects.filter(is_active=True).select_related('profile').prefetch_related('custom_roles').order_by('username')
        if q:
            users = users.filter(
                Q(username__icontains=q)
                | Q(email__icontains=q)
                | Q(phone__icontains=q)
                | Q(profile__name_full__icontains=q)
                | Q(profile__nickname__icontains=q)
            ).distinct()
        results = []
        for u in users[:60]:
            profile = getattr(u, 'profile', None)
            has_inv_access = (
                u.is_superuser
                or u.is_staff
                or getattr(u, 'role', '') == 'admin'
                or (hasattr(u, 'has_menu_access') and (u.has_menu_access('digital_invitations') or u.has_menu_access('*')))
            )
            raw_phone = u.phone or (getattr(profile, 'phone', '') if profile else '') or ''
            role_names = [r.name for r in u.custom_roles.filter(is_active=True)]
            pic_url = ''
            if profile and getattr(profile, 'picture', None):
                try:
                    pic_url = profile.picture.url
                except Exception:
                    pic_url = ''
            results.append({
                'id': u.id,
                'username': u.username,
                'email': u.email or '',
                'name_full': (getattr(profile, 'name_full', '') if profile else '') or u.username,
                'phone': raw_phone,
                'whatsapp_normalized': normalize_wa_number(raw_phone),
                'role': u.role,
                'role_names': role_names,
                'picture': pic_url,
                'has_invitation_access': has_inv_access,
            })
        results.sort(key=lambda item: (not item['has_invitation_access'], item['name_full'].lower()))
        return Response(results)


class PublicInvitationLandingView(APIView):
    """Public Landing Page payload: showcase templates + referral-resolved WA number (or default)."""
    permission_classes = [AllowAny]

    def get(self, request):
        ensure_starter_templates()
        setting = InvitationLandingSetting.get_settings()
        templates = InvitationTemplate.objects.filter(is_active=True).order_by('-updated_at', '-created_at')

        ref_code = (request.query_params.get('ref') or '').strip()
        active_contact = {
            'source': 'default',
            'ref_code': '',
            'pic_name': setting.default_pic_name or 'Admin Barakah Undangan',
            'role_title': 'Admin Layanan',
            'whatsapp_number': normalize_wa_number(setting.default_whatsapp),
        }

        if ref_code:
            referrer = InvitationReferrer.objects.select_related('user').filter(
                ref_code__iexact=ref_code,
                is_active=True,
            ).first()
            if referrer:
                wa = normalize_wa_number(
                    referrer.whatsapp_number
                    or (referrer.user.phone if referrer.user else '')
                    or setting.default_whatsapp
                )
                if wa:
                    active_contact = {
                        'source': 'referral',
                        'ref_code': referrer.ref_code,
                        'pic_name': referrer.display_name,
                        'role_title': referrer.role_title or 'Desainer & PIC Undangan',
                        'whatsapp_number': wa,
                    }

        return Response({
            'setting': InvitationLandingSettingSerializer(setting).data,
            'active_contact': active_contact,
            'templates': InvitationTemplateSerializer(templates, many=True).data,
        })


class PublicInvitationOrderCreateView(APIView):
    """Public checkout endpoint for ordering a digital invitation via Web QRIS/DynaQRIS or Manual."""
    permission_classes = [AllowAny]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def post(self, request):
        customer_name = (request.data.get('customer_name') or '').strip()
        customer_phone_raw = (request.data.get('customer_phone') or '').strip()
        customer_email = (request.data.get('customer_email') or '').strip()
        package_name_req = (request.data.get('package_name') or '').strip()
        design_label = (request.data.get('design_label') or '').strip()
        customer_notes = (request.data.get('customer_notes') or '').strip()
        ref_code = (request.data.get('ref_code') or request.query_params.get('ref') or '').strip()
        template_id = request.data.get('template_id')

        if len(customer_name) < 2:
            return Response({'error': 'Nama lengkap wajib diisi (minimal 2 karakter).'}, status=status.HTTP_400_BAD_REQUEST)

        normalized_phone = normalize_wa_number(customer_phone_raw)
        if len(normalized_phone) < 8:
            return Response({'error': 'Nomor HP / WhatsApp wajib diisi dengan benar.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            django_validate_email(customer_email)
        except DjangoValidationError:
            return Response({'error': 'Alamat email tidak valid atau kosong.'}, status=status.HTTP_400_BAD_REQUEST)

        # Resolve package price authoritatively from Landing Settings
        setting = InvitationLandingSetting.get_settings()
        packages = setting.pricing_packages if isinstance(setting.pricing_packages, list) else []
        matched_pkg = None
        for pkg in packages:
            if not isinstance(pkg, dict):
                continue
            if package_name_req and str(pkg.get('name', '')).strip().lower() == package_name_req.lower():
                matched_pkg = pkg
                break
        if not matched_pkg and packages and isinstance(packages[0], dict):
            matched_pkg = packages[0]

        if matched_pkg:
            final_package_name = str(matched_pkg.get('name') or package_name_req or 'Paket Undangan Digital').strip()
            raw_price = matched_pkg.get('price_amount') or matched_pkg.get('price') or 99000
            base_amount_int = parse_package_price_amount(raw_price, default_amount=99000)
        else:
            final_package_name = package_name_req or 'Paket Undangan Digital'
            base_amount_int = parse_package_price_amount(request.data.get('base_amount'), default_amount=99000)

        template_obj = None
        if template_id and str(template_id).isdigit():
            template_obj = InvitationTemplate.objects.filter(id=int(template_id), is_active=True).first()

        # Resolve referral & initial claim rights
        referrer_obj = None
        assigned_pic_obj = None
        claim_source = 'direct'
        if ref_code:
            referrer_obj = InvitationReferrer.objects.filter(ref_code__iexact=ref_code, is_active=True).first()
            if referrer_obj:
                assigned_pic_obj = referrer_obj
                claim_source = 'referral'

        # Check web payment configuration for 'invitation' module
        from payments.models import ModulePaymentSetting
        pay_cfg = ModulePaymentSetting.get_effective_config('invitation')
        active_mode = pay_cfg.get('active_mode') or 'dynaqris'
        requested_method = (request.data.get('payment_method') or '').strip().lower()
        if active_mode == 'manual':
            payment_method = 'manual'
        elif active_mode == 'dynaqris':
            payment_method = 'dynaqris'
        else:
            payment_method = 'manual' if requested_method == 'manual' else 'dynaqris'

        base_dec = Decimal(str(base_amount_int))
        order = InvitationOrder.objects.create(
            template=template_obj,
            design_label=design_label or (f"Desain Kategori {template_obj.category}" if template_obj else ''),
            package_name=final_package_name,
            base_amount=base_dec,
            admin_fee=Decimal('0'),
            final_amount=base_dec,
            customer_name=customer_name,
            customer_phone=normalized_phone,
            customer_email=customer_email,
            customer_notes=customer_notes,
            referrer=referrer_obj,
            ref_code_used=referrer_obj.ref_code if referrer_obj else ref_code,
            assigned_pic=assigned_pic_obj,
            claim_source=claim_source,
            payment_method=payment_method,
            payment_status='pending',
            fulfillment_status='new',
        )

        payment_proof = request.FILES.get('payment_proof')
        if payment_proof:
            order.payment_proof = payment_proof
            order.save(update_fields=['payment_proof'])

        return Response(
            {
                'order': InvitationOrderSerializer(order).data,
                'payment_config': {
                    'active_mode': active_mode,
                    'payment_method': payment_method,
                    'bank_name': pay_cfg.get('bank_name', ''),
                    'account_number': pay_cfg.get('account_number', ''),
                    'account_name': pay_cfg.get('account_name', ''),
                    'manual_qris_image_url': pay_cfg.get('manual_qris_image_url'),
                    'payment_timeout_minutes': pay_cfg.get('payment_timeout_minutes', 5),
                },
            },
            status=status.HTTP_201_CREATED,
        )


class PublicInvitationOrderProofView(APIView):
    """Upload manual transfer / static QRIS payment proof for an invitation order."""
    permission_classes = [AllowAny]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, order_number):
        order = get_object_or_404(InvitationOrder, order_number__iexact=order_number.strip())
        proof = request.FILES.get('payment_proof')
        if not proof:
            return Response({'error': 'File bukti pembayaran wajib diunggah.'}, status=status.HTTP_400_BAD_REQUEST)
        order.payment_proof = proof
        order.payment_method = 'manual'
        order.save(update_fields=['payment_proof', 'payment_method', 'updated_at'])
        return Response({'success': True, 'order': InvitationOrderSerializer(order).data})


class InvitationOrderViewSet(viewsets.ModelViewSet):
    """
    Pesanan Masuk Undangan Digital:
    - Full Admin: melihat SEMUA pesanan + memberi/mengirim Hak Klaim & Tugas ke PIC referral manapun.
    - PIC / Role Undangan: hanya melihat & memproses pesanan yang menjadi hak klaimnya (assigned_pic.user == user).
    """
    queryset = InvitationOrder.objects.select_related(
        'template', 'referrer', 'referrer__user', 'assigned_pic', 'assigned_pic__user', 'assigned_by', 'invitation'
    ).all()
    serializer_class = InvitationOrderSerializer
    permission_classes = [HasInvitationAdminAccess]
    http_method_names = ['get', 'post', 'patch', 'delete', 'head', 'options']

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if not is_full_invitation_admin(user):
            qs = qs.filter(assigned_pic__user=user)
        else:
            pic_id = self.request.query_params.get('pic_id')
            if pic_id and str(pic_id).isdigit():
                qs = qs.filter(assigned_pic_id=int(pic_id))
            claim_filter = self.request.query_params.get('claim')
            if claim_filter == 'unclaimed':
                qs = qs.filter(assigned_pic__isnull=True)
            elif claim_filter == 'referral':
                qs = qs.filter(claim_source='referral')
            elif claim_filter == 'admin_assigned':
                qs = qs.filter(claim_source='admin_assigned')
            elif claim_filter == 'mine':
                qs = qs.filter(assigned_pic__user=user)

        pay_status = self.request.query_params.get('payment_status')
        if pay_status and pay_status != 'all':
            qs = qs.filter(payment_status=pay_status)

        fulfillment = self.request.query_params.get('fulfillment_status')
        if fulfillment and fulfillment != 'all':
            qs = qs.filter(fulfillment_status=fulfillment)

        search = (self.request.query_params.get('q') or '').strip()
        if search:
            qs = qs.filter(
                Q(order_number__icontains=search)
                | Q(customer_name__icontains=search)
                | Q(customer_phone__icontains=search)
                | Q(customer_email__icontains=search)
                | Q(package_name__icontains=search)
                | Q(ref_code_used__icontains=search)
            )
        return qs

    def perform_destroy(self, instance):
        if not is_full_invitation_admin(self.request.user):
            raise PermissionDenied("Hanya Admin utama yang dapat menghapus data pesanan.")
        instance.delete()

    @action(detail=False, methods=['get'])
    def summary(self, request):
        base_qs = self.get_queryset()
        return Response({
            'is_full_admin': is_full_invitation_admin(request.user),
            'total': base_qs.count(),
            'paid': base_qs.filter(payment_status='paid').count(),
            'pending_payment': base_qs.filter(payment_status='pending').count(),
            'unclaimed': base_qs.filter(assigned_pic__isnull=True).count() if is_full_invitation_admin(request.user) else 0,
            'need_followup': base_qs.filter(fulfillment_status__in=['new', 'followed_up']).count(),
            'completed': base_qs.filter(fulfillment_status='completed').count(),
        })

    @action(detail=True, methods=['post'])
    def assign_pic(self, request, pk=None):
        """Khusus Admin Utama: mengirim hak klaim / menugaskan pesanan ke PIC referral tertentu."""
        if not is_full_invitation_admin(request.user):
            return Response(
                {'detail': 'Hanya Admin utama yang dapat mengirim hak klaim / menugaskan pesanan ke PIC.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        order = self.get_object()
        pic_id = request.data.get('pic_id')
        claim_note = (request.data.get('claim_note') or '').strip()

        if pic_id in (None, '', 0, '0'):
            order.assigned_pic = None
            order.claim_source = 'direct'
            order.assigned_by = request.user
            order.assigned_at = timezone.now()
            if 'claim_note' in request.data:
                order.claim_note = claim_note
            order.save(update_fields=['assigned_pic', 'claim_source', 'assigned_by', 'assigned_at', 'claim_note', 'updated_at'])
        else:
            pic = get_object_or_404(InvitationReferrer, id=pic_id)
            order.assigned_pic = pic
            order.claim_source = 'admin_assigned'
            order.assigned_by = request.user
            order.assigned_at = timezone.now()
            if 'claim_note' in request.data:
                order.claim_note = claim_note
            order.save(update_fields=['assigned_pic', 'claim_source', 'assigned_by', 'assigned_at', 'claim_note', 'updated_at'])
            if order.invitation:
                order.invitation.assigned_pic = pic
                order.invitation.save(update_fields=['assigned_pic', 'updated_at'])

        return Response(InvitationOrderSerializer(order).data)

    @action(detail=True, methods=['patch', 'post'])
    def update_status(self, request, pk=None):
        """Update status follow-up / pengerjaan (PIC pemilik atau Admin) & verifikasi bayar (khusus Admin)."""
        order = self.get_object()
        update_fields = ['updated_at']

        fulfillment = request.data.get('fulfillment_status')
        valid_fulfillments = {c[0] for c in InvitationOrder.FULFILLMENT_STATUS_CHOICES}
        if fulfillment:
            if fulfillment not in valid_fulfillments:
                return Response({'error': 'Status pengerjaan tidak valid.'}, status=status.HTTP_400_BAD_REQUEST)
            order.fulfillment_status = fulfillment
            update_fields.append('fulfillment_status')

        if 'claim_note' in request.data:
            order.claim_note = (request.data.get('claim_note') or '').strip()
            update_fields.append('claim_note')

        pay_status = request.data.get('payment_status')
        if pay_status:
            if not is_full_invitation_admin(request.user):
                return Response(
                    {'detail': 'Hanya Admin utama yang dapat mengubah status pembayaran secara manual.'},
                    status=status.HTTP_403_FORBIDDEN,
                )
            valid_pay = {c[0] for c in InvitationOrder.PAYMENT_STATUS_CHOICES}
            if pay_status not in valid_pay:
                return Response({'error': 'Status pembayaran tidak valid.'}, status=status.HTTP_400_BAD_REQUEST)
            order.payment_status = pay_status
            update_fields.append('payment_status')
            if pay_status == 'paid' and not order.paid_at:
                order.paid_at = timezone.now()
                update_fields.append('paid_at')

        order.save(update_fields=list(dict.fromkeys(update_fields)))
        return Response(InvitationOrderSerializer(order).data)
