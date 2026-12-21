from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from rest_framework.test import APIClient
from accounts.models import User, Role
from .models import InvitationTemplate, DigitalInvitation, InvitationRsvp


class DigitalInvitationApiTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username='invadmin',
            email='invadmin@example.com',
            password='password123',
            role='admin',
            is_staff=True,
        )
        self.regular_user = User.objects.create_user(
            username='guestuser',
            email='guestuser@example.com',
            password='password123',
            role='user',
        )
        self.custom_role = Role.objects.create(
            name='Wedding Designer',
            code='wedding_designer',
            accessible_menus=['digital_invitations'],
            is_active=True,
        )
        self.designer = User.objects.create_user(
            username='designer1',
            email='designer1@example.com',
            password='password123',
            role='user',
        )
        self.designer.custom_roles.add(self.custom_role)

    def test_starter_templates_seeded_and_client_invitation_flow(self):
        # Regular user without permission is forbidden
        self.client.force_authenticate(user=self.regular_user)
        res_forbidden = self.client.get('/api/invitations/templates/')
        self.assertEqual(res_forbidden.status_code, 403)

        # Admin role can access templates
        self.client.force_authenticate(user=self.admin)
        res_admin_tpl = self.client.get('/api/invitations/templates/')
        self.assertEqual(res_admin_tpl.status_code, 200)

        # Wildcard '*' custom role on regular user can also access
        wildcard_role = Role.objects.create(
            name='Super Custom',
            code='super_custom',
            accessible_menus=['*'],
            is_active=True,
        )
        wildcard_user = User.objects.create_user(
            username='wildcard1',
            email='wildcard1@example.com',
            password='password123',
            role='user',
        )
        wildcard_user.custom_roles.add(wildcard_role)
        self.client.force_authenticate(user=wildcard_user)
        self.assertEqual(self.client.get('/api/invitations/templates/').status_code, 200)

        # Designer with custom role digital_invitations can access templates
        self.client.force_authenticate(user=self.designer)
        res_tpl = self.client.get('/api/invitations/templates/')
        self.assertEqual(res_tpl.status_code, 200)
        self.assertGreaterEqual(len(res_tpl.data), 4)
        template_id = res_tpl.data[0]['id']

        # Duplicate template
        res_dup_tpl = self.client.post(f'/api/invitations/templates/{template_id}/duplicate/')
        self.assertEqual(res_dup_tpl.status_code, 201)
        self.assertIn('Salinan', res_dup_tpl.data['name'])

        # Upload asset
        img_file = SimpleUploadedFile('ornament.png', b'\x89PNG\r\n\x1a\n', content_type='image/png')
        res_asset = self.client.post(
            '/api/invitations/assets/',
            {'name': 'Sudut Emas', 'category': 'ornament', 'file': img_file},
            format='multipart',
        )
        self.assertEqual(res_asset.status_code, 201)
        self.assertIn('/media/invitations/assets/', res_asset.data['file_url'])

        # Create client invitation with auto unique_code and slug
        res_inv = self.client.post(
            '/api/invitations/items/',
            {
                'template': template_id,
                'title': 'Pernikahan Andi & Sari',
                'slug': 'andi-sari',
                'client_name': 'Andi Pratama',
                'client_phone': '081234567890',
                'status': 'published',
                'client_data': {
                    'groom_nickname': 'Andi',
                    'groom_full_name': 'Andi Pratama',
                    'bride_nickname': 'Sari',
                    'bride_full_name': 'Sari Rahmawati',
                },
            },
            format='json',
        )
        self.assertEqual(res_inv.status_code, 201)
        inv_id = res_inv.data['id']
        unique_code = res_inv.data['unique_code']
        slug = res_inv.data['slug']
        self.assertTrue(len(unique_code) >= 6)
        self.assertEqual(slug, 'andi-sari')
        self.assertEqual(res_inv.data['public_path'], f'/undangan/{unique_code}/{slug}')

        # Second client with SAME slug gets distinct unique_code
        res_inv2 = self.client.post(
            '/api/invitations/items/',
            {
                'template': template_id,
                'title': 'Pernikahan Andi & Sari 2',
                'slug': 'andi-sari',
                'status': 'published',
            },
            format='json',
        )
        self.assertEqual(res_inv2.status_code, 201)
        self.assertNotEqual(res_inv2.data['unique_code'], unique_code)

        # Public retrieval without auth (including &guest suffix after slug)
        self.client.force_authenticate(user=None)
        res_pub = self.client.get(f'/api/invitations/public/{unique_code}/{slug}/')
        self.assertEqual(res_pub.status_code, 200)
        self.assertEqual(res_pub.data['title'], 'Pernikahan Andi & Sari')
        self.assertIn('sections', res_pub.data['effective_design'])

        res_pub_amp = self.client.get(f'/api/invitations/public/{unique_code}/{slug}&Budi-Santoso/')
        self.assertEqual(res_pub_amp.status_code, 200)
        self.assertEqual(res_pub_amp.data['title'], 'Pernikahan Andi & Sari')

        # SEO OG view check
        res_seo = self.client.get(f'/undangan/{unique_code}/{slug}/')
        self.assertEqual(res_seo.status_code, 200)
        self.assertIn(b'Pernikahan Andi &amp; Sari', res_seo.content)

        # Public RSVP submission
        res_rsvp = self.client.post(
            f'/api/invitations/public/{unique_code}/{slug}/rsvp/',
            {
                'guest_name': 'Budi Santoso',
                'attendance': 'hadir',
                'guest_count': 2,
                'message': 'Selamat menempuh hidup baru!',
            },
            format='json',
        )
        self.assertEqual(res_rsvp.status_code, 201)
        rsvp_id = res_rsvp.data['id']
        self.assertEqual(InvitationRsvp.objects.count(), 1)

        # Designer can hide RSVP
        self.client.force_authenticate(user=self.designer)
        res_hide = self.client.patch(
            f'/api/invitations/items/{inv_id}/rsvps/{rsvp_id}/',
            {'is_visible': False},
            format='json',
        )
        self.assertEqual(res_hide.status_code, 200)
        self.assertFalse(res_hide.data['is_visible'])

        # Hidden RSVP no longer shown publicly
        self.client.force_authenticate(user=None)
        res_pub2 = self.client.get(f'/api/invitations/public/{unique_code}/{slug}/')
        self.assertEqual(len(res_pub2.data['rsvps']), 0)

    def test_landing_page_and_referral_whatsapp_resolution(self):
        # Admin configures default WhatsApp number
        self.client.force_authenticate(user=self.admin)
        res_set = self.client.put(
            '/api/invitations/landing-settings/',
            {
                'default_whatsapp': '081111222333',
                'default_pic_name': 'CS Pusat',
                'music_enabled': True,
                'music_autoplay': True,
                'music_url': '/media/invitations/music/sample.mp3',
                'music_title': 'Instrumental Syahdu',
            },
            format='json',
        )
        self.assertEqual(res_set.status_code, 200)
        self.assertEqual(res_set.data['default_whatsapp'], '6281111222333')
        self.assertEqual(res_set.data['music_url'], '/media/invitations/music/sample.mp3')

        # Search eligible users for PIC selection
        res_search = self.client.get('/api/invitations/referrers/eligible_users/?q=designer1')
        self.assertEqual(res_search.status_code, 200)
        self.assertTrue(any(u['username'] == 'designer1' for u in res_search.data))

        # Non-admin role cannot register referrers; Full Admin registers a referrer PIC
        self.client.force_authenticate(user=self.designer)
        res_ref_forbidden = self.client.post(
            '/api/invitations/referrers/',
            {
                'user': self.designer.id,
                'ref_code': 'tim-galang',
                'display_name': 'Galang Studio',
                'whatsapp_number': '085566778899',
                'role_title': 'Lead Designer',
                'is_active': True,
            },
            format='json',
        )
        self.assertEqual(res_ref_forbidden.status_code, 403)

        self.client.force_authenticate(user=self.admin)
        res_ref = self.client.post(
            '/api/invitations/referrers/',
            {
                'user': self.designer.id,
                'ref_code': 'tim-galang',
                'display_name': 'Galang Studio',
                'whatsapp_number': '085566778899',
                'role_title': 'Lead Designer',
                'is_active': True,
            },
            format='json',
        )
        self.assertEqual(res_ref.status_code, 201)
        self.assertEqual(res_ref.data['whatsapp_number'], '6285566778899')

        # Public landing WITHOUT ref uses default WA
        self.client.force_authenticate(user=None)
        res_no_ref = self.client.get('/api/invitations/landing/')
        self.assertEqual(res_no_ref.status_code, 200)
        self.assertEqual(res_no_ref.data['active_contact']['source'], 'default')
        self.assertEqual(res_no_ref.data['active_contact']['whatsapp_number'], '6281111222333')
        self.assertGreaterEqual(len(res_no_ref.data['templates']), 4)

        # Public landing WITH ?ref=tim-galang uses referrer WA
        res_with_ref = self.client.get('/api/invitations/landing/?ref=tim-galang')
        self.assertEqual(res_with_ref.status_code, 200)
        self.assertEqual(res_with_ref.data['active_contact']['source'], 'referral')
        self.assertEqual(res_with_ref.data['active_contact']['whatsapp_number'], '6285566778899')
        self.assertEqual(res_with_ref.data['active_contact']['pic_name'], 'Galang Studio')

    def test_active_pic_automatically_gets_digital_invitation_menu_access(self):
        from .models import InvitationReferrer
        pic_user = User.objects.create_user(
            username='pic_only_user',
            email='piconly@example.com',
            password='password123',
            role='user',
        )
        self.assertNotIn('digital_invitations', pic_user.get_all_accessible_menus())
        self.client.force_authenticate(user=pic_user)
        self.assertEqual(self.client.get('/api/invitations/templates/').status_code, 403)

        # Link user as active PIC
        pic_ref = InvitationReferrer.objects.create(
            user=pic_user,
            ref_code='pic-auto',
            display_name='PIC Otomatis',
            whatsapp_number='628123400001',
            is_active=True,
        )
        self.assertTrue(pic_user.has_menu_access('digital_invitations'))
        self.assertIn('digital_invitations', pic_user.get_all_accessible_menus())
        self.assertEqual(self.client.get('/api/invitations/templates/').status_code, 200)

        # Profile endpoint also auto-creates Profile and returns digital_invitations in accessible_menus
        res_profile = self.client.get(f'/api/profiles/{pic_user.id}/')
        self.assertEqual(res_profile.status_code, 200)
        self.assertIn('digital_invitations', res_profile.data['accessible_menus'])

        # Deactivating PIC revokes access when user has no role granting it
        pic_ref.is_active = False
        pic_ref.save()
        self.assertFalse(pic_user.has_menu_access('digital_invitations'))
        self.assertEqual(self.client.get('/api/invitations/templates/').status_code, 403)

    def test_public_checkout_dynaqris_and_pic_claim_scoping(self):
        from .models import InvitationReferrer, InvitationLandingSetting, InvitationOrder
        from .presets import ensure_starter_templates

        ensure_starter_templates()
        InvitationLandingSetting.get_settings()
        tpl = InvitationTemplate.objects.first()

        user_a = User.objects.create_user(username='pic_a', email='pica@example.com', password='pw', role='user')
        user_b = User.objects.create_user(username='pic_b', email='picb@example.com', password='pw', role='user')
        pic_a = InvitationReferrer.objects.create(user=user_a, ref_code='pic-a', display_name='Tim A', whatsapp_number='0811111111', is_active=True)
        pic_b = InvitationReferrer.objects.create(user=user_b, ref_code='pic-b', display_name='Tim B', whatsapp_number='0822222222', is_active=True)

        # Validation check: missing email should fail
        self.client.force_authenticate(user=None)
        res_bad = self.client.post(
            '/api/invitations/public/orders/',
            {'customer_name': 'Fulan', 'customer_phone': '08123456789', 'customer_email': ''},
            format='json',
        )
        self.assertEqual(res_bad.status_code, 400)

        # Referral checkout -> auto claimed by PIC A
        res_ref_ord = self.client.post(
            '/api/invitations/public/orders/',
            {
                'customer_name': 'Klien Referral A',
                'customer_phone': '081200001111',
                'customer_email': 'klienA@example.com',
                'package_name': 'Paket Hemat',
                'template_id': tpl.id,
                'ref_code': 'pic-a',
            },
            format='json',
        )
        self.assertEqual(res_ref_ord.status_code, 201)
        ord_a_data = res_ref_ord.data['order']
        self.assertEqual(ord_a_data['claim_source'], 'referral')
        self.assertEqual(ord_a_data['assigned_pic'], pic_a.id)
        self.assertEqual(int(float(ord_a_data['base_amount'])), 99000)

        # Direct checkout without ?ref -> unclaimed initially
        res_direct_ord = self.client.post(
            '/api/invitations/public/orders/',
            {
                'customer_name': 'Klien Umum Web',
                'customer_phone': '081300002222',
                'customer_email': 'umum@example.com',
                'package_name': 'Paket Premium',
                'template_id': tpl.id,
            },
            format='json',
        )
        self.assertEqual(res_direct_ord.status_code, 201)
        ord_direct_data = res_direct_ord.data['order']
        self.assertEqual(ord_direct_data['claim_source'], 'direct')
        self.assertIsNone(ord_direct_data['assigned_pic'])
        self.assertEqual(int(float(ord_direct_data['base_amount'])), 149000)

        # Verify payment via DynaQRIS check-status endpoint
        res_verify = self.client.post(
            '/api/payments/dynaqris/check-status/',
            {'type': 'invitation', 'reference_id': ord_direct_data['order_number'], 'action': 'verify'},
            format='json',
        )
        self.assertEqual(res_verify.status_code, 200)
        res_check = self.client.get(f"/api/payments/dynaqris/check-status/?type=invitation&reference_id={ord_direct_data['order_number']}")
        self.assertTrue(res_check.data['verified'])

        # PIC A only sees ord_a, cannot see ord_direct, and cannot assign_pic
        self.client.force_authenticate(user=user_a)
        res_a_list = self.client.get('/api/invitations/orders/')
        self.assertEqual([o['order_number'] for o in res_a_list.data], [ord_a_data['order_number']])
        res_a_assign = self.client.post(f"/api/invitations/orders/{ord_direct_data['id']}/assign_pic/", {'pic_id': pic_a.id}, format='json')
        self.assertEqual(res_a_assign.status_code, 403)

        # Full Admin sees ALL orders and assigns direct order claim to PIC B
        self.client.force_authenticate(user=self.admin)
        res_admin_list = self.client.get('/api/invitations/orders/')
        self.assertEqual(len(res_admin_list.data), 2)
        res_assign = self.client.post(
            f"/api/invitations/orders/{ord_direct_data['id']}/assign_pic/",
            {'pic_id': pic_b.id, 'claim_note': 'Tolong dikerjakan hari ini'},
            format='json',
        )
        self.assertEqual(res_assign.status_code, 200)
        self.assertEqual(res_assign.data['assigned_pic'], pic_b.id)
        self.assertEqual(res_assign.data['claim_source'], 'admin_assigned')

        # PIC B now sees ord_direct and processes it into DigitalInvitation; PIC A cannot access it
        self.client.force_authenticate(user=user_b)
        res_b_list = self.client.get('/api/invitations/orders/')
        self.assertEqual([o['order_number'] for o in res_b_list.data], [ord_direct_data['order_number']])
        res_b_inv = self.client.post(
            '/api/invitations/items/',
            {
                'template': tpl.id,
                'title': 'Undangan Klien Umum Web',
                'client_name': 'Klien Umum Web',
                'client_phone': '6281300002222',
                'status': 'published',
                'source_order_id': ord_direct_data['id'],
            },
            format='json',
        )
        self.assertEqual(res_b_inv.status_code, 201)
        ord_direct_obj = InvitationOrder.objects.get(id=ord_direct_data['id'])
        self.assertEqual(ord_direct_obj.invitation_id, res_b_inv.data['id'])
        self.assertEqual(ord_direct_obj.fulfillment_status, 'completed')

        # PIC A cannot list or open PIC B's DigitalInvitation
        self.client.force_authenticate(user=user_a)
        res_a_invs = self.client.get('/api/invitations/items/')
        self.assertEqual(len(res_a_invs.data), 0)
        res_a_detail = self.client.get(f"/api/invitations/items/{res_b_inv.data['id']}/")
        self.assertEqual(res_a_detail.status_code, 404)

    def test_rsvp_wishes_and_excel_csv_export(self):
        import io
        import zipfile
        from .presets import ensure_starter_templates

        ensure_starter_templates()
        tpl = InvitationTemplate.objects.first()
        inv = DigitalInvitation.objects.create(
            template=tpl,
            title='Pernikahan Fulan & Fulanah',
            client_name='Fulan',
            client_phone='628123456789',
            status='published',
            created_by=self.admin,
        )

        # Public guests submit attendance + wishes + optional relation
        self.client.force_authenticate(user=None)
        res1 = self.client.post(
            f'/api/invitations/public/{inv.unique_code}/{inv.slug}/rsvp/',
            {
                'guest_name': 'Bapak Ahmad & Ibu',
                'guest_relation': 'Keluarga Besar',
                'attendance': 'hadir',
                'guest_count': 3,
                'message': 'Barakallahu lakuma, semoga sakinah mawaddah warahmah.',
            },
            format='json',
        )
        self.assertEqual(res1.status_code, 201)
        self.assertEqual(res1.data['guest_relation'], 'Keluarga Besar')

        res2 = self.client.post(
            f'/api/invitations/public/{inv.unique_code}/{inv.slug}/rsvp/',
            {
                'guest_name': 'Rina Sahabat',
                'guest_relation': 'Teman Kuliah',
                'attendance': 'tidak_hadir',
                'guest_count': 1,
                'message': 'Maaf belum bisa hadir, doa terbaik selalu!',
            },
            format='json',
        )
        self.assertEqual(res2.status_code, 201)

        # Public detail includes rsvp_summary
        res_pub = self.client.get(f'/api/invitations/public/{inv.unique_code}/{inv.slug}/')
        self.assertEqual(res_pub.status_code, 200)
        self.assertEqual(res_pub.data['rsvp_summary']['total'], 2)
        self.assertEqual(res_pub.data['rsvp_summary']['hadir_count'], 1)
        self.assertEqual(res_pub.data['rsvp_summary']['hadir_guests'], 3)
        self.assertEqual(res_pub.data['rsvp_summary']['tidak_hadir_count'], 1)

        # Client self-service Excel (.xlsx) export
        res_pub_xlsx = self.client.get(
            f'/api/invitations/public/{inv.unique_code}/{inv.slug}/rsvp/export/?export_format=xlsx'
        )
        self.assertEqual(res_pub_xlsx.status_code, 200)
        self.assertIn('spreadsheetml.sheet', res_pub_xlsx['Content-Type'])
        with zipfile.ZipFile(io.BytesIO(res_pub_xlsx.content), 'r') as zf:
            names = zf.namelist()
            self.assertIn('xl/worksheets/sheet1.xml', names)
            self.assertIn('xl/worksheets/sheet2.xml', names)
            sheet1_xml = zf.read('xl/worksheets/sheet1.xml').decode('utf-8')
            self.assertIn('Bapak Ahmad &amp; Ibu', sheet1_xml)
            self.assertIn('Keluarga Besar', sheet1_xml)
            self.assertIn('Barakallahu lakuma', sheet1_xml)

        # Admin Excel & CSV export with attendance filter
        self.client.force_authenticate(user=self.admin)
        res_adm_csv = self.client.get(f'/api/invitations/items/{inv.id}/export-rsvp/?export_format=csv&attendance=hadir')
        self.assertEqual(res_adm_csv.status_code, 200)
        csv_body = res_adm_csv.content.decode('utf-8-sig')
        self.assertIn('Bapak Ahmad & Ibu', csv_body)
        self.assertNotIn('Rina Sahabat', csv_body)
