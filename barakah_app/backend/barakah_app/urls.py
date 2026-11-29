from django.contrib import admin
from django.urls import path, include, re_path
from django.views.static import serve
from ckeditor_uploader import views as ckeditor_views
from django.conf import settings
from django.conf.urls.static import static
from rest_framework.routers import SimpleRouter
from products.views import (
    ServiceItemViewSet, LandingPageViewSet, LandingPageSlotOrderViewSet,
    LandingPageAdminSettingView, LandingPageAdminListView
)
router = SimpleRouter()
router.register(r'services', ServiceItemViewSet, basename='service')
router.register(r'landing-pages/orders', LandingPageSlotOrderViewSet, basename='lp-order')
router.register(r'landing-pages', LandingPageViewSet, basename='landing-page')

from barakah_app.seo_views import (
    robots_txt, sitemap_xml, seo_product_detail, 
    seo_campaign_detail, seo_article_detail, 
    seo_course_detail, seo_event_detail, seo_digital_product_detail,
    seo_forum_detail, seo_activity_detail, seo_seller_profile, seo_shop_profile,
    seo_invitation_detail, seo_invitation_landing,
)
from streaming.views import seo_streaming_detail
from products.views import ProductShareView
from campaigns.views import CampaignShareView, CampaignOgImageView

urlpatterns = [
    path('admin/', admin.site.urls),
    path('robots.txt', robots_txt),
    path('sitemap.xml', sitemap_xml),
    
    # --- SEO Crawler Traps & Share Views (Served by Django with OG tags & instant redirect) ---
    path('streaming/', seo_streaming_detail),
    path('toko/<str:identifier>/', seo_shop_profile),
    path('toko/<str:identifier>', seo_shop_profile),
    path('store/<str:slug>/', ProductShareView.as_view()),
    path('store/<str:slug>', ProductShareView.as_view()),
    path('produk/<str:slug>/', ProductShareView.as_view()),
    path('produk/<str:slug>', ProductShareView.as_view()),
    path('sinergy/<str:slug>/', ProductShareView.as_view()),
    path('sinergy/<str:slug>', ProductShareView.as_view()),
    path('ecommerce/<str:slug>/', ProductShareView.as_view()),
    path('ecommerce/<str:slug>', ProductShareView.as_view()),
    path('kampanye/<str:slug>/og-image.jpg', CampaignOgImageView.as_view()),
    path('kampanye/<str:slug>/og-image', CampaignOgImageView.as_view()),
    path('kampanye/<str:slug>/', CampaignShareView.as_view()),
    path('kampanye/<str:slug>', CampaignShareView.as_view()),
    path('charity/<str:slug>/', CampaignShareView.as_view()),
    path('charity/<str:slug>', CampaignShareView.as_view()),
    path('charity/', CampaignShareView.as_view()),
    path('charity', CampaignShareView.as_view()),
    path('articles/<str:id_or_slug>/', seo_article_detail),
    path('articles/<str:id_or_slug>', seo_article_detail),
    path('academy/articles/<str:id_or_slug>/', seo_article_detail),
    path('academy/articles/<str:id_or_slug>', seo_article_detail),
    path('kelas/<str:slug>/', seo_course_detail),
    path('kelas/<str:slug>', seo_course_detail),
    path('event/<str:slug>/', seo_event_detail),
    path('event/<str:slug>', seo_event_detail),
    path('digital-products/<str:slug>/', seo_digital_product_detail),
    path('digital-products/<str:slug>', seo_digital_product_detail),
    path('digital-produk/<str:username>/<str:slug>/', seo_digital_product_detail),
    path('digital-produk/<str:username>/<str:slug>', seo_digital_product_detail),
    path('digital_produk/<str:username>/<str:slug>/', seo_digital_product_detail),
    path('digital_produk/<str:username>/<str:slug>', seo_digital_product_detail),
    path('forum/<str:slug>/', seo_forum_detail),
    path('forum/<str:slug>', seo_forum_detail),
    path('kegiatan/<str:id_or_slug>/', seo_activity_detail),
    path('kegiatan/<str:id_or_slug>', seo_activity_detail),
    path('undangan/', seo_invitation_landing),
    path('undangan', seo_invitation_landing),
    path('undangan-digital/', seo_invitation_landing),
    path('undangan-digital', seo_invitation_landing),
    path('undangan/<str:unique_code>/<str:slug>/', seo_invitation_detail),
    path('undangan/<str:unique_code>/<str:slug>', seo_invitation_detail),
    path('undangan/<str:unique_code>/<str:slug>/<str:guest_slug>/', seo_invitation_detail),
    path('undangan/<str:unique_code>/<str:slug>/<str:guest_slug>', seo_invitation_detail),

    path('api/auth/', include('accounts.urls')),
    path('api/profiles/', include('profiles.urls')),
    path('api/streaming/', include('streaming.urls')),
    path('api/', include(router.urls)),
    path('api/landing-pages/admin-settings/', LandingPageAdminSettingView.as_view()),
    path('api/landing-pages/admin-all/', LandingPageAdminListView.as_view()),
    path('api/', include('article.urls')),
    path('api/site-content/', include('site_content.urls')),
    path('api/chat/', include('chat.urls')),

    path('api/campaigns/', include('campaigns.urls')),
    path('api/donations/', include('donations.urls')),
    path('api/payments/', include('payments.urls')),

    path('api/products/', include('products.urls')),
    path('api/wishlists/', include('wishlists.urls')),
    path('api/carts/', include('carts.urls')),
    path('api/orders/', include('orders.urls')),
    path('api/coupons/', include('coupons.urls')),
    path('api/shippings/', include('shippings.urls')),
    path('api/reviews/', include('reviews.urls')),

    path('api/courses/', include('courses.urls')),

    path('api/digital-products/', include('digital_products.urls')),
    path('api/forum/', include('forum.urls')),
    path('api/events/', include('events.urls')),
    path('api/meetings/', include('meetings.urls')),
    path('api/zis/', include('zis.urls')),
    path('api/tracking/', include('tracking.urls')),
    path('api/transactions/', include('transactions.urls')),
    path('api/invitations/', include('invitations.urls')),
    path('ckeditor/', include('ckeditor_uploader.urls')),
    path('ckeditor/upload/', ckeditor_views.upload, name='ckeditor_upload'),

    re_path(r'^media/(?P<path>.*)$', serve, {'document_root': settings.MEDIA_ROOT}),

    path('<str:username>/', seo_seller_profile),
    path('<str:username>', seo_seller_profile),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

if settings.DEBUG:
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)