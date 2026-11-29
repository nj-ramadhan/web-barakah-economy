# accounts/models.py
from django.db import models
from django.contrib.auth.models import AbstractUser


class Role(models.Model):
    """Dynamic role with configurable menu access and profile requirements."""
    name = models.CharField(max_length=50, unique=True)
    code = models.CharField(max_length=30, unique=True)
    description = models.TextField(blank=True)
    level = models.IntegerField(default=0, blank=True, help_text="Tingkatan role untuk hierarki/rumus")
    accessible_menus = models.JSONField(default=list, blank=True,
        help_text="List of menu keys this role can access")
    required_profile_fields = models.JSONField(default=list, blank=True,
        help_text="Profile fields required for verified member with this role")
    is_active = models.BooleanField(default=True)
    is_automatic = models.BooleanField(default=True, 
        help_text="If True, this role can be obtained automatically via profile completion.")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name


class UserLabel(models.Model):
    """Labels for categorizing users. Code is obfuscated for non-admin."""
    name = models.CharField(max_length=50)
    code = models.CharField(max_length=20, unique=True)
    color = models.CharField(max_length=20, default='gray')
    level = models.IntegerField(default=0, blank=True, help_text="Tingkatan label untuk rumus/filter")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return f"{self.name} ({self.code})"


class LingkupTugas(models.Model):
    """Lingkup Tugas untuk user (contoh: Pusat, Wilayah, dll)."""
    name = models.CharField(max_length=50)
    code = models.CharField(max_length=20, unique=True)
    color = models.CharField(max_length=20, default='blue')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return f"{self.name} ({self.code})"


class BidangTugas(models.Model):
    """Bidang Tugas untuk user (contoh: Manajemen Umum, SDM, dll)."""
    name = models.CharField(max_length=50)
    code = models.CharField(max_length=20, unique=True)
    color = models.CharField(max_length=20, default='emerald')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return f"{self.name} ({self.code})"


class User(AbstractUser):
    ROLE_CHOICES = (
        ('user', 'User / Peminat'),
        ('seller', 'Seller / Penjual'),
        ('admin', 'Admin Barakah'),
        ('staff', 'Staff / Pengelola'),
    )

    email = models.EmailField(unique=True, null=True, blank=True)
    phone = models.CharField(max_length=20, blank=True, null=True)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='user')
    is_verified_member = models.BooleanField(default=False)
    user_agreement_accepted = models.BooleanField(default=False, help_text="Tandai jika user telah menyetujui user agreement")

    # Dynamic role & label system
    custom_roles = models.ManyToManyField(Role, blank=True, related_name='users')
    labels = models.ManyToManyField(UserLabel, blank=True, related_name='users')
    lingkup_tugas = models.ManyToManyField(LingkupTugas, blank=True, related_name='users')
    bidang_tugas = models.ManyToManyField(BidangTugas, blank=True, related_name='users')
    position = models.CharField(max_length=100, blank=True, null=True, help_text="Jabatan di BAE")
    event_attendance_json = models.JSONField(default=list, blank=True, help_text="Cached list of attended events")

    # Kaderisasi fields
    KELAS_ACADEMY_CHOICES = [
        ('PRA', 'PRA'),
        ('MUDA-1', 'MUDA-1'),
        ('MUDA-2', 'MUDA-2'),
        ('MUDA-3', 'MUDA-3'),
        ('MADYA-1', 'MADYA-1'),
        ('MADYA-2', 'MADYA-2'),
        ('MADYA-3', 'MADYA-3'),
        ('MADYA-P', 'MADYA-P'),
    ]
    JENJANG_PEMAHAMAN_CHOICES = [
        ('PRA', 'PRA'),
        ('MUDA', 'MUDA'),
        ('MADYA', 'MADYA'),
        ('UTAMA', 'UTAMA'),
        ('PETUGAS', 'PETUGAS'),
        ('PENGURUS', 'PENGURUS'),
        ('IBU IBU', 'IBU IBU'),
    ]
    JENJANG_KESIAPAN_CHOICES = [
        ('RELAWAN', 'RELAWAN'),
        ('MUDA', 'MUDA'),
        ('MUDA+', 'MUDA+'),
        ('MADYA', 'MADYA'),
        ('MADYA+', 'MADYA+'),
        ('UTAMA', 'UTAMA'),
    ]
    TUGAS_FUNGSI_CHOICES = [
        ('UP SR', 'UP SR'),
        ('KASI', 'KASI'),
        ('UP RM', 'UP RM'),
        ('KAUR', 'KAUR'),
        ('AK', 'AK'),
        ('MPT', 'MPT'),
        ('MK', 'MK'),
    ]
    SADAR_DONASI_CHOICES = [
        ('WI', 'WI'),
        ('WZU', 'WZU'),
        ('WZK', 'WZK'),
        ('W5P', 'W5P'),
    ]
    kelas_academy = models.CharField(max_length=10, blank=True, null=True, choices=KELAS_ACADEMY_CHOICES)
    jenjang_pemahaman = models.CharField(max_length=10, blank=True, null=True, choices=JENJANG_PEMAHAMAN_CHOICES)
    jenjang_kesiapan = models.CharField(max_length=10, blank=True, null=True, choices=JENJANG_KESIAPAN_CHOICES)
    tugas_fungsi = models.CharField(max_length=20, blank=True, null=True, choices=TUGAS_FUNGSI_CHOICES)
    sadar_donasi = models.CharField(max_length=10, blank=True, null=True, choices=SADAR_DONASI_CHOICES)
    rombel = models.CharField(max_length=50, blank=True, null=True, help_text="Nama rombongan belajar")
    tgl_alih_jenjang = models.DateField(blank=True, null=True, help_text="Tanggal alih jenjang terakhir")
    keterangan = models.TextField(blank=True, null=True, help_text="Keterangan tambahan kaderisasi")

    def __str__(self):
        return f"{self.username} ({self.get_role_display()})"

    @property
    def total_meetings_present(self):
        from meetings.models import MeetingParticipant
        return MeetingParticipant.objects.filter(user=self, status='present').count()

    @property
    def total_meetings_absent(self):
        from meetings.models import MeetingParticipant
        return MeetingParticipant.objects.filter(user=self, status='absent').count()

    def get_meeting_attendance_summary(self):
        return {
            'present': self.total_meetings_present,
            'absent': self.total_meetings_absent,
            'total': self.total_meetings_present + self.total_meetings_absent
        }

    def has_menu_access(self, menu_key):
        """Check if user has access to a specific menu via custom_roles."""
        if not self.is_authenticated:
            return False
        if self.role == 'admin' or self.is_staff:
            return True
        
        # Defensive check for ManyToMany manager
        try:
            roles_manager = getattr(self, 'custom_roles', None)
            if roles_manager is None:
                logger.warning(f"User {self.username} has no custom_roles attribute or it is None")
                return False
                
            if not hasattr(roles_manager, 'filter'):
                logger.warning(f"User {self.username} custom_roles has no .filter() method: {type(roles_manager)}")
                return False

            active_roles = roles_manager.filter(is_active=True)
            for role in active_roles:
                if role.accessible_menus and (menu_key in role.accessible_menus or '*' in role.accessible_menus):
                    return True

            if menu_key == 'digital_invitations':
                ref_manager = getattr(self, 'invitation_referrals', None)
                if ref_manager is not None and hasattr(ref_manager, 'filter') and ref_manager.filter(is_active=True).exists():
                    return True
        except Exception as e:
            import traceback
            logger.error(f"Error in has_menu_access for {self.username}: {str(e)}\n{traceback.format_exc()}")
        return False

    def get_all_accessible_menus(self):
        """Get all menu keys accessible by this user."""
        if not self.is_authenticated:
            return []
        if self.role == 'admin' or self.is_staff:
            return ['*']
            
        menus = set()
        try:
            roles_manager = getattr(self, 'custom_roles', None)
            if roles_manager:
                if hasattr(roles_manager, 'filter'):
                    for r in roles_manager.filter(is_active=True):
                        menus.update(r.accessible_menus or [])
                else:
                    logger.warning(f"User {self.username} custom_roles in get_all_accessible_menus has no .filter()")

            ref_manager = getattr(self, 'invitation_referrals', None)
            if ref_manager is not None and hasattr(ref_manager, 'filter') and ref_manager.filter(is_active=True).exists():
                menus.add('digital_invitations')
        except Exception as e:
            import traceback
            logger.error(f"Error in get_all_accessible_menus for {self.username}: {str(e)}\n{traceback.format_exc()}")
        return list(menus)

    @property
    def is_profile_complete(self):
        """Checks if user has filled minimal mandatory fields."""
        profile = getattr(self, 'profile', None)
        phone = self.phone or (getattr(profile, 'phone', None) if profile else None)
        name_full = getattr(profile, 'name_full', None) if profile else None
        return bool(phone and name_full and str(phone).strip() and str(name_full).strip())


class UserAgreement(models.Model):
    title = models.CharField(max_length=255, default="Lembar Kesepakatan & Ketentuan Data")
    subtitle = models.CharField(max_length=255, default="Komitmen Keamanan & Privasi Barakah Economy Community")
    content = models.TextField(default="")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "User Agreement"
        verbose_name_plural = "User Agreement"

    def __str__(self):
        return self.title


class UserDeviceSession(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='device_sessions')
    device_id = models.CharField(max_length=120, db_index=True)
    device_name = models.CharField(max_length=150, default='Unknown Device', help_text="e.g. Chrome di Windows Desktop, Safari di iPhone")
    device_type = models.CharField(max_length=50, default='desktop', help_text="desktop, mobile, tablet")
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True, default='')
    location_city = models.CharField(max_length=100, blank=True, default='')
    location_province = models.CharField(max_length=100, blank=True, default='')
    location_country = models.CharField(max_length=100, blank=True, default='Indonesia')
    is_active = models.BooleanField(default=True)
    is_blocked = models.BooleanField(default=False, help_text="Perangkat diblokir jika user mengklik Bukan Saya")
    security_token = models.CharField(max_length=64, blank=True, null=True, unique=True, help_text="Token verifikasi keamanan untuk konfirmasi/blokir")
    created_at = models.DateTimeField(auto_now_add=True)
    last_active = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-last_active']
        unique_together = ('user', 'device_id')

    def __str__(self):
        return f"{self.user.username} - {self.device_name} ({self.device_id[:8]})"


class WhatsAppBlastSession(models.Model):
    task_id = models.CharField(max_length=64, unique=True, db_index=True)
    title = models.CharField(max_length=200, blank=True, default='')
    campaign_source = models.CharField(max_length=50, default='custom_broadcast', help_text="custom_broadcast, event, meeting, users")
    message_template = models.TextField()
    has_image = models.BooleanField(default=False)
    image_filename = models.CharField(max_length=255, blank=True, default='')
    device_id = models.CharField(max_length=100, blank=True, null=True)
    created_by = models.ForeignKey('User', on_delete=models.SET_NULL, null=True, blank=True, related_name='wa_blast_sessions')
    status = models.CharField(max_length=20, default='queued', db_index=True)  # scheduled, queued, processing, completed, cancelled, failed
    total_recipients = models.IntegerField(default=0)
    success_count = models.IntegerField(default=0)
    failed_count = models.IntegerField(default=0)
    scheduled_at = models.DateTimeField(null=True, blank=True, db_index=True)
    scheduled_payload = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"BlastSession #{self.id} ({self.task_id[:8]}) - {self.total_recipients} recipients [{self.status}]"


class WhatsAppBlastRecipient(models.Model):
    session = models.ForeignKey(WhatsAppBlastSession, on_delete=models.CASCADE, related_name='recipients')
    phone = models.CharField(max_length=40, db_index=True)
    name = models.CharField(max_length=150, blank=True, default='')
    message = models.TextField(blank=True, default='')
    status = models.CharField(max_length=20, default='pending', db_index=True)  # pending, success, failed
    error_message = models.TextField(blank=True, null=True)
    sent_at = models.DateTimeField(null=True, blank=True)
    retry_count = models.IntegerField(default=0)

    class Meta:
        ordering = ['id']

    def __str__(self):
        return f"{self.phone} ({self.name}) - {self.status}"


