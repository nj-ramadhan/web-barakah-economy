from decimal import Decimal
import re
import secrets
import string
from django.db import models
from django.utils import timezone
from django.utils.text import slugify


CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'


def parse_package_price_amount(raw_price, default_amount=99000):
    """Extract numeric IDR integer amount from price strings like 'Rp 99.000'."""
    if isinstance(raw_price, (int, float, Decimal)):
        val = int(round(float(raw_price)))
        return val if val > 0 else default_amount
    digits = re.sub(r'\D+', '', str(raw_price or ''))
    if digits:
        val = int(digits)
        if val > 0:
            return val
    return default_amount


def generate_invitation_order_number():
    """Generate unique order number for digital invitation orders."""
    date_part = timezone.now().strftime('%Y%m%d')
    for _ in range(30):
        rand_part = ''.join(secrets.choice(CODE_ALPHABET) for _ in range(5))
        candidate = f"INV-{date_part}-{rand_part}"
        if not InvitationOrder.objects.filter(order_number=candidate).exists():
            return candidate
    return f"INV-{date_part}-{secrets.token_hex(3).upper()}"


def normalize_wa_number(raw_phone):
    """Normalize Indonesian/international phone number to digits-only format for wa.me links."""
    digits = re.sub(r'\D+', '', str(raw_phone or ''))
    if not digits:
        return ''
    if digits.startswith('0'):
        return '62' + digits[1:]
    if digits.startswith('8'):
        return '62' + digits
    return digits


def generate_unique_invitation_code(length=6):
    """Generate a collision-free uppercase alphanumeric code for invitation URLs."""
    for _ in range(30):
        code = ''.join(secrets.choice(CODE_ALPHABET) for _ in range(length))
        if not DigitalInvitation.objects.filter(unique_code__iexact=code).exists():
            return code
    return ''.join(secrets.choice(CODE_ALPHABET) for _ in range(length + 2))


class InvitationAsset(models.Model):
    CATEGORY_CHOICES = [
        ('ornament', 'Ornamen & Bunga'),
        ('background', 'Background & Tekstur'),
        ('frame', 'Bingkai Foto'),
        ('music', 'Musik Latar (MP3/Audio)'),
        ('other', 'Aset Lainnya'),
    ]

    name = models.CharField(max_length=160)
    category = models.CharField(max_length=30, choices=CATEGORY_CHOICES, default='ornament')
    file = models.FileField(upload_to='invitations/assets/')
    uploaded_by = models.ForeignKey(
        'accounts.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='invitation_assets'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} ({self.category})"


class InvitationTemplate(models.Model):
    CATEGORY_CHOICES = [
        ('floral', 'Floral & Romantic'),
        ('islamic', 'Islamic & Heritage'),
        ('modern', 'Modern Minimalist'),
        ('luxury', 'Luxury & Royal'),
        ('rustic', 'Rustic & Botanical'),
        ('custom', 'Custom Studio'),
    ]

    name = models.CharField(max_length=180)
    slug = models.SlugField(max_length=200, unique=True, blank=True)
    category = models.CharField(max_length=40, choices=CATEGORY_CHOICES, default='custom')
    description = models.TextField(blank=True, default='')
    thumbnail = models.ImageField(upload_to='invitations/template_thumbs/', null=True, blank=True)
    thumbnail_url = models.CharField(max_length=500, blank=True, default='')
    design_config = models.JSONField(default=dict, blank=True)
    is_active = models.BooleanField(default=True)
    is_system_preset = models.BooleanField(default=False)
    created_by = models.ForeignKey(
        'accounts.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='invitation_templates'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at', '-created_at']

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.name) or 'template'
            candidate = base
            idx = 1
            while InvitationTemplate.objects.filter(slug=candidate).exclude(pk=self.pk).exists():
                idx += 1
                candidate = f"{base}-{idx}"
            self.slug = candidate
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class InvitationLandingSetting(models.Model):
    """Pengaturan global landing page undangan digital & nomor WhatsApp default (Singleton)."""

    hero_badge = models.CharField(max_length=120, default='Platform Undangan Digital Profesional')
    hero_title = models.CharField(
        max_length=255,
        default='Undangan Digital Elegan & Siap Pakai dalam Hitungan Menit',
    )
    hero_subtitle = models.TextField(
        default='Pilih desain template favorit Anda, kirimkan data & foto, dan dapatkan link undangan unik dengan musik latar, Google Maps, amplop digital, serta RSVP tamu real-time.'
    )
    default_whatsapp = models.CharField(
        max_length=30,
        default='6285643848251',
        help_text='Nomor WhatsApp default bila pengunjung landing page tidak menggunakan link referral (?ref=)',
    )
    default_pic_name = models.CharField(max_length=120, default='Admin Barakah Undangan')
    wa_message_template = models.TextField(
        default="Assalamu'alaikum {pic_name}, saya ingin memesan Undangan Digital{template_part}. Mohon info detail pemesanannya."
    )
    pricing_packages = models.JSONField(
        default=list,
        blank=True,
        help_text='Daftar paket harga yang ditampilkan di landing page',
    )
    music_enabled = models.BooleanField(default=True)
    music_autoplay = models.BooleanField(default=True)
    music_url = models.CharField(max_length=500, blank=True, default='')
    music_title = models.CharField(max_length=150, blank=True, default='Musik Latar Undangan')
    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    @classmethod
    def get_settings(cls):
        obj = cls.objects.first()
        if not obj:
            obj = cls.objects.create(
                pricing_packages=[
                    {
                        'name': 'Paket Hemat',
                        'price': 'Rp 99.000',
                        'badge': 'Populer',
                        'features': [
                            'Pilih dari Template Studio',
                            'Link Unik (/undangan/KODE/slug)',
                            'Nama Tamu Personal (?to=...)',
                            'Musik Latar & Hitung Mundur',
                            'RSVP & Ucapan Doa Tamu',
                        ],
                    },
                    {
                        'name': 'Paket Premium',
                        'price': 'Rp 149.000',
                        'badge': 'Terlaris',
                        'features': [
                            'Semua Fitur Paket Hemat',
                            'Galeri Foto hingga 12 Foto',
                            'Linimasa Kisah Cinta',
                            'Amplop Digital Multi Rekening',
                            'Revisi Data & Foto Sepuasnya',
                        ],
                    },
                    {
                        'name': 'Paket Custom Eksklusif',
                        'price': 'Rp 249.000',
                        'badge': 'Custom Desain',
                        'features': [
                            'Desain Kustom Khusus Klien',
                            'Ornamen & Font Eksklusif',
                            'Prioritas Pengerjaan Express',
                            'Bantuan Input Daftar Tamu WA',
                            'Masa Aktif Selamanya',
                        ],
                    },
                ]
            )
        return obj

    def save(self, *args, **kwargs):
        if self.default_whatsapp:
            self.default_whatsapp = normalize_wa_number(self.default_whatsapp)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Setting Landing Undangan (WA Default: {self.default_whatsapp})"


class InvitationReferrer(models.Model):
    """User / PIC pembuat pengerjaan klien beserta kode referral dan nomor WA tujuan pemesanan."""

    user = models.ForeignKey(
        'accounts.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='invitation_referrals',
    )
    ref_code = models.SlugField(
        max_length=60,
        unique=True,
        db_index=True,
        help_text='Kode referral di URL landing page: /undangan?ref=kode',
    )
    display_name = models.CharField(max_length=120, help_text='Nama PIC / Desainer yang tampil ke calon klien')
    whatsapp_number = models.CharField(max_length=30, blank=True, default='', help_text='Nomor WA PIC tujuan wa.me')
    role_title = models.CharField(max_length=100, default='Desainer & PIC Undangan')
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['display_name']

    def save(self, *args, **kwargs):
        if not self.ref_code and self.user:
            self.ref_code = slugify(self.user.username) or f"pic-{self.user.id}"
        else:
            self.ref_code = slugify(self.ref_code) or 'pic'
        if not self.whatsapp_number and self.user and getattr(self.user, 'phone', ''):
            self.whatsapp_number = self.user.phone
        self.whatsapp_number = normalize_wa_number(self.whatsapp_number)
        if not self.display_name and self.user:
            profile = getattr(self.user, 'profile', None)
            self.display_name = (getattr(profile, 'name_full', '') if profile else '') or self.user.username
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.display_name} (?ref={self.ref_code})"


class DigitalInvitation(models.Model):
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('published', 'Aktif / Terbit'),
        ('archived', 'Arsip'),
    ]

    EVENT_CATEGORY_CHOICES = [
        ('wedding', 'Pernikahan / Walimatul Ursy'),
        ('khitanan', 'Khitanan / Walimatul Khitan'),
        ('aqiqah', 'Aqiqah & Tasmiyah'),
        ('acara', 'Acara / Undangan Umum'),
    ]

    template = models.ForeignKey(
        InvitationTemplate, on_delete=models.SET_NULL, null=True, blank=True, related_name='invitations'
    )
    assigned_pic = models.ForeignKey(
        InvitationReferrer,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='handled_invitations',
        help_text='User / PIC yang mengerjakan undangan klien ini',
    )
    unique_code = models.CharField(
        max_length=24, unique=True, blank=True, db_index=True,
        help_text="Kode unik di URL sebelum slug: /undangan/{unique_code}/{slug}"
    )
    slug = models.SlugField(
        max_length=180, blank=True, db_index=True,
        help_text="Slug URL setelah kode unik: /undangan/{unique_code}/{slug}"
    )
    title = models.CharField(max_length=220, help_text="Judul undangan, misal: Pernikahan Andi & Sari")
    client_name = models.CharField(max_length=150, blank=True, default='', help_text="Nama pemesan/klien")
    client_phone = models.CharField(max_length=30, blank=True, default='', help_text="Nomor WA klien")
    event_category = models.CharField(max_length=30, choices=EVENT_CATEGORY_CHOICES, default='wedding')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='published')
    views_count = models.PositiveIntegerField(default=0)
    client_data = models.JSONField(default=dict, blank=True)
    custom_design = models.JSONField(null=True, blank=True)
    created_by = models.ForeignKey(
        'accounts.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='digital_invitations'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at', '-created_at']
        indexes = [models.Index(fields=['unique_code', 'slug'])]

    def save(self, *args, **kwargs):
        if not self.unique_code:
            self.unique_code = generate_unique_invitation_code()
        else:
            self.unique_code = self.unique_code.strip().upper().replace(' ', '-')
        if not self.slug:
            self.slug = slugify(self.title) or 'undangan'
        else:
            self.slug = slugify(self.slug) or 'undangan'
        super().save(*args, **kwargs)

    @property
    def public_path(self):
        return f"/undangan/{self.unique_code}/{self.slug}"

    def __str__(self):
        return f"{self.title} ({self.unique_code}/{self.slug})"


class InvitationRsvp(models.Model):
    ATTENDANCE_CHOICES = [
        ('hadir', 'Hadir'),
        ('tidak_hadir', 'Tidak Hadir'),
        ('ragu', 'Masih Ragu'),
    ]

    invitation = models.ForeignKey(
        DigitalInvitation, on_delete=models.CASCADE, related_name='rsvps'
    )
    guest_name = models.CharField(max_length=120)
    guest_relation = models.CharField(max_length=120, blank=True, default='', help_text='Misal: Keluarga, Teman Kuliah, Rekan Kerja')
    guest_phone = models.CharField(max_length=30, blank=True, default='')
    attendance = models.CharField(max_length=20, choices=ATTENDANCE_CHOICES, default='hadir')
    guest_count = models.PositiveSmallIntegerField(default=1)
    message = models.TextField(blank=True, default='')
    is_visible = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.guest_name} - {self.invitation.unique_code}"


class InvitationOrder(models.Model):
    """Pesanan masuk pembuat undangan digital dari Landing Page dengan pembayaran QRIS/Manual & hak klaim referral."""

    PAYMENT_METHOD_CHOICES = [
        ('dynaqris', 'DynaQRIS Otomatis'),
        ('manual', 'Transfer / QRIS Manual'),
    ]
    PAYMENT_STATUS_CHOICES = [
        ('pending', 'Menunggu Pembayaran'),
        ('paid', 'Sudah Dibayar'),
        ('cancelled', 'Dibatalkan'),
    ]
    FULFILLMENT_STATUS_CHOICES = [
        ('new', 'Baru / Perlu Follow Up'),
        ('followed_up', 'Sudah Di-Follow Up'),
        ('in_progress', 'Sedang Dikerjakan'),
        ('completed', 'Selesai / Terbit'),
        ('cancelled', 'Dibatalkan'),
    ]
    CLAIM_SOURCE_CHOICES = [
        ('direct', 'Konsumen Langsung Web'),
        ('referral', 'Konsumen Referral (?ref)'),
        ('admin_assigned', 'Tugas Dikirim oleh Admin'),
    ]

    order_number = models.CharField(max_length=40, unique=True, db_index=True, blank=True)
    template = models.ForeignKey(
        InvitationTemplate, on_delete=models.SET_NULL, null=True, blank=True, related_name='orders'
    )
    design_label = models.CharField(max_length=180, blank=True, default='')
    package_name = models.CharField(max_length=150)
    base_amount = models.DecimalField(max_digits=12, decimal_places=2)
    admin_fee = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    final_amount = models.DecimalField(max_digits=12, decimal_places=2)

    customer_name = models.CharField(max_length=150)
    customer_phone = models.CharField(max_length=30)
    customer_email = models.EmailField()
    customer_notes = models.TextField(blank=True, default='')

    # Jejak referral asli dari link ?ref= saat konsumen checkout
    referrer = models.ForeignKey(
        InvitationReferrer,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='referred_orders',
        help_text='PIC referral pemilik link ?ref= asal konsumen',
    )
    ref_code_used = models.CharField(max_length=60, blank=True, default='')

    # Pemegang hak klaim aktif / PIC yang ditugaskan mengerjakan
    assigned_pic = models.ForeignKey(
        InvitationReferrer,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_orders',
        help_text='PIC pemegang hak klaim & penanggung jawab pengerjaan pesanan ini',
    )
    claim_source = models.CharField(max_length=25, choices=CLAIM_SOURCE_CHOICES, default='direct')
    assigned_by = models.ForeignKey(
        'accounts.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_invitation_orders',
    )
    assigned_at = models.DateTimeField(null=True, blank=True)
    claim_note = models.TextField(blank=True, default='')

    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHOD_CHOICES, default='dynaqris')
    payment_status = models.CharField(max_length=20, choices=PAYMENT_STATUS_CHOICES, default='pending')
    payment_proof = models.ImageField(upload_to='invitations/order_proofs/', null=True, blank=True)
    paid_at = models.DateTimeField(null=True, blank=True)

    fulfillment_status = models.CharField(max_length=25, choices=FULFILLMENT_STATUS_CHOICES, default='new')
    invitation = models.ForeignKey(
        DigitalInvitation,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='source_orders',
        help_text='Undangan digital klien yang dibuat dari pesanan ini',
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        if not self.order_number:
            self.order_number = generate_invitation_order_number()
        if self.customer_phone:
            self.customer_phone = normalize_wa_number(self.customer_phone)
        if not self.final_amount:
            self.final_amount = (self.base_amount or Decimal('0')) + (self.admin_fee or Decimal('0'))
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.order_number} - {self.customer_name} ({self.payment_status})"
