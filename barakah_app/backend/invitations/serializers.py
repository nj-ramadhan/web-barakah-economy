import json
from rest_framework import serializers
from .excel_export import summarize_rsvps
from .models import (
    InvitationAsset,
    InvitationTemplate,
    InvitationLandingSetting,
    InvitationReferrer,
    DigitalInvitation,
    InvitationRsvp,
    InvitationOrder,
)


def _parse_json_field(value, default):
    if value is None or value == '':
        return default
    if isinstance(value, (dict, list)):
        return value
    if isinstance(value, str):
        try:
            return json.loads(value)
        except json.JSONDecodeError:
            return default
    return default


class InvitationAssetSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = InvitationAsset
        fields = ['id', 'name', 'category', 'file', 'file_url', 'created_at']
        read_only_fields = ['id', 'file_url', 'created_at']

    def get_file_url(self, obj):
        if obj.file and hasattr(obj.file, 'url'):
            return obj.file.url
        return ''


class InvitationTemplateSerializer(serializers.ModelSerializer):
    thumbnail_display = serializers.SerializerMethodField()
    usage_count = serializers.SerializerMethodField()

    class Meta:
        model = InvitationTemplate
        fields = [
            'id', 'name', 'slug', 'category', 'description',
            'thumbnail', 'thumbnail_url', 'thumbnail_display',
            'design_config', 'is_active', 'is_system_preset',
            'usage_count', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'thumbnail_display', 'usage_count', 'created_at', 'updated_at']

    def get_thumbnail_display(self, obj):
        if obj.thumbnail and hasattr(obj.thumbnail, 'url'):
            return obj.thumbnail.url
        return obj.thumbnail_url or ''

    def get_usage_count(self, obj):
        return obj.invitations.count()

    def to_internal_value(self, data):
        mutable = data.copy() if hasattr(data, 'copy') else dict(data)
        if 'design_config' in mutable and isinstance(mutable['design_config'], str):
            mutable['design_config'] = _parse_json_field(mutable['design_config'], {})
        return super().to_internal_value(mutable)


class InvitationRsvpSerializer(serializers.ModelSerializer):
    class Meta:
        model = InvitationRsvp
        fields = [
            'id', 'invitation', 'guest_name', 'guest_relation', 'guest_phone',
            'attendance', 'guest_count', 'message', 'is_visible', 'created_at',
        ]
        read_only_fields = ['id', 'invitation', 'created_at']

    def validate_guest_name(self, value):
        cleaned = (value or '').strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError("Nama tamu minimal 2 karakter.")
        return cleaned

    def validate_guest_count(self, value):
        if value < 1 or value > 20:
            raise serializers.ValidationError("Jumlah tamu harus antara 1 hingga 20 orang.")
        return value


class InvitationLandingSettingSerializer(serializers.ModelSerializer):
    class Meta:
        model = InvitationLandingSetting
        fields = [
            'id', 'hero_badge', 'hero_title', 'hero_subtitle',
            'default_whatsapp', 'default_pic_name', 'wa_message_template',
            'pricing_packages', 'music_enabled', 'music_autoplay', 'music_url', 'music_title',
            'is_active', 'updated_at',
        ]
        read_only_fields = ['id', 'updated_at']

    def to_internal_value(self, data):
        mutable = data.copy() if hasattr(data, 'copy') else dict(data)
        if 'pricing_packages' in mutable and isinstance(mutable['pricing_packages'], str):
            mutable['pricing_packages'] = _parse_json_field(mutable['pricing_packages'], [])
        return super().to_internal_value(mutable)


class InvitationReferrerSerializer(serializers.ModelSerializer):
    user_username = serializers.SerializerMethodField()
    user_email = serializers.SerializerMethodField()
    handled_count = serializers.SerializerMethodField()

    class Meta:
        model = InvitationReferrer
        fields = [
            'id', 'user', 'user_username', 'user_email', 'ref_code',
            'display_name', 'whatsapp_number', 'role_title', 'is_active',
            'handled_count', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'user_username', 'user_email', 'handled_count', 'created_at', 'updated_at']

    def get_user_username(self, obj):
        return obj.user.username if obj.user else ''

    def get_user_email(self, obj):
        return obj.user.email if obj.user else ''

    def get_handled_count(self, obj):
        return obj.handled_invitations.count()


class DigitalInvitationSerializer(serializers.ModelSerializer):
    unique_code = serializers.CharField(required=False, allow_blank=True, max_length=24)
    slug = serializers.SlugField(required=False, allow_blank=True, max_length=180)
    template_name = serializers.SerializerMethodField()
    assigned_pic_name = serializers.SerializerMethodField()
    assigned_pic_ref_code = serializers.SerializerMethodField()
    effective_design = serializers.SerializerMethodField()
    public_path = serializers.ReadOnlyField()
    rsvp_count = serializers.SerializerMethodField()
    rsvp_hadir_count = serializers.SerializerMethodField()
    rsvp_summary = serializers.SerializerMethodField()

    class Meta:
        model = DigitalInvitation
        fields = [
            'id', 'template', 'template_name', 'assigned_pic', 'assigned_pic_name', 'assigned_pic_ref_code',
            'unique_code', 'slug',
            'title', 'client_name', 'client_phone', 'event_category',
            'status', 'views_count', 'client_data', 'custom_design',
            'effective_design', 'public_path', 'rsvp_count', 'rsvp_hadir_count', 'rsvp_summary',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'template_name', 'assigned_pic_name', 'assigned_pic_ref_code', 'effective_design', 'public_path', 'views_count', 'created_at', 'updated_at']

    def get_template_name(self, obj):
        return obj.template.name if obj.template else 'Tanpa Master Template'

    def get_assigned_pic_name(self, obj):
        return obj.assigned_pic.display_name if obj.assigned_pic else ''

    def get_assigned_pic_ref_code(self, obj):
        return obj.assigned_pic.ref_code if obj.assigned_pic else ''

    def get_effective_design(self, obj):
        if obj.custom_design:
            return obj.custom_design
        if obj.template and obj.template.design_config:
            return obj.template.design_config
        return {'theme': {}, 'music': {}, 'sections': []}

    def get_rsvp_count(self, obj):
        return obj.rsvps.count()

    def get_rsvp_hadir_count(self, obj):
        return obj.rsvps.filter(attendance='hadir').count()

    def get_rsvp_summary(self, obj):
        return summarize_rsvps(obj.rsvps.all())

    def validate_unique_code(self, value):
        code = (value or '').strip().upper().replace(' ', '-')
        if not code:
            return ''
        qs = DigitalInvitation.objects.filter(unique_code__iexact=code)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Kode unik ini sudah digunakan undangan lain.")
        return code

    def to_internal_value(self, data):
        mutable = data.copy() if hasattr(data, 'copy') else dict(data)
        if 'client_data' in mutable and isinstance(mutable['client_data'], str):
            mutable['client_data'] = _parse_json_field(mutable['client_data'], {})
        if 'custom_design' in mutable and isinstance(mutable['custom_design'], str):
            raw = mutable['custom_design'].strip()
            if raw in ('null', ''):
                mutable['custom_design'] = None
            else:
                mutable['custom_design'] = _parse_json_field(raw, None)
        return super().to_internal_value(mutable)


class PublicDigitalInvitationSerializer(serializers.ModelSerializer):
    effective_design = serializers.SerializerMethodField()
    template_name = serializers.SerializerMethodField()
    rsvps = serializers.SerializerMethodField()
    rsvp_summary = serializers.SerializerMethodField()
    public_path = serializers.ReadOnlyField()

    class Meta:
        model = DigitalInvitation
        fields = [
            'id', 'unique_code', 'slug', 'title', 'event_category',
            'status', 'views_count', 'client_data', 'effective_design',
            'template_name', 'rsvps', 'rsvp_summary', 'public_path', 'created_at',
        ]

    def get_template_name(self, obj):
        return obj.template.name if obj.template else ''

    def get_effective_design(self, obj):
        if obj.custom_design:
            return obj.custom_design
        if obj.template and obj.template.design_config:
            return obj.template.design_config
        return {'theme': {}, 'music': {}, 'sections': []}

    def get_rsvps(self, obj):
        visible = obj.rsvps.filter(is_visible=True)[:500]
        return InvitationRsvpSerializer(visible, many=True).data

    def get_rsvp_summary(self, obj):
        return summarize_rsvps(obj.rsvps.filter(is_visible=True))


class InvitationOrderSerializer(serializers.ModelSerializer):
    template_name = serializers.SerializerMethodField()
    template_category = serializers.SerializerMethodField()
    referrer_name = serializers.SerializerMethodField()
    referrer_ref_code = serializers.SerializerMethodField()
    assigned_pic_name = serializers.SerializerMethodField()
    assigned_pic_ref_code = serializers.SerializerMethodField()
    assigned_pic_whatsapp = serializers.SerializerMethodField()
    assigned_pic_user_id = serializers.SerializerMethodField()
    assigned_by_username = serializers.SerializerMethodField()
    claim_label = serializers.SerializerMethodField()
    payment_proof_url = serializers.SerializerMethodField()
    invitation_unique_code = serializers.SerializerMethodField()
    invitation_slug = serializers.SerializerMethodField()
    invitation_public_path = serializers.SerializerMethodField()

    class Meta:
        model = InvitationOrder
        fields = [
            'id', 'order_number', 'template', 'template_name', 'template_category', 'design_label',
            'package_name', 'base_amount', 'admin_fee', 'final_amount',
            'customer_name', 'customer_phone', 'customer_email', 'customer_notes',
            'referrer', 'referrer_name', 'referrer_ref_code', 'ref_code_used',
            'assigned_pic', 'assigned_pic_name', 'assigned_pic_ref_code', 'assigned_pic_whatsapp', 'assigned_pic_user_id',
            'claim_source', 'claim_label', 'assigned_by', 'assigned_by_username', 'assigned_at', 'claim_note',
            'payment_method', 'payment_status', 'payment_proof', 'payment_proof_url', 'paid_at',
            'fulfillment_status', 'invitation', 'invitation_unique_code', 'invitation_slug', 'invitation_public_path',
            'created_at', 'updated_at',
        ]
        read_only_fields = [
            'id', 'order_number', 'created_at', 'updated_at',
        ]

    def get_template_name(self, obj):
        return obj.template.name if obj.template else ''

    def get_template_category(self, obj):
        return obj.template.category if obj.template else ''

    def get_referrer_name(self, obj):
        return obj.referrer.display_name if obj.referrer else ''

    def get_referrer_ref_code(self, obj):
        return obj.referrer.ref_code if obj.referrer else (obj.ref_code_used or '')

    def get_assigned_pic_name(self, obj):
        return obj.assigned_pic.display_name if obj.assigned_pic else ''

    def get_assigned_pic_ref_code(self, obj):
        return obj.assigned_pic.ref_code if obj.assigned_pic else ''

    def get_assigned_pic_whatsapp(self, obj):
        return obj.assigned_pic.whatsapp_number if obj.assigned_pic else ''

    def get_assigned_pic_user_id(self, obj):
        return obj.assigned_pic.user_id if obj.assigned_pic else None

    def get_assigned_by_username(self, obj):
        return obj.assigned_by.username if obj.assigned_by else ''

    def get_claim_label(self, obj):
        if obj.assigned_pic:
            if obj.claim_source == 'admin_assigned':
                return f"Tugas Admin -> {obj.assigned_pic.display_name}"
            return f"Konsumen Referral: {obj.assigned_pic.display_name}"
        if obj.referrer:
            return f"Konsumen Referral: {obj.referrer.display_name}"
        return "Konsumen Langsung Web (Belum Diklaim)"

    def get_payment_proof_url(self, obj):
        if obj.payment_proof and hasattr(obj.payment_proof, 'url'):
            return obj.payment_proof.url
        return ''

    def get_invitation_unique_code(self, obj):
        return obj.invitation.unique_code if obj.invitation else ''

    def get_invitation_slug(self, obj):
        return obj.invitation.slug if obj.invitation else ''

    def get_invitation_public_path(self, obj):
        return obj.invitation.public_path if obj.invitation else ''
