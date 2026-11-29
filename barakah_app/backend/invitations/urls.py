from django.urls import path, include
from rest_framework.routers import SimpleRouter
from .views import (
    InvitationAssetViewSet,
    InvitationTemplateViewSet,
    InvitationReferrerViewSet,
    InvitationLandingSettingView,
    PublicInvitationLandingView,
    DigitalInvitationViewSet,
    PublicInvitationDetailView,
    PublicInvitationRsvpView,
)

router = SimpleRouter()
router.register(r'assets', InvitationAssetViewSet, basename='invitation-asset')
router.register(r'templates', InvitationTemplateViewSet, basename='invitation-template')
router.register(r'referrers', InvitationReferrerViewSet, basename='invitation-referrer')
router.register(r'items', DigitalInvitationViewSet, basename='invitation-item')

urlpatterns = [
    path('landing/', PublicInvitationLandingView.as_view(), name='public-invitation-landing'),
    path('landing-settings/', InvitationLandingSettingView.as_view(), name='invitation-landing-settings'),
    path('public/<str:unique_code>/<str:slug>/', PublicInvitationDetailView.as_view(), name='public-invitation-detail'),
    path('public/<str:unique_code>/<str:slug>/rsvp/', PublicInvitationRsvpView.as_view(), name='public-invitation-rsvp'),
    path('', include(router.urls)),
]
