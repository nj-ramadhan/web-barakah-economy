from django.db import models
from accounts.models import User
from ckeditor.fields import RichTextField

class Event(models.Model):
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('pending', 'Pending Review'),
        ('approved', 'Approved'),
        ('internal', 'Internal Only (Hidden from Landing)'),
        ('rejected', 'Rejected'),
        ('cancelled', 'Cancelled'),
        ('ongoing', 'Ongoing'),
        ('completed', 'Completed'),
    ]

    title = models.CharField(max_length=255)
    slug = models.SlugField(max_length=255, unique=True, blank=True)
    description = RichTextField()
    short_description = models.TextField(blank=True, max_length=500)
    
    header_image = models.ImageField(upload_to='events/headers/', blank=True, null=True)
    header_image_full = models.ImageField(upload_to='events/headers/full/', blank=True, null=True)
    thumbnail = models.ImageField(upload_to='events/thumbnails/', blank=True, null=True)
    thumbnail_full = models.ImageField(upload_to='events/thumbnails/full/', blank=True, null=True)
    
    start_date = models.DateTimeField()
    end_date = models.DateTimeField(blank=True, null=True)
    location = models.CharField(max_length=255)
    location_url = models.URLField(blank=True, null=True)
    is_online = models.BooleanField(default=False, help_text="Apakah event ini diadakan secara online (Zoom/GMeet/dll)?")
    
    organizer_name = models.CharField(max_length=100)
    organizer_contact = models.CharField(max_length=50, blank=True)
    
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    is_featured = models.BooleanField(default=False)

    # Documentation
    documentation_link = models.URLField(blank=True, null=True)
    documentation_frame_1_1 = models.ImageField(upload_to='events/frames/', blank=True, null=True, help_text="Bingkai 1:1 format transparan (PNG/WebP) untuk otomatis overlay dokumentasi.")

    # Details
    capacity = models.IntegerField(blank=True, null=True, default=0, help_text="Kapasitas terbatas jika > 0, tak terbatas jika 0.")
    terms_do = models.TextField(blank=True, null=True, help_text="Baris baru memisahkan tiap point Do")
    terms_dont = models.TextField(blank=True, null=True, help_text="Baris baru memisahkan tiap point Dont")

    # HTM / Payment Settings
    PRICE_TYPE_CHOICES = [
        ('free', 'Gratis'),
        ('fixed', 'Berbayar (Fix)'),
        ('voluntary', 'Sukarela (Seikhlasnya)'),
        ('hybrid_1', 'Hybrid 1 (Min Fix + Topup)'),
        ('hybrid_2', 'Hybrid 2 (Pilihan Fix/Sukarela)'),
    ]
    price_type = models.CharField(max_length=20, choices=PRICE_TYPE_CHOICES, default='free')
    price_fixed = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    
    # Charity Collaboration Settings
    collab_charity = models.BooleanField(default=False, help_text="Aktifkan kolaborasi dengan program charity")
    charity = models.ForeignKey(
        'campaigns.Campaign',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='collab_events',
        help_text="Program charity yang dipilih untuk kolaborasi"
    )
    charity_split_mode = models.BooleanField(default=False, help_text="Bagi hasil pembayaran antara charity dan operasional")
    charity_split_type = models.CharField(
        max_length=10,
        choices=[('percent', 'Persentase'), ('nominal', 'Nominal')],
        default='percent',
        help_text="Tipe pembagian hasil (persen atau nominal)"
    )
    charity_charity_value = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
        help_text="Nilai pembagian untuk program charity (dalam % atau nominal Rp)"
    )
    charity_operational_value = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
        help_text="Nilai pembagian untuk operasional penyelenggara (dalam % atau nominal Rp)"
    )
    
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='created_events')
    rejection_reason = models.TextField(blank=True, null=True)
    view_count = models.PositiveIntegerField(default=0)
    likes = models.ManyToManyField(User, related_name='liked_events', blank=True)
    
    # New Fields for Attachments & Visibility
    attachment_file = models.FileField(upload_to='events/attachments/', blank=True, null=True, help_text="Lampiran berkas pendukung (PDF/Gambar/Dokumen)")
    attachment_file_title = models.CharField(max_length=100, blank=True, null=True, help_text="Judul untuk berkas (misal: Daftar Menu)")
    attachment_link = models.URLField(blank=True, null=True, help_text="Link tautan eksternal pendukung")
    attachment_link_title = models.CharField(max_length=100, blank=True, null=True, help_text="Judul untuk link (misal: Lokasi Gmaps)")
    VISIBILITY_CHOICES = [
        ('public', 'Umum (Tampil di Beranda)'),
        ('private', 'Privat (Hanya lewat link langsung)'),
    ]
    visibility = models.CharField(max_length=10, choices=VISIBILITY_CHOICES, default='public')
    visible_at = models.DateTimeField(blank=True, null=True, help_text="Waktu event mulai ditampilkan di publik (kosongkan jika langsung tampil)")
    registration_start_at = models.DateTimeField(blank=True, null=True, help_text="Waktu pendaftaran mulai dibuka (kosongkan jika langsung dibuka)")
    
    # Information fields
    category = models.CharField(max_length=100, blank=True, null=True, help_text="Kategori event (misal: Pelatihan, Seminar, dll)")
    has_certificate = models.BooleanField(default=False, help_text="Apakah event ini menyediakan sertifikat?")
    has_bib = models.BooleanField(default=False, help_text="Apakah event ini menyediakan nomor peserta (BIB)?")
    allow_ots_payment = models.BooleanField(default=False, help_text="Izinkan pembayaran di tempat (On The Spot)")
    committees = models.ManyToManyField(User, blank=True, related_name='committee_events', help_text="Panitia yang berhak melakukan scan kehadiran.")
    free_for_labels = models.ManyToManyField('accounts.UserLabel', blank=True, related_name='free_events', help_text="Label user yang digratiskan pendaftarannya.")
    has_special_qr = models.BooleanField(default=False, help_text="Apakah event ini menggunakan desain QR khusus?")
    
    blast_completed_message = models.TextField(blank=True, null=True, help_text="Template pesan WhatsApp blast saat event selesai.")
    has_blasted_completed = models.BooleanField(default=False, help_text="Tandai jika blasting WhatsApp saat event selesai sudah dikirim.")
    auto_post_to_activity = models.BooleanField(default=True, help_text="Otomatis posting ke kegiatan saat event selesai")
    additional_info = models.TextField(blank=True, null=True, help_text="Informasi tambahan untuk peserta setelah pendaftaran berhasil (ditampilkan di WA, Email, dan halaman sukses).")
    additional_link = models.URLField(max_length=500, blank=True, null=True, help_text="Tautan/Link tambahan untuk peserta setelah pendaftaran (misal grup WhatsApp, Zoom, dll).")
    additional_links = models.JSONField(default=list, blank=True, null=True, help_text="Daftar tautan/link pasca-pendaftaran dalam format JSON [{title, url}, ...]")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-start_date']

    def __str__(self):
        return self.title

    def get_additional_links_list(self):
        """Returns list of additional link dicts [{'title': '...', 'url': '...'}]"""
        import json
        links = self.additional_links or []
        if isinstance(links, str):
            try:
                links = json.loads(links)
            except Exception:
                links = []
        if not isinstance(links, list):
            links = []
        if not links and self.additional_link:
            links = [{"title": "", "url": self.additional_link}]
        return links

    def save(self, *args, **kwargs):
        if self.is_online:
            self.location = "Online"
            
        if not self.slug:
            from django.utils.text import slugify
            import uuid
            base_slug = slugify(self.title)
            if not base_slug: # Fallback for empty title/non-ascii
                base_slug = "event"
            
            slug = base_slug
            # Check for uniqueness and append suffix if needed
            while Event.objects.filter(slug=slug).exists():
                slug = f"{base_slug}-{uuid.uuid4().hex[:4]}"
            self.slug = slug
        
        # Sync header_image and header_image_full on update when thumbnail changes
        # (unless header_image was explicitly updated to a different file in the same save)
        if self.pk:
            try:
                orig = Event.objects.get(pk=self.pk)
                if self.thumbnail != orig.thumbnail and self.header_image == orig.header_image:
                    self.header_image = self.thumbnail
                if self.thumbnail_full != orig.thumbnail_full and self.header_image_full == orig.header_image_full:
                    self.header_image_full = self.thumbnail_full
            except Event.DoesNotExist:
                pass
        
        # If header_image is empty or missing on storage while thumbnail exists, use thumbnail
        if self.thumbnail and (
            not self.header_image
            or not self.header_image.name
            or not self.header_image.storage.exists(self.header_image.name)
        ):
            self.header_image = self.thumbnail
            
        if self.thumbnail_full and (
            not self.header_image_full
            or not self.header_image_full.name
            or not self.header_image_full.storage.exists(self.header_image_full.name)
        ):
            self.header_image_full = self.thumbnail_full
            
        super().save(*args, **kwargs)

class EventDocumentationImage(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='documentation_images')
    image = models.ImageField(upload_to='events/documentation/')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Documentation for {self.event.title}"

    def save(self, *args, **kwargs):
        is_new = self._state.adding
        super().save(*args, **kwargs)

        if is_new and self.event.documentation_frame_1_1 and self.image:
            try:
                from PIL import Image
                import os
                
                doc_path = self.image.path
                frame_path = self.event.documentation_frame_1_1.path
                
                if os.path.exists(doc_path) and os.path.exists(frame_path):
                    doc_img = Image.open(doc_path).convert("RGBA")
                    frame_img = Image.open(frame_path).convert("RGBA")
                    
                    # Crop to 4:5 (Width:Height)
                    width, height = doc_img.size
                    target_ratio = 4 / 5
                    current_ratio = width / height
                    
                    if current_ratio > target_ratio:
                        # Image is wider than 4:5, crop horizontal
                        new_height = height
                        new_width = int(new_height * target_ratio)
                    else:
                        # Image is taller than 4:5, crop vertical
                        new_width = width
                        new_height = int(new_width / target_ratio)
                    
                    left = (width - new_width) / 2
                    top = (height - new_height) / 2
                    right = (width + new_width) / 2
                    bottom = (height + new_height) / 2
                    
                    doc_img = doc_img.crop((left, top, right, bottom))
                    
                    # Resize doc to match exactly frame dimensions
                    f_width, f_height = frame_img.size
                    
                    doc_img = doc_img.resize((f_width, f_height), Image.Resampling.LANCZOS)
                    
                    combined = Image.alpha_composite(doc_img, frame_img)
                    final_img = combined.convert("RGB")
                    
                    final_img.save(doc_path, format="JPEG", quality=90)
            except Exception as e:
                import logging
                logging.getLogger(__name__).error(f"Error processing doc frame overlay: {str(e)}")

class EventGalleryImage(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='gallery_images')
    image = models.ImageField(upload_to='events/gallery/')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Gallery for {self.event.title}"

class EventPriceVariation(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='price_variations')
    title = models.CharField(max_length=255, help_text="Misal: Paket Platinum, Early Bird, dll")
    price = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    benefits = models.TextField(blank=True, null=True, help_text="Keterangan benefit yang didapat (pisahkan dengan baris baru)")
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', 'price']

    def __str__(self):
        return f"{self.title} - {self.event.title} (Rp {self.price})"

class EventSpeaker(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='speakers')
    name = models.CharField(max_length=255)
    role = models.CharField(max_length=255, blank=True, help_text="Misal: Pemateri Ahli")
    photo = models.ImageField(upload_to='events/speakers/', blank=True, null=True)
    link = models.URLField(blank=True, null=True, help_text="Link profil atau website narasumber")
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', 'id']

    def __str__(self):
        return f"{self.name} - {self.event.title}"

class EventSession(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='sessions')
    title = models.CharField(max_length=255, help_text="Misal: Sesi 1 - Pembukaan")
    start_time = models.DateTimeField(blank=True, null=True)
    end_time = models.DateTimeField(blank=True, null=True)
    order = models.PositiveIntegerField(default=0)
    is_finished = models.BooleanField(default=False)

    class Meta:
        ordering = ['order', 'start_time']

    def __str__(self):
        return f"{self.title} - {self.event.title}"

class EventAttendance(models.Model):
    registration = models.ForeignKey('EventRegistration', on_delete=models.CASCADE, related_name='attendances')
    session = models.ForeignKey(EventSession, on_delete=models.CASCADE, related_name='attendances', null=True, blank=True)
    attended_at = models.DateTimeField(auto_now_add=True)
    scanned_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        unique_together = ('registration', 'session')

    def __str__(self):
        return f"Attendance {self.registration.id} Sesi: {self.session.title if self.session else 'Umum'}"

class EventTeam(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='teams')
    name = models.CharField(max_length=255, help_text="Nama Tim (Misal: Team A)")
    capacity = models.PositiveIntegerField(default=10, help_text="Kapasitas maksimal pendaftar untuk tim ini")
    price_modifier = models.DecimalField(max_digits=12, decimal_places=2, default=0, help_text="Bisa bernilai minus untuk diskon, atau plus untuk biaya tambahan")
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', 'name']

    def __str__(self):
        return f"{self.name} - {self.event.title}"

class EventFormField(models.Model):
    FIELD_TYPES = [
        ('text', 'Short Text'),
        ('textarea', 'Long Text'),
        ('number', 'Number'),
        ('email', 'Email'),
        ('phone', 'Phone Number'),
        ('date', 'Date'),
        ('select', 'Dropdown Selection'),
        ('radio', 'Single Choice (Radio)'),
        ('checkbox', 'Multiple Choice (Checkboxes)'),
        ('file', 'File/Image Upload'),
    ]

    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='form_fields')
    label = models.CharField(max_length=255)
    field_type = models.CharField(max_length=20, choices=FIELD_TYPES)
    required = models.BooleanField(default=True)
    options = models.JSONField(blank=True, null=True, help_text="JSON array for select/radio/checkbox choices")
    placeholder = models.CharField(max_length=255, blank=True, null=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order']

    def __str__(self):
        return f"{self.event.title} - {self.label}"

class EventRegistration(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending Review'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]

    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='registrations')
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='event_registrations')
    price_variation = models.ForeignKey(EventPriceVariation, on_delete=models.SET_NULL, null=True, blank=True, related_name='registrations')
    team = models.ForeignKey(EventTeam, on_delete=models.SET_NULL, null=True, blank=True, related_name='registrations', help_text="Pilihan tim peserta")
    
    unique_code = models.CharField(max_length=20, unique=True, blank=True)
    guest_name = models.CharField(max_length=255, blank=True, null=True)
    guest_email = models.EmailField(blank=True, null=True)
    
    responses = models.JSONField(default=dict, help_text="JSON object mapping field IDs to values")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='approved')
    
    # Payment info
    payment_method = models.CharField(max_length=20, choices=[('transfer', 'Transfer'), ('ots', 'On The Spot'), ('dynaqris', 'DynaQRIS Otomatis')], default='transfer')
    payment_proof = models.ImageField(upload_to='events/payments/', blank=True, null=True)
    payment_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    admin_fee = models.DecimalField(max_digits=12, decimal_places=2, default=0, help_text="Biaya Layanan & Admin / Kode Unik")
    payment_status = models.CharField(max_length=20, choices=[('pending', 'Pending'), ('verified', 'Verified'), ('rejected', 'Rejected')], default='pending')
    ocr_data = models.JSONField(blank=True, null=True, help_text="Data hasil ekstraksi OCR AI")
    ocr_verified = models.BooleanField(default=False)
    
    # QR Code & Attendance
    unique_code = models.CharField(max_length=20, unique=True, blank=True, null=True, help_text="Kode unik untuk QR Code kehadiran")
    qr_image = models.ImageField(upload_to='events/qr_codes/', blank=True, null=True, help_text="QR Code yang di-generate server")
    is_attended = models.BooleanField(default=False, help_text="Tandai hadir saat event berlangsung")
    attended_at = models.DateTimeField(blank=True, null=True, help_text="Waktu scan kehadiran")
    
    bib_number = models.PositiveIntegerField(blank=True, null=True, help_text="Nomor urut pendaftaran (untuk No Peserta/BIB)")
    is_order_completed = models.BooleanField(default=False, help_text="Tandai jika pesanan/form sudah diselesaikan (misal: makanan sudah diberikan)")
    committee_notes = models.TextField(blank=True, null=True, help_text="Catatan internal dari panitia untuk pendaftar ini")
    
    # Voucher Tracking
    applied_voucher = models.ForeignKey('EventVoucher', on_delete=models.SET_NULL, null=True, blank=True, related_name='registrations', help_text="Voucher yang digunakan")
    discount_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0, help_text="Nominal diskon dari voucher")
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.event.title} - {self.guest_name or (self.user.username if self.user else 'Guest')}"

    def save(self, *args, **kwargs):
        # Auto-generate kode unik 8 karakter saat pertama dibuat
        if not self.unique_code:
            import uuid
            self.unique_code = uuid.uuid4().hex[:8].upper()
            # Pastikan tidak ada duplikat
            while EventRegistration.objects.filter(unique_code=self.unique_code).exclude(pk=self.pk).exists():
                self.unique_code = uuid.uuid4().hex[:8].upper()
                
        # Auto-generate QR code image
        if not self.qr_image and self.unique_code:
            try:
                from .utils import generate_special_qr_image
                special_qr_file = generate_special_qr_image(self)
                
                if special_qr_file:
                    self.qr_image.save(f"special_qr_{self.unique_code}.jpg", special_qr_file, save=False)
                else:
                    # Fallback to standard QR
                    import qrcode
                    from io import BytesIO
                    from django.core.files.base import ContentFile
                    
                    qr = qrcode.QRCode(version=1, box_size=10, border=4)
                    qr.add_data(self.unique_code)
                    qr.make(fit=True)
                    img = qr.make_image(fill_color="black", back_color="white")
                    
                    buffer = BytesIO()
                    img.save(buffer, format="PNG")
                    self.qr_image.save(f"qr_{self.unique_code}.png", ContentFile(buffer.getvalue()), save=False)
            except Exception as e:
                print(f"Error generating QR: {e}")
                
        # Assign BIB number if not set
        if not self.bib_number:
            # Count existing registrations for this event
            last_reg = EventRegistration.objects.filter(event=self.event).order_by('-bib_number').first()
            if last_reg and last_reg.bib_number:
                self.bib_number = last_reg.bib_number + 1
            else:
                self.bib_number = 1
                
        is_new = self.pk is None
        old_payment_status = None
        if not is_new:
            try:
                old_payment_status = EventRegistration.objects.get(pk=self.pk).payment_status
            except EventRegistration.DoesNotExist:
                pass

        super().save(*args, **kwargs)

        # Trigger charity donation creation when payment_status is verified
        if self.payment_status == 'verified' and (is_new or old_payment_status != 'verified'):
            self.create_charity_donation()

    def create_charity_donation(self):
        """
        Creates a donation record when event registration payment is verified,
        if charity collaboration is enabled for this event.
        """
        event = self.event
        if not event.collab_charity or not event.charity:
            return
            
        import decimal
        try:
            payment_amt = decimal.Decimal(str(self.payment_amount or 0))
        except:
            payment_amt = decimal.Decimal('0')

        if payment_amt <= 0:
            return
            
        donation_amount = decimal.Decimal('0')
        if not event.charity_split_mode:
            donation_amount = payment_amt
        else:
            if event.charity_split_type == 'percent':
                pct = event.charity_charity_value / decimal.Decimal('100.0')
                donation_amount = payment_amt * pct
            elif event.charity_split_type == 'nominal':
                donation_amount = min(event.charity_charity_value, payment_amt)
                
        if donation_amount <= 0:
            return
            
        from donations.models import Donation
        existing_donation = Donation.objects.filter(event_registration=self).first()
        from django.utils import timezone
        if existing_donation:
            existing_donation.amount = donation_amount
            existing_donation.payment_status = 'verified'
            if not existing_donation.transfer_date:
                existing_donation.transfer_date = self.created_at.date() if self.created_at else timezone.now().date()
            existing_donation.save()
        else:
            donor_name = self.guest_name
            if not donor_name and self.user:
                donor_name = self.user.profile.name_full if (hasattr(self.user, 'profile') and self.user.profile.name_full) else self.user.username
            if not donor_name:
                donor_name = "Anonim"
                
            donor_email = self.guest_email or (self.user.email if self.user else "")
            if not donor_email and isinstance(self.responses, dict):
                for val in self.responses.values():
                    if isinstance(val, str) and '@' in val:
                        donor_email = val
                        break
                        
            donor_phone = ""
            if self.user and self.user.phone:
                donor_phone = self.user.phone
            if not donor_phone and isinstance(self.responses, dict):
                for val in self.responses.values():
                    if isinstance(val, str) and val.isdigit() and len(val) >= 9:
                        donor_phone = val
                        break
            if not donor_phone:
                donor_phone = "-"
                
            # Truncate fields to model limits
            donor_name = donor_name[:100]
            donor_phone = donor_phone[:15]
            
            Donation.objects.create(
                campaign=event.charity,
                donor=self.user,
                amount=donation_amount,
                donor_name=donor_name,
                donor_phone=donor_phone,
                donor_email=donor_email,
                payment_method='lainnya',
                payment_status='verified',
                event_registration=self,
                message=f"Kolaborasi Event: {event.title}",
                transfer_date=self.created_at.date() if self.created_at else timezone.now().date()
            )

class EventRegistrationFile(models.Model):
    registration = models.ForeignKey(EventRegistration, on_delete=models.CASCADE, related_name='uploaded_files')
    field = models.ForeignKey(EventFormField, on_delete=models.CASCADE)
    file = models.FileField(upload_to='events/registrations/')

    def __str__(self):
        return f"File for {self.field.label} - {self.registration.id}"

class EventCertificate(models.Model):
    event = models.OneToOneField(Event, on_delete=models.CASCADE, related_name='certificate')
    template_image = models.ImageField(upload_to='events/certificates/templates/')
    
    # Position in percentage (0-100) for better responsiveness
    name_x = models.FloatField(default=50.0)
    name_y = models.FloatField(default=50.0)
    
    font_size = models.IntegerField(default=40)
    font_color = models.CharField(max_length=7, default='#000000') # HEX color
    font_family = models.CharField(max_length=100, default='Roboto-Bold.ttf')
    font_bold = models.BooleanField(default=True)
    font_italic = models.BooleanField(default=False)
    text_align = models.CharField(max_length=10, default='center') # left, center, right
    vertical_align = models.CharField(max_length=10, default='middle') # top, middle, bottom
    
    # Bounding box for name (as percentage of image size)
    name_width = models.FloatField(default=80.0)
    name_height = models.FloatField(default=10.0)
    text_align = models.CharField(max_length=20, default='center') # left, center, right

    show_unique_code = models.BooleanField(default=False)
    code_x = models.FloatField(default=10.0)
    code_y = models.FloatField(default=90.0)
    code_font_size = models.IntegerField(default=20)
    code_font_family = models.CharField(max_length=100, default='Roboto-Bold.ttf')
    code_font_color = models.CharField(max_length=20, default='#000000')
    
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Certificate for {self.event.title}"

class EventBib(models.Model):
    event = models.OneToOneField(Event, on_delete=models.CASCADE, related_name='bib_template')
    template_image = models.ImageField(upload_to='events/bibs/templates/', blank=True, null=True)
    
    # Position in percentage (0-100)
    number_x = models.FloatField(default=50.0)
    number_y = models.FloatField(default=50.0)
    number_font_size = models.IntegerField(default=150)
    number_color = models.CharField(max_length=7, default='#000000')
    number_font_family = models.CharField(max_length=100, default='Roboto-Bold.ttf')
    
    name_x = models.FloatField(default=50.0)
    name_y = models.FloatField(default=80.0)
    name_font_size = models.IntegerField(default=40)
    name_color = models.CharField(max_length=7, default='#000000')
    name_font_family = models.CharField(max_length=100, default='Roboto-Bold.ttf')
    
    # format: 1, 01, 001, 0001, 00001
    number_format = models.CharField(max_length=20, default='001')
    
    # Photo Position
    show_photo = models.BooleanField(default=False)
    photo_x = models.FloatField(default=50.0)
    photo_y = models.FloatField(default=30.0)
    photo_width = models.FloatField(default=20.0)
    photo_height = models.FloatField(default=25.0)
    
    is_active = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"BIB Template for {self.event.title}"

class EventSpecialQR(models.Model):
    CODE_TYPES = (
        ('qr', 'QR Code'),
        ('barcode', 'Barcode'),
    )
    event = models.OneToOneField(Event, on_delete=models.CASCADE, related_name='special_qr_template')
    template_image = models.ImageField(upload_to='events/special_qr/templates/', blank=True, null=True)
    show_code = models.BooleanField(default=True, help_text="Tampilkan QR Code atau Barcode pada tiket")
    code_type = models.CharField(max_length=10, choices=CODE_TYPES, default='qr')
    
    # Position in percentage (0-100)
    code_x = models.FloatField(default=50.0)
    code_y = models.FloatField(default=50.0)
    code_width = models.FloatField(default=20.0)
    code_height = models.FloatField(default=20.0)
    
    # Dynamic fields layout from form_fields
    # Format: [ { field_id: ID, x: X, y: Y, font_size: SIZE, color: COLOR, font_family: FONT }, ... ]
    field_layouts = models.JSONField(default=list, blank=True)
    
    is_active = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Special QR for {self.event.title}"

class EventVoucher(models.Model):
    DISCOUNT_TYPES = (
        ('percentage', 'Persentase (%)'),
        ('fixed', 'Nominal Tetap (Rp)'),
    )
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='vouchers')
    code = models.CharField(max_length=50)
    discount_type = models.CharField(max_length=20, choices=DISCOUNT_TYPES, default='fixed')
    discount_value = models.DecimalField(max_digits=12, decimal_places=2)
    quota = models.PositiveIntegerField(default=100, help_text="Jumlah maksimal voucher ini bisa digunakan")
    used_count = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    valid_from = models.DateTimeField(null=True, blank=True)
    valid_until = models.DateTimeField(null=True, blank=True)
    apply_to_extras = models.BooleanField(default=False, help_text="Jika diskon %, apakah juga berlaku untuk tambahan harga dari form (opsi berbayar)?")
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        unique_together = ('event', 'code')
        ordering = ['-created_at']
        
    def __str__(self):
        return f"{self.code} - {self.event.title}"

class EventTestimony(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='testimonies')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='event_testimonies')
    rating = models.PositiveSmallIntegerField(default=5)  # 1 to 5 stars
    comment = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('event', 'user')
        ordering = ['-created_at']

    def __str__(self):
        return f"Testimony by {self.user.username} for {self.event.title} ({self.rating} stars)"
