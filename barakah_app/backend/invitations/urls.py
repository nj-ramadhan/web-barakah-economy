from django.urls import path, include
from rest_framework.routers import SimpleRouter
from .views import (
    InvitationAssetViewSet,
    InvitationTemplateViewSet,
    InvitationReferrerViewSet,
    InvitationLandingSettingView,
    PublicInvitationLandingView,
    PublicInvitationOrderCreateView,
    PublicInvitationOrderProofView,
    InvitationOrderViewSet,
    DigitalInvitationViewSet,
    PublicInvitationDetailView,
    PublicInvitationRsvpView,
    PublicInvitationRsvpExportView,
)

router = SimpleRouter()
router.register(r'assets', InvitationAssetViewSet, basename='invitation-asset')
router.register(r'templates', InvitationTemplateViewSet, basename='invitation-template')
router.register(r'referrers', InvitationReferrerViewSet, basename='invitation-referrer')
router.register(r'orders', InvitationOrderViewSet, basename='invitation-order')
router.register(r'items', DigitalInvitationViewSet, basename='invitation-item')

urlpatterns = [
    path('landing/', PublicInvitationLandingView.as_view(), name='public-invitation-landing'),
    path('landing-settings/', InvitationLandingSettingView.as_view(), name='invitation-landing-settings'),
    path('public/orders/', PublicInvitationOrderCreateView.as_view(), name='public-invitation-order-create'),
    path('public/orders/<str:order_number>/upload-proof/', PublicInvitationOrderProofView.as_view(), name='public-invitation-order-proof'),
    path('public/<str:unique_code>/<str:slug>/', PublicInvitationDetailView.as_view(), name='public-invitation-detail'),
    path('public/<str:unique_code>/<str:slug>/rsvp/', PublicInvitationRsvpView.as_view(), name='public-invitation-rsvp'),
    path('public/<str:unique_code>/<str:slug>/rsvp/export/', PublicInvitationRsvpExportView.as_view(), name='public-invitation-rsvp-export'),
    path('', include(router.urls)),
]
