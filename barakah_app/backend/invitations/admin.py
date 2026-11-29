from django.contrib import admin
from .models import (
    InvitationAsset,
    InvitationTemplate,
    InvitationLandingSetting,
    InvitationReferrer,
    DigitalInvitation,
    InvitationRsvp,
    InvitationOrder,
)


@admin.register(InvitationLandingSetting)
class InvitationLandingSettingAdmin(admin.ModelAdmin):
    list_display = ('default_pic_name', 'default_whatsapp', 'is_active', 'updated_at')


@admin.register(InvitationReferrer)
class InvitationReferrerAdmin(admin.ModelAdmin):
    list_display = ('display_name', 'ref_code', 'whatsapp_number', 'user', 'is_active')
    list_filter = ('is_active',)
    search_fields = ('display_name', 'ref_code', 'whatsapp_number', 'user__username')


@admin.register(InvitationAsset)
class InvitationAssetAdmin(admin.ModelAdmin):
    list_display = ('name', 'category', 'created_at')
    list_filter = ('category',)
    search_fields = ('name',)


@admin.register(InvitationTemplate)
class InvitationTemplateAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug', 'category', 'is_active', 'is_system_preset', 'updated_at')
    list_filter = ('category', 'is_active', 'is_system_preset')
    search_fields = ('name', 'slug')


@admin.register(DigitalInvitation)
class DigitalInvitationAdmin(admin.ModelAdmin):
    list_display = ('title', 'unique_code', 'slug', 'client_name', 'template', 'status', 'views_count', 'updated_at')
    list_filter = ('status', 'event_category', 'template')
    search_fields = ('title', 'unique_code', 'slug', 'client_name', 'client_phone')


@admin.register(InvitationRsvp)
class InvitationRsvpAdmin(admin.ModelAdmin):
    list_display = ('guest_name', 'invitation', 'attendance', 'guest_count', 'is_visible', 'created_at')
    list_filter = ('attendance', 'is_visible')
    search_fields = ('guest_name', 'message')


@admin.register(InvitationOrder)
class InvitationOrderAdmin(admin.ModelAdmin):
    list_display = ('order_number', 'customer_name', 'customer_phone', 'package_name', 'final_amount', 'payment_status', 'fulfillment_status', 'claim_source', 'assigned_pic', 'created_at')
    list_filter = ('payment_status', 'fulfillment_status', 'claim_source', 'payment_method')
    search_fields = ('order_number', 'customer_name', 'customer_phone', 'customer_email', 'ref_code_used')
