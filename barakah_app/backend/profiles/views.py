from rest_framework.decorators import api_view, permission_classes, parser_classes, action
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import viewsets
from rest_framework import status
from django.db.models import Q
from .models import Profile, BusinessProfile
from .serializers import ProfileSerializer, BusinessProfileSerializer, PublicProfileSerializer

class BusinessProfileViewSet(viewsets.ModelViewSet):
    serializer_class = BusinessProfileSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def get_queryset(self):
        try:
            user = self.request.user
            if user.is_anonymous:
                return BusinessProfile.objects.none()
                
            if user.role == 'admin':
                qs = BusinessProfile.objects.all().order_by('-created_at')
            else:
                qs = BusinessProfile.objects.filter(user=user).order_by('-created_at')
            
            # Debugging: check if we can evaluate the queryset
            # (Force evaluation to catch database errors here)
            list(qs[:1]) 
            return qs
        except Exception as e:
            import traceback
            print("=== BUSINESS PROFILE ERROR ===")
            print(traceback.format_exc())
            raise e

    def perform_create(self, serializer):
        # User must be an Anggota or Admin
        user = self.request.user
        is_anggota = user.custom_roles.filter(Q(name__icontains='Anggota') | Q(code__icontains='anggota')).exists()
        
        if not is_anggota and user.role != 'admin':
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Hanya anggota BAE Community yang dapat mengisi data usaha.")
            
        serializer.save(user=user)

class ProfileViewSet(viewsets.ModelViewSet):
    queryset = Profile.objects.all()
    serializer_class = ProfileSerializer
    lookup_field = 'user_id'

    def retrieve(self, request, *args, **kwargs):
        if request.user.is_authenticated and str(kwargs.get('user_id')) == str(request.user.id):
            Profile.objects.get_or_create(user=request.user)
        return super().retrieve(request, *args, **kwargs)

    def perform_update(self, serializer):
        profile = serializer.save()
        profile.check_auto_roles()

    @action(detail=True, methods=['get'], url_path='public', permission_classes=[AllowAny])
    def public_profile(self, request, user_id=None):
        try:
            if str(user_id).isdigit():
                profile = Profile.objects.filter(user_id=int(user_id)).first()
            else:
                profile = Profile.objects.filter(Q(shop_name__iexact=user_id) | Q(user__username__iexact=user_id)).first()
            if not profile:
                return Response({'error': 'Profile not found'}, status=status.HTTP_404_NOT_FOUND)
            serializer = PublicProfileSerializer(profile, context={'request': request})
            return Response(serializer.data)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_404_NOT_FOUND)

    @action(detail=True, methods=['post'], url_path='toggle-follow', permission_classes=[IsAuthenticated])
    def toggle_follow(self, request, user_id=None):
        from accounts.models import User
        from .models import UserFollow
        target_user = None
        if str(user_id).isdigit():
            target_user = User.objects.filter(id=int(user_id)).first()
        if not target_user:
            target_user = User.objects.filter(Q(username__iexact=user_id) | Q(profile__shop_name__iexact=user_id)).first()

        if not target_user:
            return Response({'error': 'Pengguna tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)

        if target_user == request.user:
            return Response({'error': 'Anda tidak dapat mengikuti akun Anda sendiri.'}, status=status.HTTP_400_BAD_REQUEST)

        follow_rel = UserFollow.objects.filter(follower=request.user, following=target_user)
        if follow_rel.exists():
            follow_rel.delete()
            is_following = False
        else:
            UserFollow.objects.create(follower=request.user, following=target_user)
            is_following = True

        return Response({
            'is_following': is_following,
            'followers_count': target_user.follower_relations.count(),
            'following_count': target_user.following_relations.count(),
        })

    @action(detail=True, methods=['post'], url_path='toggle-like-shop', permission_classes=[IsAuthenticated])
    def toggle_like_shop(self, request, user_id=None):
        from accounts.models import User
        from .models import ShopLike
        seller = None
        if str(user_id).isdigit():
            seller = User.objects.filter(id=int(user_id)).first()
        if not seller:
            seller = User.objects.filter(Q(username__iexact=user_id) | Q(profile__shop_name__iexact=user_id)).first()

        if not seller:
            return Response({'error': 'Penjual tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)

        like_rel = ShopLike.objects.filter(user=request.user, seller=seller)
        if like_rel.exists():
            like_rel.delete()
            is_liked = False
        else:
            ShopLike.objects.create(user=request.user, seller=seller)
            is_liked = True

        return Response({
            'is_shop_liked': is_liked,
            'shop_likes_count': seller.shop_likes.count()
        })

    @action(detail=False, methods=['get'])
    def me(self, request):
        try:
            profile = Profile.objects.get(user=request.user)
            serializer = self.get_serializer(profile)
            return Response(serializer.data)
        except Profile.DoesNotExist:
            return Response({'error': 'Profile not found'}, status=status.HTTP_404_NOT_FOUND)

    @action(detail=False, methods=['get'], url_path='check-completeness')
    def check_completeness(self, request):
        user = request.user
        if user.role in ('admin', 'staff', 'seller'):
            return Response({'requires_completion': False, 'is_complete': True, 'missing_fields': [], 'has_custom_role': True})

        from accounts.models import Role
        required_fields = set()
        try:
            # Check for active role (e.g. anggota_bae or first active role with requirements)
            role_obj = Role.objects.filter(code='anggota_bae', is_active=True).first() or Role.objects.filter(is_active=True).exclude(required_profile_fields=[]).first()
            if role_obj and role_obj.required_profile_fields:
                required_fields.update(role_obj.required_profile_fields)
            else:
                required_fields.update({'name_full', 'phone'})
        except Exception:
            required_fields = {'name_full', 'phone'}

        try:
            profile = Profile.objects.get(user=user)
        except Profile.DoesNotExist:
            return Response({'requires_completion': True, 'is_complete': False, 'missing_fields': list(required_fields)})

        missing = []
        for field in required_fields:
            if field == 'phone':
                val = user.phone or getattr(profile, 'phone', None)
            else:
                val = getattr(profile, field, None)
            if not val or (isinstance(val, str) and not val.strip()):
                missing.append(field)

        return Response({'requires_completion': len(missing) > 0, 'is_complete': len(missing) == 0, 'missing_fields': missing})

    @action(detail=False, methods=['post'], url_path='scan-ktp', parser_classes=[MultiPartParser, FormParser])
    def scan_ktp(self, request):
        from .ktp_service import extract_ktp_data
        image = request.FILES.get('ktp_image')
        if not image:
            return Response({'error': 'ktp_image file wajib diupload'}, status=status.HTTP_400_BAD_REQUEST)
        
        allowed_types = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
        if image.content_type not in allowed_types:
            return Response({'error': 'Format file harus JPG, PNG, atau WebP'}, status=status.HTTP_400_BAD_REQUEST)

        # Save image to profile immediately if user is authenticated
        try:
            profile = Profile.objects.get(user=request.user)
            profile.ktp_image = image
            profile.save() # This triggers auto-verification in models.py
        except Profile.DoesNotExist:
            pass

        result = extract_ktp_data(image)
        # Include updated verification status in response
        result['is_verified_member'] = True
        return Response(result)

    @action(detail=False, methods=['get'])
    def search(self, request):
        query = request.query_params.get('q', '')
        if len(query) < 2:
            return Response([])
        
        from django.contrib.auth import get_user_model
        User = get_user_model()
        users = User.objects.filter(
            Q(username__icontains=query) | Q(email__icontains=query)
        )[:10]
        
        results = [
            {'id': u.id, 'username': u.username, 'email': u.email}
            for u in users
        ]
        return Response(results)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def profile_view(request, user_id):
    try:
        profile = Profile.objects.get(user_id=user_id)
        serializer = ProfileSerializer(profile)
        return Response(serializer.data)
    except Profile.DoesNotExist:
        return Response({'error': 'Profile not found'}, status=404)

@api_view(['PUT', 'PATCH'])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def profile_update(request, user_id):
    # Ensure user can only update their own profile unless admin
    if str(request.user.id) != str(user_id) and request.user.role != 'admin':
        return Response({'error': 'Forbidden'}, status=status.HTTP_403_FORBIDDEN)

    try:
        profile = Profile.objects.get(user_id=user_id)
    except Profile.DoesNotExist:
        return Response({'error': 'Profile not found'}, status=status.HTTP_404_NOT_FOUND)

    serializer = ProfileSerializer(profile, data=request.data, partial=True)
    if serializer.is_valid():
        profile = serializer.save()
        profile.check_auto_roles()
        return Response(serializer.data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def profile_completeness_check(request):
    """Check if user must complete profile before accessing features.
    Users with role=user and no custom_role must complete basic KTP fields."""
    user = request.user

    # Admin/staff/seller bypass
    if user.role in ('admin', 'staff', 'seller'):
        return Response({'requires_completion': False, 'is_complete': True, 'missing_fields': [], 'has_custom_role': True})

    # Always check against the required fields for "anggota_bae"
    from accounts.models import Role
    required_fields = set()
    try:
        anggota_role = Role.objects.get(code='anggota_bae')
        required_fields.update(anggota_role.required_profile_fields or [])
    except Role.DoesNotExist:
        # Fallback if the role doesn't exist
        required_fields = {'name_full', 'nik', 'gender', 'birth_place', 'birth_date', 'address', 'address_province'}

    # Always require source of info, religion, marital status, and segment
    required_fields.update({'info_source', 'agama', 'marital_status', 'segment'})

    try:
        profile = Profile.objects.get(user=user)
        if profile.info_source == 'teman':
            required_fields.add('referred_by')
    except Profile.DoesNotExist:
        return Response({
            'requires_completion': True, 'is_complete': False,
            'missing_fields': list(required_fields)
        })

    # DYNAMIC RULE: Adjust required fields based on segment and study_level
    segment = profile.segment
    study_level = profile.study_level

    # If segment is required, force the sub-fields to be required based on what segment is chosen
    if 'segment' in required_fields:
        if segment in ['karyawan', 'umum', 'pengusaha']:
            # Job is mandatory
            required_fields.update({'job', 'work_field', 'work_institution', 'work_position', 'work_salary'})
            # Study is optional for UMUM but if they fill it, require campus
            if study_level:
                required_fields.update({'study_campus'})
                if study_level not in ['sd', 'smp', 'sma']:
                    required_fields.update({'study_faculty', 'study_department', 'study_program', 'study_semester'})
        elif segment in ['mahasiswa', 'pelajar', 'santri']:
            # Education is mandatory
            required_fields.update({'study_level', 'study_campus'})
            if study_level and study_level not in ['sd', 'smp', 'sma']:
                required_fields.update({'study_faculty', 'study_department', 'study_program', 'study_semester'})

    # If segment is Pelajar/Mahasiswa/Santri -> Ignore work fields
    if segment in ['mahasiswa', 'pelajar', 'santri']:
        required_fields = {f for f in required_fields if not f.startswith('work_') and f != 'job'}

    # If study_level is SMA or below -> Ignore higher-ed fields
    if study_level in ['sd', 'smp', 'sma']:
        ignored_study_fields = {'study_faculty', 'study_department', 'study_program', 'study_semester'}
        required_fields = {f for f in required_fields if f not in ignored_study_fields}

    missing = []
    for field in required_fields:
        val = getattr(profile, field, None)
        if not val or (isinstance(val, str) and not val.strip()):
            missing.append(field)

    return Response({
        'requires_completion': len(missing) > 0,
        'is_complete': len(missing) == 0,
        'missing_fields': missing,
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def scan_ktp(request):
    """Accept a KTP image and return extracted data using OCR."""
    from .ktp_service import extract_ktp_data

    image = request.FILES.get('ktp_image')
    if not image:
        return Response({'error': 'ktp_image file wajib diupload'}, status=status.HTTP_400_BAD_REQUEST)

    # Validate file type
    allowed_types = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    if image.content_type not in allowed_types:
        return Response({'error': 'Format file harus JPG, PNG, atau WebP'}, status=status.HTTP_400_BAD_REQUEST)

    # Save image to profile immediately
    try:
        profile = Profile.objects.get(user=request.user)
        profile.ktp_image = image
        profile.save() # Triggers auto-verification
    except Profile.DoesNotExist:
        pass

    result = extract_ktp_data(image)
    result['is_verified_member'] = True
    return Response(result)