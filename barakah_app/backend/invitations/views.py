import os
import uuid
from django.core.files.storage import default_storage
from django.db.models import F
from django.shortcuts import get_object_or_404
from django.utils.text import slugify
from rest_framework import status, viewsets
from rest_framework.decorators import action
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
    generate_unique_invitation_code,
    normalize_wa_number,
)
from .presets import ensure_starter_templates
from .serializers import (
    InvitationAssetSerializer,
    InvitationTemplateSerializer,
    InvitationLandingSettingSerializer,
    InvitationReferrerSerializer,
    DigitalInvitationSerializer,
    PublicDigitalInvitationSerializer,
    InvitationRsvpSerializer,
)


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
    queryset = DigitalInvitation.objects.select_related('template').all()
    serializer_class = DigitalInvitationSerializer
    permission_classes = [HasInvitationAdminAccess]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get_queryset(self):
        qs = super().get_queryset()
        status_filter = self.request.query_params.get('status')
        search = self.request.query_params.get('q', '').strip()
        if status_filter and status_filter != 'all':
            qs = qs.filter(status=status_filter)
        if search:
            from django.db.models import Q
            qs = qs.filter(
                Q(title__icontains=search)
                | Q(client_name__icontains=search)
                | Q(unique_code__icontains=search)
                | Q(slug__icontains=search)
            )
        return qs

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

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
        qs = inv.rsvps.filter(is_visible=True)[:100]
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


class InvitationLandingSettingView(APIView):
    """Admin / role endpoint to configure Landing Page texts, packages, and default WA number."""
    permission_classes = [HasInvitationAdminAccess]

    def get(self, request):
        setting = InvitationLandingSetting.get_settings()
        return Response(InvitationLandingSettingSerializer(setting).data)

    def put(self, request):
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

    @action(detail=False, methods=['get'])
    def eligible_users(self, request):
        from django.db.models import Q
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
