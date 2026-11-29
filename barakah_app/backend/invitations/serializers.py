import json
from rest_framework import serializers
from .models import (
    InvitationAsset,
    InvitationTemplate,
    InvitationLandingSetting,
    InvitationReferrer,
    DigitalInvitation,
    InvitationRsvp,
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
        fields = ['id', 'invitation', 'guest_name', 'attendance', 'guest_count', 'message', 'is_visible', 'created_at']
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
    effective_design = serializers.SerializerMethodField()
    public_path = serializers.ReadOnlyField()
    rsvp_count = serializers.SerializerMethodField()
    rsvp_hadir_count = serializers.SerializerMethodField()

    class Meta:
        model = DigitalInvitation
        fields = [
            'id', 'template', 'template_name', 'assigned_pic', 'assigned_pic_name',
            'unique_code', 'slug',
            'title', 'client_name', 'client_phone', 'event_category',
            'status', 'views_count', 'client_data', 'custom_design',
            'effective_design', 'public_path', 'rsvp_count', 'rsvp_hadir_count',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'template_name', 'assigned_pic_name', 'effective_design', 'public_path', 'views_count', 'created_at', 'updated_at']

    def get_template_name(self, obj):
        return obj.template.name if obj.template else 'Tanpa Master Template'

    def get_assigned_pic_name(self, obj):
        return obj.assigned_pic.display_name if obj.assigned_pic else ''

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
    public_path = serializers.ReadOnlyField()

    class Meta:
        model = DigitalInvitation
        fields = [
            'id', 'unique_code', 'slug', 'title', 'event_category',
            'status', 'views_count', 'client_data', 'effective_design',
            'template_name', 'rsvps', 'public_path', 'created_at',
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
        visible = obj.rsvps.filter(is_visible=True)[:100]
        return InvitationRsvpSerializer(visible, many=True).data
