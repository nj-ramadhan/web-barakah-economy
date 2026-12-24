# digital_products/views.py
from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.utils import timezone
from django.core.mail import send_mail
from django.conf import settings
from .models import DigitalProduct, DigitalOrder, WithdrawalRequest
from .serializers import (
    DigitalProductSerializer,
    DigitalProductPublicSerializer,
    DigitalOrderSerializer,
    DigitalOrderCreateSerializer,
    WithdrawalRequestSerializer,
    WithdrawalRequestAdminSerializer,
    UnifiedTransactionSerializer,
)
from django.db.models import Sum, Q, DecimalField, F
from decimal import Decimal
from courses.models import CourseEnrollment
import logging

logger = logging.getLogger(__name__)
from barakah_app.utils import send_email


from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework.authentication import SessionAuthentication
from rest_framework.views import APIView
from django.shortcuts import render, get_object_or_404
from accounts.models import User
from profiles.models import Profile
from orders.models import Order

class SellerShareView(APIView):
    """
    View for rendering server-side HTML with Open Graph tags for seller profile sharing.
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request, username):
        user = get_object_or_404(User, username=username)
        profile = get_object_or_404(Profile, user=user)
        
        # Build store name
        store_name = profile.name_full or username
        if not store_name.lower().startswith("toko"):
            store_name = f"Toko {store_name}"
            
        # Determine frontend domain
        if settings.DEBUG:
            frontend_url = 'http://localhost:3000'
        else:
            # frontend_url = 'https://barakah-economy.com'
            frontend_url = 'https://barakah-economy.com'

        # Build absolute thumbnail URL (Shop Thumbnail / Header)
        thumbnail_url = None
        if profile.shop_thumbnail:
            img_url = profile.shop_thumbnail.url
            if img_url.startswith('http'):
                thumbnail_url = img_url
            else:
                import urllib.parse
                encoded_path = urllib.parse.quote(img_url, safe='/:')
                thumbnail_url = f"{frontend_url}{encoded_path}"
        elif profile.picture:
            img_url = profile.picture.url
            if img_url.startswith('http'):
                thumbnail_url = img_url
            else:
                import urllib.parse
                encoded_path = urllib.parse.quote(img_url, safe='/:')
                thumbnail_url = f"{frontend_url}{encoded_path}"
            
        # Build target frontend URL
        target_slug = profile.shop_name or username
        target_url = f"{frontend_url}/store/{target_slug}"
        
        # Build share URL (the URL of this view)
        share_url = request.build_absolute_uri()

        return render(request, 'digital_products/seller_share.html', {
            'profile': profile,
            'store_name': store_name,
            'username': username,
            'frontend_url': frontend_url,
            'thumbnail_url': thumbnail_url,
            'target_url': target_url,
            'share_url': share_url
        })

class DigitalProductShareView(APIView):
    """
    View for rendering server-side HTML with Open Graph tags for digital product sharing.
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request, username, slug):
        product = get_object_or_404(DigitalProduct, slug=slug)
        
        # Determine frontend domain
        if settings.DEBUG:
            frontend_url = 'http://localhost:3000'
        else:
            # frontend_url = 'https://barakah-economy.com'
            frontend_url = 'https://barakah-economy.com'

        # Build absolute thumbnail URL
        thumbnail_url = None
        if product.thumbnail:
            img_url = product.thumbnail.url
            if img_url.startswith('http'):
                thumbnail_url = img_url
            else:
                import urllib.parse
                encoded_path = urllib.parse.quote(img_url, safe='/:')
                if encoded_path.startswith('/'):
                    thumbnail_url = f"{frontend_url}{encoded_path}"
                else:
                    thumbnail_url = f"{frontend_url}/{encoded_path}"

        # Build target frontend URL
        target_url = f"{frontend_url}/digital_produk/{username}/{slug}"
        
        # Build share URL (the URL of this view)
        share_url = request.build_absolute_uri()

        return render(request, 'digital_products/product_share.html', {
            'product': product,
            'frontend_url': frontend_url,
            'thumbnail_url': thumbnail_url,
            'target_url': target_url,
            'share_url': share_url
        })

class DigitalProductViewSet(viewsets.ModelViewSet):
    """
    Public: list & retrieve active products.
    Authenticated: CRUD own products via /my-products/.
    """
    authentication_classes = [JWTAuthentication, SessionAuthentication]
    serializer_class = DigitalProductPublicSerializer
    lookup_field = 'slug'

    def get_object(self):
        queryset = self.filter_queryset(self.get_queryset())
        lookup_url_kwarg = self.lookup_url_kwarg or self.lookup_field
        lookup_value = self.kwargs.get(lookup_url_kwarg) or self.kwargs.get('pk') or self.kwargs.get('slug')
        
        if not lookup_value:
            from django.http import Http404
            raise Http404

        # Try ID first if numeric
        if str(lookup_value).isdigit():
            obj = queryset.filter(pk=lookup_value).first()
            if obj:
                self.check_object_permissions(self.request, obj)
                return obj
        
        # Try Slug
        obj = get_object_or_404(queryset, slug=lookup_value)
        self.check_object_permissions(self.request, obj)
        return obj

    def get_queryset(self):
        # Public list: only global active products
        if self.action == 'list':
            return DigitalProduct.objects.filter(is_active=True, visibility='global')
        # Other actions (like retrieve/detail): all active products
        return DigitalProduct.objects.filter(is_active=True)

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        from django.db.models import F
        instance.view_count = F('view_count') + 1
        instance.save(update_fields=['view_count'])
        instance.refresh_from_db()
        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def like(self, request, slug=None):
        product = self.get_object()
        user = request.user
        if product.likes.filter(id=user.id).exists():
            product.likes.remove(user)
            liked = False
        else:
            product.likes.add(user)
            liked = True
        return Response({
            'status': 'success',
            'liked': liked,
            'likes_count': product.likes.count()
        })

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'popular_sellers', 'public_profile']:
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    @action(detail=False, methods=['get', 'post'], url_path='my-products')
    def my_products(self, request):
        try:
            if request.method == 'GET':
                products = DigitalProduct.objects.filter(user=request.user)
                serializer = DigitalProductSerializer(products, many=True)
                return Response(serializer.data)
            elif request.method == 'POST':
                serializer = DigitalProductSerializer(data=request.data)
                if serializer.is_valid():
                    serializer.save(user=request.user)
                    return Response(serializer.data, status=status.HTTP_201_CREATED)
                return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            logger.exception(f"Error in my_products action: {e}")
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=True, methods=['post'], url_path='transfer-ownership', permission_classes=[permissions.IsAuthenticated])
    def transfer_ownership(self, request, slug=None, pk=None):
        """Transfer ownership of a digital product to another registered BAE user via username or email."""
        user = request.user
        product = self.get_object()

        if not (user.is_superuser or user.is_staff or getattr(user, 'role', '') == 'admin' or product.user == user):
            return Response({
                'error': 'Hanya pemilik produk atau administrator yang dapat memindahkan kepemilikan produk digital ini.'
            }, status=status.HTTP_403_FORBIDDEN)

        target_identifier = request.data.get('target_user', '').strip()
        if not target_identifier:
            return Response({
                'error': 'Username atau email pengguna tujuan wajib diisi.'
            }, status=status.HTTP_400_BAD_REQUEST)

        from django.contrib.auth import get_user_model
        User = get_user_model()

        target_user = User.objects.filter(
            Q(username__iexact=target_identifier) | Q(email__iexact=target_identifier)
        ).first()

        if not target_user:
            return Response({
                'error': f'Pengguna dengan username/email "{target_identifier}" tidak ditemukan di web BAE.'
            }, status=status.HTTP_404_NOT_FOUND)

        previous_owner = product.user
        product.user = target_user
        product.save(update_fields=['user'])

        # Transfer all related digital sales orders so sales balance moves to the new owner
        transferred_digital_orders_count = DigitalOrder.objects.filter(digital_product=product).update(product_owner=target_user)

        target_name = getattr(target_user.profile, 'name_full', None) or target_user.username

        return Response({
            'success': True,
            'message': f'Kepemilikan produk digital "{product.title}" beserta {transferred_digital_orders_count} data pesanan & saldo berhasil dialihkan kepada {target_name} (@{target_user.username}).',
            'transferred_orders_count': transferred_digital_orders_count,
            'new_owner': {
                'id': target_user.id,
                'username': target_user.username,
                'email': target_user.email,
                'name': target_name
            }
        }, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'], url_path='public-profile', permission_classes=[permissions.AllowAny])
    def public_profile(self, request):
        username = request.query_params.get('username')
        if not username:
            return Response({'error': 'Username is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            from accounts.models import User
            from profiles.models import Profile
            from courses.models import Course
            from courses.serializers import CourseSerializer
            
            from products.models import Product
            from products.serializers import ProductSerializer
            
            from django.db.models import Q
            user = User.objects.filter(Q(profile__shop_name__iexact=username) | Q(username__iexact=username)).first()
            if not user:
                return Response({'error': 'Profile not found'}, status=status.HTTP_404_NOT_FOUND)
            profile = Profile.objects.get(user=user)
            
            # Show all active products for the specific user (including exclusive)
            products = DigitalProduct.objects.filter(user=user, is_active=True)
            
            # Show all active courses for the specific user
            courses = Course.objects.filter(instructor=user, is_active=True)

            # Show all e-commerce products for the specific user
            ecommerce_products = Product.objects.filter(seller=user, is_active=True)
            
            # Show all active & approved services for the specific user
            from products.models import ServiceItem
            from products.serializers import ServiceItemSerializer
            services = ServiceItem.objects.filter(seller=user, status='approved', is_active=True)
            
            # Fallback if ProfileSerializer is not handy, we can use a basic dict or specific fields
            profile_data = {
                'user_id': user.id,
                'username': user.username,
                'shop_name': profile.shop_name or '',
                'name_full': profile.name_full or user.username,
                'picture': profile.picture.url if profile.picture else (profile.google_picture_url if profile.google_picture_url else None),
                'shop_thumbnail': profile.shop_thumbnail.url if profile.shop_thumbnail else None,
                'shop_description': profile.shop_description,
                'shop_layout': profile.shop_layout,
                'shop_theme_color': profile.shop_theme_color,
                'shop_font': profile.shop_font,
                'shop_decoration': profile.shop_decoration,
                'shop_template': profile.shop_template,
                'city_name': profile.address_city_name or (f"Kec. {profile.address_subdistrict_name}" if profile.address_subdistrict_name else (profile.address_province or '')),
                'province_name': profile.address_province or '',
                'joined_date': user.date_joined.strftime('%Y-%m-%d') if hasattr(user, 'date_joined') and user.date_joined else None,
                'phone': getattr(user, 'phone', None) or getattr(profile, 'phone', None) or '',
                'followers_count': user.follower_relations.count(),
                'following_count': user.following_relations.count(),
                'shop_likes_count': user.shop_likes.count(),
                'is_following': user.follower_relations.filter(follower=request.user).exists() if request.user.is_authenticated else False,
                'is_shop_liked': user.shop_likes.filter(user=request.user).exists() if request.user.is_authenticated else False,
                'is_owner': bool(request.user.is_authenticated and request.user.id == user.id),
                'show_sold_count': getattr(profile, 'show_sold_count', True),
            }
            
            product_serializer = DigitalProductPublicSerializer(products, many=True)
            course_serializer = CourseSerializer(courses, many=True)
            ecommerce_serializer = ProductSerializer(ecommerce_products, many=True)
            services_serializer = ServiceItemSerializer(services, many=True, context={'request': request})
            
            return Response({
                'profile': profile_data,
                'products': product_serializer.data,
                'courses': course_serializer.data,
                'ecommerce_products': ecommerce_serializer.data,
                'services': services_serializer.data
            })
        except (User.DoesNotExist, Profile.DoesNotExist):
            return Response({'error': 'Profile not found'}, status=status.HTTP_404_NOT_FOUND)

    @action(detail=False, methods=['get'], url_path='popular-sellers', permission_classes=[permissions.AllowAny])
    def popular_sellers(self, request):
        try:
            from profiles.models import Profile
            from courses.models import Course
            
            # Sellers who have active digital products OR active courses
            digital_seller_ids = DigitalProduct.objects.filter(is_active=True).values_list('user_id', flat=True)
            course_instructor_ids = Course.objects.filter(is_active=True).values_list('instructor_id', flat=True)
            
            all_seller_ids = set(list(digital_seller_ids) + list(course_instructor_ids))
            
            # Remove strict shop_description requirement to ensure list is populated
            profiles = Profile.objects.filter(user_id__in=all_seller_ids).select_related('user')[:12]
            
            data = []
            for p in profiles:
                data.append({
                    'username': p.user.username,
                    'name': p.name_full or p.user.username,
                    'picture': p.picture.url if p.picture else None,
                    'shop_thumbnail': p.shop_thumbnail.url if p.shop_thumbnail else None,
                    'shop_description': p.shop_description or ""
                })
            return Response(data)
        except Exception as e:
            logger.exception(f"Error in popular_sellers: {e}")
            return Response([{"error": str(e)}], status=status.HTTP_200_OK)

    @action(detail=False, methods=['get', 'put', 'patch', 'delete'], url_path='my-products/(?P<product_id>[^/.]+)')
    def my_product_detail(self, request, product_id=None):
        try:
            try:
                product = DigitalProduct.objects.get(id=product_id, user=request.user)
            except (DigitalProduct.DoesNotExist, ValueError, TypeError):
                return Response({'error': 'Product not found'}, status=status.HTTP_404_NOT_FOUND)

            if request.method == 'GET':
                serializer = DigitalProductSerializer(product)
                return Response(serializer.data)
            elif request.method in ['PUT', 'PATCH']:
                partial = request.method == 'PATCH'
                serializer = DigitalProductSerializer(product, data=request.data, partial=partial)
                if serializer.is_valid():
                    serializer.save()
                    return Response(serializer.data)
                return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            elif request.method == 'DELETE':
                product.delete()
                return Response(status=status.HTTP_204_NO_CONTENT)
        except Exception as e:
            logger.exception(f"Error in my_product_detail action: {e}")
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    @action(detail=True, methods=['get'], url_path='buyers')
    def buyers(self, request, slug=None):
        try:
            product = self.get_object()
            if product.user != request.user:
                return Response({'error': 'Unauthorized'}, status=status.HTTP_403_FORBIDDEN)
            
            orders = DigitalOrder.objects.filter(digital_product=product, payment_status='verified')
            serializer = DigitalOrderSerializer(orders, many=True)
            return Response(serializer.data)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class DigitalOrderViewSet(viewsets.ModelViewSet):
    """
    Create order: no auth required.
    Upload proof: no auth required (by order_number).
    """
    authentication_classes = [JWTAuthentication]
    serializer_class = DigitalOrderSerializer
    permission_classes = [permissions.AllowAny]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get_queryset(self):
        return DigitalOrder.objects.all()

    def create(self, request, *args, **kwargs):
        serializer = DigitalOrderCreateSerializer(data=request.data)
        if serializer.is_valid():
            order = serializer.save()
            # If user is authenticated, link buyer
            if request.user and request.user.is_authenticated:
                order.buyer = request.user
            
            # Link the product_owner so balance can be tracked
            if order.digital_product and order.digital_product.user:
                order.product_owner = order.digital_product.user
                
                # Check custom bank status
                product = order.digital_product
                if product.own_bank_status == 'approved':
                    order.paid_to_seller_directly = True
                    order.seller_bank_name = product.own_bank_name
                    order.seller_bank_account = product.own_bank_account
                    order.seller_bank_holder = product.own_bank_holder
                    order.seller_qris_image = product.own_qris_image
                
            # Auto-verify if amount is 0 (Free product)
            if order.amount == 0:
                order.payment_status = 'verified'
                order.ocr_verified = True
                order.save()
                # Send email immediately
                self._send_digital_product_email(order)
            else:
                order.save()
            return Response(DigitalOrderSerializer(order).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['get'], url_path='status/(?P<order_number>[^/.]+)')
    def status(self, request, order_number=None):
        try:
            order = DigitalOrder.objects.get(order_number=order_number)
            return Response(DigitalOrderSerializer(order).data)
        except DigitalOrder.DoesNotExist:
            return Response({'error': 'Order not found'}, status=status.HTTP_404_NOT_FOUND)

    @action(detail=False, methods=['get'], url_path='my-purchases')
    def my_purchases(self, request):
        if not request.user.is_authenticated:
            return Response({'error': 'Authentication required'}, status=status.HTTP_401_UNAUTHORIZED)
        orders = DigitalOrder.objects.filter(buyer=request.user, payment_status='verified')
        serializer = DigitalOrderSerializer(orders, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['post'], url_path='upload-proof/(?P<order_number>[^/.]+)')
    def upload_proof(self, request, order_number=None):
        try:
            order = DigitalOrder.objects.get(order_number=order_number)
        except DigitalOrder.DoesNotExist:
            return Response({'error': 'Order not found'}, status=status.HTTP_404_NOT_FOUND)

        proof_file = request.FILES.get('payment_proof')
        if not proof_file:
            return Response({'error': 'No proof file provided'}, status=status.HTTP_400_BAD_REQUEST)

        order.payment_proof = proof_file
        if order.digital_product and order.digital_product.user:
            order.product_owner = order.digital_product.user
        # Keep pending until verified by Barakah Listener or Admin
        order.payment_status = 'pending'
        order.ocr_verified = False
        order.save()

        return Response({
            'message': 'Bukti pembayaran berhasil diupload dan sedang menunggu verifikasi sistem/admin.',
            'order': DigitalOrderSerializer(order).data
        })

    def _send_digital_product_email(self, order):
        try:
            subject = f'Produk Digital Anda - {order.digital_product.title}'
            message = (
                f'Assalamu\'alaikum {order.buyer_name},\n\n'
                f'Terima kasih telah membeli produk digital di Barakah Economy.\n\n'
                f'Detail Pesanan:\n'
                f'- Order: {order.order_number}\n'
                f'- Produk: {order.digital_product.title}\n'
                f'- Harga: Rp {order.amount:,.0f}\n\n'
                f'Silakan akses produk digital Anda melalui link berikut:\n'
                f'{order.digital_product.digital_link}\n\n'
                f'Jazakallahu khairan,\n'
                f'Tim Barakah Economy'
            )

            if send_email(subject, message, [order.buyer_email]):
                order.email_sent = True
                order.email_sent_at = timezone.now()
                order.save()
                logger.info(f'Email sent to {order.buyer_email} for order {order.order_number}')
            else:
                logger.error(f'Failed to send email for order {order.order_number} (send_email returned False)')
        except Exception as e:
            logger.error(f'Failed to send email for order {order.order_number}: {e}')

    @action(detail=False, methods=['get'], url_path='my-orders')
    def my_orders(self, request):
        if not request.user.is_authenticated:
            return Response({'error': 'Authentication required'}, status=status.HTTP_401_UNAUTHORIZED)
        orders = DigitalOrder.objects.filter(buyer=request.user)
        serializer = DigitalOrderSerializer(orders, many=True)
        return Response(serializer.data)


class WithdrawalViewSet(viewsets.ModelViewSet):
    authentication_classes = [JWTAuthentication, SessionAuthentication]
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = WithdrawalRequestSerializer

    def get_queryset(self):
        try:
            # Admins/Staff can see all withdrawal requests
            if self.request.user.is_staff or self.request.user.role == 'admin':
                return WithdrawalRequest.objects.all()
            return WithdrawalRequest.objects.filter(user=self.request.user)
        except Exception:
            return WithdrawalRequest.objects.none()

    def list(self, request, *args, **kwargs):
        try:
            return super().list(request, *args, **kwargs)
        except Exception as e:
            logger.exception(f"Error listing withdrawals for user {request.user.id}: {e}")
            return Response([])

    def create(self, request, *args, **kwargs):
        withdrawal_source = request.data.get('withdrawal_source', 'seller_revenue')

        if withdrawal_source == 'user_wallet':
            from transactions.models import UserWallet
            user_wallet = UserWallet.get_or_create_wallet(request.user)
            available_balance = user_wallet.balance or Decimal('0')
        else:
            # Calculate balance (Strictly Seller & Creator Revenue: Digital + Course + Completed Sinergy Non-COD)
            try:
                total_sales = DigitalOrder.objects.filter(
                    product_owner=request.user,
                    payment_status='verified',
                    paid_to_seller_directly=False
                ).aggregate(total=Sum('amount'))['total'] or Decimal('0')
                
                # Add Course sales (using the new persistent instructor field)
                total_course_sales = CourseEnrollment.objects.filter(
                    instructor=request.user,
                    payment_status__in=['verified', 'paid'],
                    paid_to_seller_directly=False
                ).aggregate(total=Sum('amount'))['total'] or Decimal('0')
                
                total_sinergy_completed = Order.objects.filter(
                    seller=request.user,
                    status__in=['Selesai', 'selesai', 'SELESAI', 'Delivered', 'delivered', 'DELIVERED'],
                    paid_to_seller_directly=False
                ).exclude(
                    payment_method__iexact='cod'
                ).aggregate(
                    total=Sum(F('total_price') - F('voucher_nominal'), output_field=DecimalField())
                )['total'] or Decimal('0')

                # Seller earnings from sales only (UserWallet is separated for personal shopping/refunds)
                total_sales = total_sales + total_course_sales + Decimal(total_sinergy_completed)
            except Exception as e:
                logger.error(f"Error calculating total sales: {e}")
                total_sales = Decimal('0')

            try:
                total_withdrawn = WithdrawalRequest.objects.filter(
                    user=request.user,
                    withdrawal_source='seller_revenue',
                    status__in=['pending', 'approved']
                ).aggregate(total=Sum('total_deduction'))['total'] or Decimal('0')
            except Exception:
                total_withdrawn = Decimal('0')

            available_balance = total_sales - total_withdrawn

        try:
            amount = Decimal(request.data.get('amount', '0'))
            donation = Decimal(request.data.get('donation_amount', '0'))
            bank_name = request.data.get('bank_name', '').upper()
            
            # Admin fee logic
            admin_fee = Decimal('0')
            if bank_name not in ['BSI', 'GOPAY']:
                admin_fee = Decimal('6500')
            
            total_deduction = amount + donation + admin_fee

            if total_deduction > available_balance:
                return Response({'error': 'Saldo tidak mencukupi'}, status=status.HTTP_400_BAD_REQUEST)
            
            if amount <= 0:
                return Response({'error': 'Nominal penarikan harus lebih dari 0'}, status=status.HTTP_400_BAD_REQUEST)

            serializer = self.get_serializer(data=request.data)
            if serializer.is_valid():
                withdrawal_obj = serializer.save(
                    user=request.user,
                    admin_fee=admin_fee,
                    total_deduction=total_deduction,
                    withdrawal_source=withdrawal_source
                )

                # If from user_wallet, immediately debit the user's wallet
                if withdrawal_source == 'user_wallet':
                    from transactions.models import UserWallet
                    user_wallet = UserWallet.get_or_create_wallet(request.user)
                    user_wallet.debit(
                        amount=total_deduction,
                        transaction_type='WITHDRAWAL',
                        description=f"Pengajuan penarikan Saldo BAE ke {bank_name} {request.data.get('account_number')} a.n {request.data.get('account_name')}",
                        reference_withdrawal=withdrawal_obj
                    )

                return Response(serializer.data, status=status.HTTP_201_CREATED)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['get'])
    def balance(self, request):
        try:
            # --- Available (Withdrawable) Sales via Platform Gateway (Excluding COD) ---
            total_digital_sales_available = DigitalOrder.objects.filter(
                product_owner=request.user,
                payment_status='verified',
                paid_to_seller_directly=False
            ).aggregate(total=Sum('amount'))['total'] or Decimal('0')
            
            total_course_sales_available = CourseEnrollment.objects.filter(
                instructor=request.user,
                payment_status__in=['verified', 'paid'],
                paid_to_seller_directly=False
            ).aggregate(total=Sum('amount'))['total'] or Decimal('0')
            
            total_sinergy_completed_available = Order.objects.filter(
                seller=request.user,
                status__in=['Selesai', 'selesai', 'SELESAI', 'Delivered', 'delivered', 'DELIVERED'],
                paid_to_seller_directly=False
            ).exclude(
                payment_method__iexact='cod'
            ).aggregate(
                total=Sum(F('total_price') - F('voucher_nominal'), output_field=DecimalField())
            )['total'] or Decimal('0')

            # Pure seller revenue (without UserWallet e-wallet balance)
            total_sales_available = total_digital_sales_available + total_course_sales_available + Decimal(total_sinergy_completed_available)

            # --- Direct / COD (Non-Withdrawable via BAE Platform since cash/direct bank) ---
            from django.db.models import Q
            total_digital_sales_direct = DigitalOrder.objects.filter(
                product_owner=request.user,
                payment_status='verified',
                paid_to_seller_directly=True
            ).aggregate(total=Sum('amount'))['total'] or Decimal('0')
            
            total_course_sales_direct = CourseEnrollment.objects.filter(
                instructor=request.user,
                payment_status__in=['verified', 'paid'],
                paid_to_seller_directly=True
            ).aggregate(total=Sum('amount'))['total'] or Decimal('0')
            
            total_sinergy_completed_direct = Order.objects.filter(
                Q(paid_to_seller_directly=True) | Q(payment_method__iexact='cod'),
                seller=request.user,
                status__in=['Selesai', 'selesai', 'SELESAI', 'Delivered', 'delivered', 'DELIVERED']
            ).aggregate(
                total=Sum(F('total_price') - F('voucher_nominal'), output_field=DecimalField())
            )['total'] or Decimal('0')

            total_sales_direct = total_digital_sales_direct + total_course_sales_direct + Decimal(total_sinergy_completed_direct)

            # --- Sinergy Pending (separate BAE vs Direct/COD) ---
            total_sinergy_pending_available = Order.objects.filter(
                seller=request.user,
                status__in=['Paid', 'paid', 'PAID', 'Proses', 'proses', 'PROSES', 'Dikirim', 'dikirim', 'DIKIRIM', 'Shipped', 'shipped', 'SHIPPED', 'Komplain', 'komplain', 'KOMPLAIN', 'Banding', 'banding'],
                paid_to_seller_directly=False
            ).exclude(
                payment_method__iexact='cod'
            ).aggregate(
                total=Sum(F('total_price') - F('voucher_nominal'), output_field=DecimalField())
            )['total'] or Decimal('0')

            total_sinergy_pending_direct = Order.objects.filter(
                Q(paid_to_seller_directly=True) | Q(payment_method__iexact='cod'),
                seller=request.user,
                status__in=['Paid', 'paid', 'PAID', 'Proses', 'proses', 'PROSES', 'Dikirim', 'dikirim', 'DIKIRIM', 'Shipped', 'shipped', 'SHIPPED', 'Komplain', 'komplain', 'KOMPLAIN', 'Banding', 'banding']
            ).aggregate(
                total=Sum(F('total_price') - F('voucher_nominal'), output_field=DecimalField())
            )['total'] or Decimal('0')

            total_sales_all = total_sales_available + total_sales_direct + Decimal(total_sinergy_pending_available) + Decimal(total_sinergy_pending_direct)
        except Exception:
            total_sales_available = Decimal('0')
            total_sales_direct = Decimal('0')
            total_sales_all = Decimal('0')
            total_digital_sales_available = Decimal('0')
            total_digital_sales_direct = Decimal('0')
            total_course_sales_available = Decimal('0')
            total_course_sales_direct = Decimal('0')
            total_sinergy_completed_available = Decimal('0')
            total_sinergy_completed_direct = Decimal('0')
            total_sinergy_pending_available = Decimal('0')
            total_sinergy_pending_direct = Decimal('0')

        try:
            total_withdrawn = WithdrawalRequest.objects.filter(
                user=request.user,
                status__in=['pending', 'approved']
            ).aggregate(total=Sum('total_deduction'))['total'] or Decimal('0')
        except Exception:
            total_withdrawn = Decimal('0')

        return Response({
            'total_sales': total_sales_all,
            'total_digital_sales': total_digital_sales_available + total_digital_sales_direct,
            'total_course_sales': total_course_sales_available + total_course_sales_direct,
            'total_sinergy_sales': total_sinergy_completed_available + total_sinergy_completed_direct,
            'total_sinergy_pending': total_sinergy_pending_available + total_sinergy_pending_direct,
            'total_withdrawn': total_withdrawn,
            'available_balance': total_sales_available - total_withdrawn,
            'direct_sales_balance': total_sales_direct,
            'pending_balance': total_sinergy_pending_available + total_sinergy_pending_direct
        })

    @action(detail=False, methods=['get'], url_path='admin-list', permission_classes=[permissions.IsAdminUser])
    def admin_list(self, request):
        queryset = WithdrawalRequest.objects.all()
        serializer = WithdrawalRequestAdminSerializer(queryset, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['patch'], url_path='admin-process', permission_classes=[permissions.IsAdminUser])
    def admin_process(self, request, pk=None):
        instance = self.get_object()
        serializer = WithdrawalRequestAdminSerializer(instance, data=request.data, partial=True)
        if serializer.is_valid():
            # Save and get the updated instance
            updated_instance = serializer.save()
            
            # If rejected and it was a user_wallet withdrawal, refund back to UserWallet
            if updated_instance.status == 'rejected' and updated_instance.withdrawal_source == 'user_wallet':
                from transactions.models import UserWallet
                user_wallet = UserWallet.get_or_create_wallet(updated_instance.user)
                user_wallet.credit(
                    amount=updated_instance.total_deduction,
                    transaction_type='ADJUSTMENT',
                    description=f"Pengembalian saldo: Penarikan Saldo BAE #{updated_instance.id} ditolak: {updated_instance.rejection_reason or 'Ditolak Admin'}",
                    reference_withdrawal=updated_instance
                )

            # Use centralized email utility
            from barakah_app.utils import send_status_update_email
            
            if updated_instance.status in ['approved', 'rejected']:
                reason = updated_instance.rejection_reason if updated_instance.status == 'rejected' else None
                send_status_update_email(
                    updated_instance.user, 
                    f"Penarikan Saldo Rp {updated_instance.amount:,.0f}", 
                    updated_instance.status, 
                    reason
                )
            
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class AdminDigitalProductViewSet(viewsets.ModelViewSet):
    queryset = DigitalProduct.objects.all()
    serializer_class = DigitalProductSerializer
    permission_classes = [permissions.IsAdminUser]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    @action(detail=False, methods=['get'])
    def all_products(self, request):
        products = self.get_queryset()
        serializer = self.get_serializer(products, many=True)
        return Response(serializer.data)
    @action(detail=False, methods=['get'])
    def all_transactions(self, request):
        digital_orders = DigitalOrder.objects.all().select_related('digital_product', 'digital_product__user')
        course_enrollments = CourseEnrollment.objects.all().select_related('course', 'course__instructor')
        
        transactions = []
        
        for order in digital_orders:
            transactions.append({
                'id': order.id,
                'order_number': order.order_number,
                'type': 'digital',
                'product_title': order.digital_product.title if order.digital_product else "Unknown",
                'buyer_name': order.buyer_name,
                'buyer_email': order.buyer_email,
                'buyer_phone': order.buyer_phone,
                'amount': order.amount,
                'payment_status': order.payment_status,
                'created_at': order.created_at,
                'seller_name': order.digital_product.user.username if order.digital_product and order.digital_product.user else "Unknown"
            })
            
        for enrollment in course_enrollments:
            transactions.append({
                'id': enrollment.id,
                'order_number': enrollment.order_number,
                'type': 'course',
                'product_title': enrollment.course.title if enrollment.course else "Unknown",
                'buyer_name': enrollment.buyer_name,
                'buyer_email': enrollment.buyer_email,
                'buyer_phone': enrollment.buyer_phone,
                'amount': enrollment.amount,
                'payment_status': enrollment.payment_status,
                'created_at': enrollment.enrolled_at,
                'seller_name': enrollment.course.instructor.username if enrollment.course and enrollment.course.instructor else "Unknown"
            })
            
        # Sort by date descending
        transactions.sort(key=lambda x: x['created_at'], reverse=True)
        
        serializer = UnifiedTransactionSerializer(transactions, many=True)
        return Response(serializer.data)
