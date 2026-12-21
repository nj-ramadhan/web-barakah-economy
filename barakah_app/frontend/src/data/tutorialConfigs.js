/**
 * Centralized Game-Style Tutorial & Admin Video Tutorial Configurations.
 * Strictly enforces role boundaries so non-admin users never see admin tutorials.
 */

export const getCurrentUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
};

export const isAdminUser = (user) => {
  if (!user) return false;
  const accessibleMenus = Array.isArray(user.accessible_menus) ? user.accessible_menus : [];
  return (
    user.username === 'admin' ||
    user.role === 'admin' ||
    user.is_staff === true ||
    user.is_superuser === true ||
    accessibleMenus.includes('*')
  );
};

export const hasMenuAccess = (user, menuKey) => {
  if (!user) return false;
  if (isAdminUser(user)) return true;
  const accessibleMenus = Array.isArray(user.accessible_menus) ? user.accessible_menus : [];
  return accessibleMenus.includes(menuKey);
};

// 1. Onboarding Tour (after registration -> direct user to complete profile)
export const ONBOARDING_STEPS = [
  {
    id: 'welcome-onboarding',
    target: null,
    title: 'Selamat Datang di Barakah Economy!',
    description:
      'Akun Anda berhasil dibuat. Yuk ikuti panduan singkat ini untuk melengkapi profil agar Anda bisa mengakses seluruh fitur komunitas, belanja, event, dan dashboard.',
    icon: 'waving_hand',
  },
  {
    id: 'goto-profile',
    target: '[data-tour="nav-profile"]',
    title: 'Lengkapi Profil Anda',
    description:
      'Ketuk tombol Profil di sini untuk masuk ke halaman profil dan melengkapi biodata Anda. Anda juga bisa melewati langkah ini dan mengisinya nanti.',
    icon: 'person_pin',
    ctaLabel: 'Lengkapi Profil Sekarang',
    ctaRoute: '/profile/edit?first_time=1',
  },
];

// 2. Profile Edit Tour
export const PROFILE_EDIT_STEPS = [
  {
    id: 'profile-edit-intro',
    target: null,
    title: 'Panduan Melengkapi Profil',
    description:
      'Lengkapi data diri Anda secara bertahap melalui tab di halaman ini. Data yang lengkap membuka akses penuh ke Dashboard, Event, dan transaksi.',
    icon: 'badge',
  },
  {
    id: 'profile-edit-tabs',
    target: '[data-tour="profile-tabs"]',
    title: 'Navigasi Tab Biodata',
    description:
      'Isi data pada masing-masing tab: Umum (nama, no HP, foto), Alamat (provinsi s/d kelurahan), Pendidikan, dan Pekerjaan. Tanda merah menunjukkan kolom yang masih perlu diisi.',
    icon: 'tab',
  },
  {
    id: 'profile-edit-save',
    target: '[data-tour="profile-save-btn"]',
    title: 'Simpan Perubahan',
    description:
      'Jika sudah selesai mengisi, klik tombol Simpan Perubahan untuk menyimpan biodata Anda.',
    icon: 'save',
  },
  {
    id: 'profile-edit-skip',
    target: '[data-tour="profile-skip-btn"]',
    title: 'Lewati Jika Ingin Nanti',
    description:
      'Belum sempat mengisi semuanya sekarang? Klik tombol Nanti Lagi (atau klik Lewati pada panduan ini) untuk melanjutkan ke beranda.',
    icon: 'schedule',
    optional: true,
  },
];

// 3. Dashboard Tour Steps (filtered dynamically by DOM visibility & role)
export const getDashboardTourSteps = (user) => {
  const admin = isAdminUser(user);

  const steps = [
    {
      id: 'dash-intro',
      target: '[data-tour="dashboard-header"]',
      title: 'Selamat Datang di Dashboard!',
      description:
        'Ini adalah pusat kendali akun Anda di Barakah Economy. Anda bisa memantau saldo, statistik, dan mengakses semua menu yang tersedia sesuai hak akses Anda.',
      icon: 'dashboard',
    },
    {
      id: 'dash-balance',
      target: '[data-tour="dashboard-balance"]',
      title: 'Saldo BAE & Penarikan',
      description:
        'Pantau saldo tersedia, saldo tertahan, dan ajukan penarikan dana ke rekening bank atau lihat riwayat penarikan Anda di sini.',
      icon: 'account_balance_wallet',
      optional: true,
    },
    {
      id: 'dash-stats',
      target: '[data-tour="dashboard-stats"]',
      title: 'Ringkasan Produk & Kursus',
      description:
        'Lihat jumlah Produk Digital, E-Course, dan Produk Fisik yang Anda kelola secara cepat. Klik kartunya untuk langsung masuk ke menu pengelolaan.',
      icon: 'analytics',
      optional: true,
    },
    {
      id: 'dash-user-menus',
      target: '[data-tour="dashboard-user-menus"]',
      title: 'Menu Manajemen Bisnis & Personal',
      description:
        'Berikut adalah daftar menu yang bisa Anda gunakan. Setiap menu memiliki panduan cara pakai masing-masing saat Anda membukanya pertama kali.',
      icon: 'apps',
      optional: true,
    },
    {
      id: 'dash-menu-landing',
      target: '[data-tour="menu-landing_pages"]',
      title: 'Landing Page Builder',
      description:
        'Buat halaman promosi atau profil produk/toko yang menarik secara drag-and-drop tanpa coding.',
      icon: 'web',
      optional: true,
    },
    {
      id: 'dash-menu-digital',
      target: '[data-tour="menu-digital_products"]',
      title: 'Produk Digital Saya',
      description:
        'Unggah dan jual produk digital (e-book, template, file) lengkap dengan sistem pembayaran otomatis.',
      icon: 'inventory_2',
      optional: true,
    },
    {
      id: 'dash-menu-ecourses',
      target: '[data-tour="menu-my_ecourses"]',
      title: 'E-Course Saya',
      description:
        'Buat kelas online, upload materi video/modul, dan pantau progres belajar peserta Anda.',
      icon: 'video_library',
      optional: true,
    },
    {
      id: 'dash-menu-shop-settings',
      target: '[data-tour="menu-shop_settings"]',
      title: 'Pengaturan Toko',
      description:
        'Atur nama toko, banner, deskripsi, kurir pengiriman, serta tautan sosial media toko Anda.',
      icon: 'storefront',
      optional: true,
    },
    {
      id: 'dash-menu-services',
      target: '[data-tour="menu-services"]',
      title: 'Produk Jasa Saya',
      description:
        'Tawarkan layanan keahlian Anda kepada pengguna Barakah Economy.',
      icon: 'handyman',
      optional: true,
    },
    {
      id: 'dash-menu-events',
      target: '[data-tour="menu-my_events"]',
      title: 'Event Barakah',
      description:
        'Ajukan event baru, kelola pendaftaran peserta, tiket/QR absensi, dan dokumentasi event Anda.',
      icon: 'celebration',
      optional: true,
    },
    {
      id: 'dash-menu-zis',
      target: '[data-tour="menu-zis"]',
      title: 'ZIS Rutin',
      description:
        'Catat dan laporkan setoran zakat, infaq, serta sedekah rutin bulanan Anda.',
      icon: 'payments',
      optional: true,
    },
    {
      id: 'dash-replay-btn',
      target: '[data-tour="dashboard-replay-tutorial"]',
      title: 'Tombol Ulangi Tutorial',
      description:
        'Kapan saja Anda butuh melihat panduan ini lagi, cukup klik tombol kecil ini.',
      icon: 'help_outline',
      optional: true,
    },
  ];

  // Strictly add Admin steps ONLY if user is Admin
  if (admin) {
    steps.push(
      {
        id: 'dash-admin-section',
        target: '[data-tour="dashboard-admin-section"]',
        title: 'Panel Manajemen Admin',
        description:
          'Khusus Admin: Area ini berisi seluruh menu pengelolaan Keuangan, Bisnis, Konten, Event, User, Charity, dan Sistem.',
        icon: 'admin_panel_settings',
        adminOnly: true,
        optional: true,
      },
      {
        id: 'dash-admin-video-hub',
        target: '[data-tour="admin-video-hub-btn"]',
        title: 'Pusat Video Tutorial Admin',
        description:
          'Klik tombol ini untuk membuka katalog lengkap Video Tutorial per fitur dan per menu khusus Admin.',
        icon: 'ondemand_video',
        adminOnly: true,
        optional: true,
      }
    );
  }

  return steps;
};

// 4. Per-Menu Route Tutorials
export const ROUTE_TUTORIALS = {
  '/profile': {
    id: 'profile',
    title: 'Panduan Halaman Profil',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Halaman Profil Anda',
        description:
          'Di halaman ini Anda dapat melihat ringkasan biodata, status keanggotaan, riwayat transaksi, dan tombol untuk mengedit profil atau menuju Dashboard.',
        icon: 'account_circle',
      },
    ],
  },
  '/profile/edit': {
    id: 'profile_edit',
    title: 'Panduan Edit Profil',
    adminOnly: false,
    steps: PROFILE_EDIT_STEPS,
  },
  '/dashboard/landing-pages': {
    id: 'landing_pages',
    title: 'Panduan Landing Page Builder',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Landing Page Builder',
        description:
          'Di menu ini Anda bisa membuat halaman landing page kustom untuk promosi produk, jasa, atau event Anda.',
        icon: 'web',
      },
      {
        target: 'button, a[href*="builder"]',
        title: 'Buat Landing Page Baru',
        description:
          'Klik tombol tambah/buat baru untuk membuka editor visual drag-and-drop dan mengatur blok konten sesuai kebutuhan.',
        icon: 'add_circle',
        optional: true,
      },
    ],
  },
  '/dashboard/digital-products': {
    id: 'digital_products',
    title: 'Panduan Produk Digital',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Kelola Produk Digital',
        description:
          'Tambahkan produk digital seperti e-book, template, atau aset digital. Pembeli akan otomatis mendapat akses setelah pembayaran terverifikasi.',
        icon: 'inventory_2',
      },
    ],
  },
  '/dashboard/ecourses': {
    id: 'ecourses',
    title: 'Panduan E-Course Saya',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Manajemen E-Course',
        description:
          'Buat kelas online, tambahkan bab & materi video, atur harga, dan pantau perkembangan peserta kelas Anda.',
        icon: 'video_library',
      },
    ],
  },
  '/dashboard/shop-settings': {
    id: 'shop_settings',
    title: 'Panduan Pengaturan Toko',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Pengaturan Toko',
        description:
          'Lengkapi profil toko Anda: nama toko, logo/banner, lokasi pengiriman, pilihan kurir, dan tautan kontak agar pembeli makin percaya.',
        icon: 'storefront',
      },
    ],
  },
  '/dashboard/my-campaigns': {
    id: 'my_campaigns',
    title: 'Panduan Ajukan Charity',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Pengajuan Program Charity',
        description:
          'Ajukan program penggalangan dana sosial/charity beserta target dana, deskripsi, dan dokumen pendukung untuk ditinjau admin.',
        icon: 'campaign',
      },
    ],
  },
  '/dashboard/services': {
    id: 'my_services',
    title: 'Panduan Produk Jasa Saya',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Kelola Layanan Jasa',
        description:
          'Tambahkan jasa keahlian Anda (konsultasi, desain, pengembangan, dll), tentukan tarif, dan kelola pesanan yang masuk.',
        icon: 'handyman',
      },
    ],
  },
  '/dashboard/articles': {
    id: 'my_articles',
    title: 'Panduan Tulis Artikel',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Editor Artikel',
        description:
          'Tulis artikel edukatif atau berita komunitas menggunakan editor teks lengkap, tambahkan gambar sampul, lalu publikasikan.',
        icon: 'edit_note',
      },
    ],
  },
  '/dashboard/my-events': {
    id: 'my_events',
    title: 'Panduan Event Barakah',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Kelola Event Anda',
        description:
          'Ajukan event baru, edit detail & poster thumbnail, pantau daftar peserta, scan QR kehadiran, hingga unggah foto dokumentasi.',
        icon: 'celebration',
      },
    ],
  },
  '/dashboard/business-data': {
    id: 'business_data',
    title: 'Panduan Pendataan Partner Bisnis',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Pendataan Usaha Anggota',
        description:
          'Daftarkan profil usaha Anda agar terdata dalam jaringan partner bisnis resmi Barakah Economy.',
        icon: 'handshake',
      },
    ],
  },
  '/dashboard/zis': {
    id: 'zis',
    title: 'Panduan ZIS Rutin',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Setoran ZIS Rutin',
        description:
          'Pilih jenis Zakat/Infaq/Sedekah, masukkan nominal, transfer ke rekening resmi yang tertera, dan unggah bukti setoran untuk diverifikasi.',
        icon: 'payments',
      },
    ],
  },
  '/dashboard/sinergy/seller': {
    id: 'sinergy_seller',
    title: 'Panduan Produk Toko (Sinergy)',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Manajemen Produk Fisik',
        description:
          'Tambah produk fisik, atur stok, berat pengiriman, harga, dan proses pesanan pembeli yang masuk.',
        icon: 'inventory',
      },
    ],
  },
};

// 5. Complete Admin Video Tutorial Catalog (per category & per feature/menu)
export const ADMIN_VIDEO_TUTORIALS = [
  // Keuangan & Bisnis
  {
    id: 'payment_settings',
    category: 'Admin Keuangan & Bisnis',
    title: 'Pengaturan Metode Pembayaran',
    route: '/dashboard/admin/payment-settings',
    icon: 'qr_code_2',
    duration: '03:20',
    videoUrl: '',
    summary: 'Mengatur metode pembayaran transfer bank, QRIS dinamis, serta uji coba webhook notifikasi Android Listener.',
    steps: [
      'Buka menu Pengaturan Metode Pembayaran dari Dashboard Admin.',
      'Aktifkan metode pembayaran yang diinginkan (Transfer Manual / DynaQRIS).',
      'Masukkan detail rekening atau upload gambar QRIS statis/template.',
      'Gunakan fitur Simulasi Webhook Notifikasi untuk memastikan auto-verifikasi berjalan lancar.',
    ],
  },
  {
    id: 'withdrawals',
    category: 'Admin Keuangan & Bisnis',
    title: 'Manajemen Penarikan Dana',
    route: '/dashboard/admin/withdrawals',
    icon: 'payments',
    duration: '02:45',
    videoUrl: '',
    summary: 'Memproses, menyetujui, atau menolak pengajuan pencairan saldo BAE dari seller/user.',
    steps: [
      'Periksa daftar pengajuan penarikan berstatus Pending.',
      'Cocokkan nominal, biaya admin, dan nomor rekening tujuan.',
      'Lakukan transfer dana sesuai nominal bersih, lalu klik Setujui & unggah bukti transfer.',
    ],
  },
  {
    id: 'incoming_funds',
    category: 'Admin Keuangan & Bisnis',
    title: 'Manajemen Uang Masuk',
    route: '/dashboard/admin/incoming-funds',
    icon: 'account_balance',
    duration: '04:10',
    videoUrl: '',
    summary: 'Rekapitulasi dan tracking seluruh arus uang masuk dari Event, Charity, Kelas, Produk Digital, dan Toko.',
    steps: [
      'Filter transaksi berdasarkan sumber pemasukan atau rentang tanggal.',
      'Periksa status pembayaran dan bukti transfer yang diunggah user.',
      'Export atau verifikasi pemasukan untuk keperluan laporan keuangan.',
    ],
  },
  {
    id: 'transactions',
    category: 'Admin Keuangan & Bisnis',
    title: 'Riwayat Transaksi',
    route: '/dashboard/admin/transactions',
    icon: 'receipt_long',
    duration: '02:30',
    videoUrl: '',
    summary: 'Memantau seluruh riwayat transaksi Produk Digital dan E-Course secara real-time.',
    steps: [
      'Cari transaksi berdasarkan nama pembeli, kode order, atau status.',
      'Lihat detail pembayaran dan lakukan konfirmasi manual jika diperlukan.',
    ],
  },
  {
    id: 'zis_config',
    category: 'Admin Keuangan & Bisnis',
    title: 'Pengaturan ZIS',
    route: '/dashboard/admin/zis-config',
    icon: 'settings_applications',
    duration: '02:15',
    videoUrl: '',
    summary: 'Mengatur kategori pos ZIS (Zakat, Infaq, Sedekah) dan daftar rekening penerimaan.',
    steps: [
      'Tambahkan atau edit kategori pos ZIS yang tersedia.',
      'Atur rekening bank tujuan dan keterangan untuk masing-masing pos.',
    ],
  },
  {
    id: 'zis_verify',
    category: 'Admin Keuangan & Bisnis',
    title: 'Verifikasi ZIS',
    route: '/dashboard/admin/zis-verify',
    icon: 'fact_check',
    duration: '02:20',
    videoUrl: '',
    summary: 'Memvalidasi laporan setoran ZIS rutin yang dikirim oleh anggota.',
    steps: [
      'Buka daftar setoran ZIS yang menunggu verifikasi.',
      'Cek mutasi/bukti transfer lalu klik Setujui atau Tolak dengan alasan.',
    ],
  },

  // Admin Bisnis
  {
    id: 'admin_sinergy',
    category: 'Admin Bisnis',
    title: 'Manajemen Produk (Sinergy)',
    route: '/dashboard/admin/sinergy',
    icon: 'storefront',
    duration: '03:50',
    videoUrl: '',
    summary: 'Persetujuan produk fisik seller, edit harga/stok cepat, dan monitoring pesanan e-commerce.',
    steps: [
      'Tinjau pengajuan produk baru dari seller pada tab Pending.',
      'Setujui produk agar tampil di katalog utama Sinergy.',
      'Gunakan fitur edit cepat untuk memperbarui stok atau status penjualan.',
    ],
  },
  {
    id: 'testimonials',
    category: 'Admin Bisnis',
    title: 'Manajemen Testimoni',
    route: '/dashboard/admin/testimonials',
    icon: 'rate_review',
    duration: '01:50',
    videoUrl: '',
    summary: 'Moderasi ulasan pengguna agar tampil di halaman depan website.',
    steps: [
      'Tinjau testimoni baru dari anggota.',
      'Aktifkan status Disetujui (Approved) untuk menampilkannya di beranda.',
    ],
  },
  {
    id: 'all_products',
    category: 'Admin Bisnis',
    title: 'Semua Produk Digital',
    route: '/dashboard/admin/all-products',
    icon: 'inventory',
    duration: '02:40',
    videoUrl: '',
    summary: 'Memantau dan mengelola seluruh produk digital milik semua kreator/user.',
    steps: [
      'Lihat daftar semua produk digital yang terdaftar.',
      'Lakukan kurasi, nonaktifkan jika melanggar aturan, atau bantu edit detail.',
    ],
  },
  {
    id: 'all_courses',
    category: 'Admin Bisnis',
    title: 'Semua E-Course',
    route: '/dashboard/admin/all-courses',
    icon: 'video_library',
    duration: '02:55',
    videoUrl: '',
    summary: 'Memantau dan mengelola seluruh E-Course yang dibuat oleh pengajar.',
    steps: [
      'Periksa daftar E-Course aktif beserta jumlah materi dan peserta.',
      'Kelola status publikasi atau bantu pembaruan materi kelas.',
    ],
  },
  {
    id: 'admin_business_partners',
    category: 'Admin Bisnis',
    title: 'Manajemen Partner Bisnis',
    route: '/dashboard/admin/business-partners',
    icon: 'handshake',
    duration: '02:35',
    videoUrl: '',
    summary: 'Kurasi dan pengelolaan database usaha anggota Barakah Economy.',
    steps: [
      'Lihat data usaha yang didaftarkan anggota.',
      'Verifikasi atau perbarui informasi kontak dan kategori bisnis.',
    ],
  },
  {
    id: 'landing_page_settings',
    category: 'Admin Bisnis',
    title: 'Pengaturan Slot Landing Page',
    route: '/dashboard/admin/landing-page-settings',
    icon: 'tune',
    duration: '02:25',
    videoUrl: '',
    summary: 'Mengatur harga tambahan slot landing page dan memantau penggunaan slot seller.',
    steps: [
      'Atur harga per slot tambahan dan kuota gratis default.',
      'Pantau transaksi pembelian slot landing page dari seller.',
    ],
  },
  {
    id: 'digital_invitations',
    category: 'Admin Bisnis',
    title: 'Undangan Digital & Template Studio',
    route: '/dashboard/admin/invitations',
    icon: 'mark_email_read',
    duration: '04:45',
    videoUrl: '',
    summary: 'Membuat template undangan drag-and-drop dan mengelola link undangan unik untuk klien.',
    steps: [
      'Buka Template Studio untuk merancang layout undangan visual.',
      'Buat order undangan klien dan salin link unik beserta daftar tamu.',
    ],
  },

  // Admin Konten & Pengumuman
  {
    id: 'broadcast_wa',
    category: 'Admin Konten & Pengumuman',
    title: 'Broadcast WhatsApp',
    route: '/dashboard/admin/broadcast-wa',
    icon: 'send_to_mobile',
    duration: '03:15',
    videoUrl: '',
    summary: 'Mengirim pesan WhatsApp massal dengan jeda acak 1-4 detik anti-ban.',
    steps: [
      'Pilih target penerima (semua user, label tertentu, atau input manual).',
      'Tulis isi pesan dengan variabel personalisasi (misal nama user).',
      'Jalankan antrean pengiriman dan pantau progres di widget Blast Queue.',
    ],
  },
  {
    id: 'broadcast_email',
    category: 'Admin Konten & Pengumuman',
    title: 'Broadcast Email & Newsletter',
    route: '/dashboard/admin/broadcast-email',
    icon: 'mark_email_unread',
    duration: '03:30',
    videoUrl: '',
    summary: 'Mengirim email massal dengan template newsletter, lampiran file/gambar, dan live preview.',
    steps: [
      'Pilih audiens target atau masukkan daftar email.',
      'Susun subjek dan konten email beserta gambar/attachment.',
      'Cek tampilan di Live Preview lalu kirim broadcast.',
    ],
  },
  {
    id: 'whatsapp_settings',
    category: 'Admin Konten & Pengumuman',
    title: 'Pengaturan Gateway WhatsApp',
    route: '/dashboard/admin/whatsapp-settings',
    icon: 'phonelink_setup',
    duration: '02:10',
    videoUrl: '',
    summary: 'Memilih nomor WhatsApp pengirim utama untuk notifikasi otomatis sistem.',
    steps: [
      'Hubungkan device/session WhatsApp Gateway (scan QR jika belum terhubung).',
      'Pilih nomor aktif sebagai pengirim default notifikasi transaksi & event.',
    ],
  },
  {
    id: 'whats_new',
    category: 'Admin Konten & Pengumuman',
    title: "What's New & Changelog",
    route: '/dashboard/admin/whats-new',
    icon: 'auto_awesome',
    duration: '02:00',
    videoUrl: '',
    summary: 'Mengelola catatan rilis fitur baru dan update sistem untuk pengguna.',
    steps: [
      'Tambahkan item changelog baru lengkap dengan versi dan deskripsi fitur.',
      'Publikasikan agar muncul di halaman What\'s New pengguna.',
    ],
  },
  {
    id: 'announcements',
    category: 'Admin Konten & Pengumuman',
    title: 'Manajemen Pengumuman (Pop-up)',
    route: '/dashboard/admin/announcements',
    icon: 'campaign',
    duration: '02:15',
    videoUrl: '',
    summary: 'Mengatur pop-up pengumuman atau promosi yang tampil saat user membuka aplikasi.',
    steps: [
      'Klik Tambah Pengumuman, isi judul, tipe, gambar, dan tautan.',
      'Aktifkan status Tayang agar langsung muncul sebagai pop-up.',
    ],
  },
  {
    id: 'activities',
    category: 'Admin Konten & Pengumuman',
    title: 'Manajemen Kegiatan (Kegiatan Kami)',
    route: '/dashboard/admin/activities',
    icon: 'event_note',
    duration: '02:40',
    videoUrl: '',
    summary: 'Menambah dan mengedit dokumentasi berita & kegiatan komunitas BAE.',
    steps: [
      'Klik + Tambah Kegiatan atau ikon Edit pada kegiatan yang ada.',
      'Isi judul, tanggal, gambar header 16:9 (otomatis ter-crop), dan konten detail.',
      'Simpan perubahan agar langsung tampil di bagian Kegiatan Kami.',
    ],
  },
  {
    id: 'activity_calendar',
    category: 'Admin Konten & Pengumuman',
    title: 'Kalender Kegiatan',
    route: '/dashboard/admin/calendar',
    icon: 'calendar_month',
    duration: '02:05',
    videoUrl: '',
    summary: 'Memantau jadwal event, charity, serta menambahkan catatan kalender internal.',
    steps: [
      'Klik tanggal di kalender untuk melihat event/program terjadwal.',
      'Tambahkan catatan internal tim pada tanggal tertentu.',
    ],
  },
  {
    id: 'articles',
    category: 'Admin Konten & Pengumuman',
    title: 'Manajemen Artikel',
    route: '/dashboard/admin/articles',
    icon: 'article',
    duration: '02:30',
    videoUrl: '',
    summary: 'Moderasi dan pengelolaan seluruh artikel yang terbit di portal.',
    steps: [
      'Tinjau artikel dari penulis dan atur status publikasinya.',
      'Edit konten atau gambar sampul jika diperlukan.',
    ],
  },

  // Admin Event
  {
    id: 'events',
    category: 'Admin Event',
    title: 'Manajemen Event',
    route: '/dashboard/admin/events',
    icon: 'event',
    duration: '04:30',
    videoUrl: '',
    summary: 'Menyetujui pengajuan event, mengedit detail/thumbnail, mengelola peserta, dan scan QR absensi.',
    steps: [
      'Setujui atau tolak pengajuan event baru dari pengguna.',
      'Klik Edit untuk memperbarui thumbnail/poster, jadwal, atau form pendaftaran.',
      'Buka Data Peserta untuk verifikasi pembayaran atau export Excel.',
      'Gunakan fitur Scan QR untuk absensi kehadiran saat hari-H.',
    ],
  },
  {
    id: 'photo_framer',
    category: 'Admin Event',
    title: 'Bingkai Otomatis (Photo Framer)',
    route: '/dashboard/admin/photo-framer',
    icon: 'filter_frames',
    duration: '02:30',
    videoUrl: '',
    summary: 'Memasang bingkai/twibbon transparan ke banyak foto dokumentasi sekaligus secara batch.',
    steps: [
      'Upload file bingkai PNG transparan.',
      'Pilih banyak foto dokumentasi sekaligus dan download hasilnya dalam satu klik.',
    ],
  },
  {
    id: 'event_recap',
    category: 'Admin Event',
    title: 'Rekap Global Event & CRM Blast',
    route: '/dashboard/admin/event-recap',
    icon: 'groups',
    duration: '03:10',
    videoUrl: '',
    summary: 'Melihat database seluruh peserta dari semua event dan melakukan follow-up CRM via WA.',
    steps: [
      'Filter peserta berdasarkan event yang pernah diikuti.',
      'Kirim pesan follow-up atau undangan event berikutnya langsung ke peserta.',
    ],
  },
  {
    id: 'meetings_list',
    category: 'Admin Event',
    title: 'Manajemen Agenda Internal',
    route: '/dashboard/meetings',
    icon: 'groups',
    duration: '02:45',
    videoUrl: '',
    summary: 'Mengelola jadwal rapat internal pengurus, notulensi, dan absensi kehadiran.',
    steps: [
      'Buat agenda rapat baru beserta waktu, lokasi/link meeting, dan peserta.',
      'Catat absensi dan bagikan notulensi setelah rapat selesai.',
    ],
  },

  // Admin User
  {
    id: 'users',
    category: 'Admin User',
    title: 'Manajemen User',
    route: '/dashboard/admin/users',
    icon: 'people',
    duration: '03:20',
    videoUrl: '',
    summary: 'Mengelola akun pengguna, melihat profil lengkap, verifikasi member, dan reset akses.',
    steps: [
      'Cari user berdasarkan nama, username, email, atau nomor HP.',
      'Lihat detail profil lengkap, status verifikasi, dan aktivitas user.',
      'Ubah role atau status verifikasi member sesuai kebutuhan.',
    ],
  },
  {
    id: 'roles',
    category: 'Admin User',
    title: 'Manajemen Role & Label',
    route: '/dashboard/admin/roles',
    icon: 'admin_panel_settings',
    duration: '03:00',
    videoUrl: '',
    summary: 'Mengatur hak akses menu per role dan membuat label pengelompokan pengguna.',
    steps: [
      'Buat atau edit Role dan centang menu apa saja yang boleh diakses.',
      'Buat Label user untuk mempermudah segmentasi event gratis atau broadcast.',
    ],
  },
  {
    id: 'kaderisasi',
    category: 'Admin User',
    title: 'Manajemen Kaderisasi',
    route: '/dashboard/admin/kaderisasi',
    icon: 'school',
    duration: '02:50',
    videoUrl: '',
    summary: 'Memantau jenjang kaderisasi dan perkembangan anggota komunitas.',
    steps: [
      'Lihat data perkembangan kaderisasi anggota.',
      'Perbarui status jenjang atau catatan pendampingan.',
    ],
  },

  // Admin Charity
  {
    id: 'admin_campaigns',
    category: 'Admin Charity',
    title: 'Manajemen Charity',
    route: '/dashboard/admin/campaigns',
    icon: 'campaign',
    duration: '03:05',
    videoUrl: '',
    summary: 'Mengelola semua program penggalangan dana charity yang sedang berjalan.',
    steps: [
      'Buat campaign baru atau edit campaign aktif (judul, target, gambar, deskripsi).',
      'Pantau progres perolehan donasi tiap program.',
    ],
  },
  {
    id: 'campaign_approval',
    category: 'Admin Charity',
    title: 'Persetujuan Charity',
    route: '/dashboard/admin/campaign-approval',
    icon: 'assignment_turned_in',
    duration: '02:20',
    videoUrl: '',
    summary: 'Memverifikasi pengajuan program charity yang dikirim oleh anggota.',
    steps: [
      'Periksa kelengkapan proposal/deskripsi pengajuan charity.',
      'Klik Setujui agar program tayang, atau Tolak dengan catatan revisi.',
    ],
  },
  {
    id: 'service_approval',
    category: 'Admin Charity',
    title: 'Persetujuan Jasa',
    route: '/dashboard/admin/service-approval',
    icon: 'verified',
    duration: '02:15',
    videoUrl: '',
    summary: 'Memverifikasi layanan jasa yang diajukan oleh anggota sebelum tampil ke publik.',
    steps: [
      'Tinjau deskripsi layanan, tarif, dan portofolio jasa.',
      'Setujui atau beri catatan perbaikan kepada penyedia jasa.',
    ],
  },
  {
    id: 'donations_charity',
    category: 'Admin Charity',
    title: 'Donatur Charity',
    route: '/dashboard/admin/donations',
    icon: 'payments',
    duration: '02:35',
    videoUrl: '',
    summary: 'Memeriksa daftar donatur dan memverifikasi bukti transfer donasi masuk.',
    steps: [
      'Filter donasi berstatus Pending.',
      'Validasi bukti transfer lalu klik Verifikasi agar saldo terkumpul bertambah.',
    ],
  },
  {
    id: 'charity_realization',
    category: 'Admin Charity',
    title: 'Realisasi Charity',
    route: '/dashboard/admin/charity',
    icon: 'volunteer_activism',
    duration: '02:40',
    videoUrl: '',
    summary: 'Mencatat penyaluran dana dan laporan realisasi program charity kepada donatur.',
    steps: [
      'Pilih program charity yang dananya disalurkan.',
      'Input nominal penyaluran, deskripsi kegiatan, dan foto dokumentasi.',
    ],
  },

  // Lainnya
  {
    id: 'forum',
    category: 'Lainnya',
    title: 'Moderasi Forum',
    route: '/dashboard/admin/forum',
    icon: 'forum',
    duration: '02:00',
    videoUrl: '',
    summary: 'Memantau dan menyetujui diskusi atau balasan yang masuk di forum komunitas.',
    steps: [
      'Periksa thread dan komentar yang perlu moderasi.',
      'Setujui atau hapus postingan yang melanggar ketentuan komunitas.',
    ],
  },
  {
    id: 'live_streaming',
    category: 'Lainnya',
    title: 'Manajemen Live Streaming',
    route: '/dashboard/admin/live-streaming',
    icon: 'sensors',
    duration: '03:40',
    videoUrl: '',
    summary: 'Mengatur siaran langsung OBS/HP, status live, dan akses rekaman video di VPS.',
    steps: [
      'Buat atau pilih stream setting dan salin Stream Key ke OBS.',
      'Aktifkan status Live saat acara dimulai dan atur akses pendaftaran jika perlu.',
    ],
  },
  {
    id: 'hero_banners',
    category: 'Lainnya',
    title: 'Hero Banner Beranda',
    route: '/dashboard/admin/hero-banners',
    icon: 'view_carousel',
    duration: '02:10',
    videoUrl: '',
    summary: 'Mengatur slide gambar dan video promosi utama pada halaman beranda.',
    steps: [
      'Upload gambar/video banner baru dan atur urutan tampilnya.',
      'Aktifkan atau nonaktifkan banner sesuai periode promo.',
    ],
  },
  {
    id: 'about_us',
    category: 'Lainnya',
    title: 'Manajemen Tentang Kami',
    route: '/dashboard/admin/about-us',
    icon: 'info',
    duration: '02:00',
    videoUrl: '',
    summary: 'Memperbarui profil organisasi, visi-misi, dan informasi legal komunitas.',
    steps: [
      'Edit teks profil, visi misi, atau informasi legalitas.',
      'Simpan perubahan agar langsung terupdate di halaman Tentang Kami.',
    ],
  },
  {
    id: 'partners',
    category: 'Lainnya',
    title: 'Manajemen Partner',
    route: '/dashboard/admin/partners',
    icon: 'handshake',
    duration: '01:55',
    videoUrl: '',
    summary: 'Mengelola logo dan tautan partner resmi yang tampil di landing page.',
    steps: [
      'Tambahkan nama partner, logo, dan URL website partner.',
      'Simpan untuk menampilkannya di section Partner.',
    ],
  },
  {
    id: 'consultants',
    category: 'Lainnya',
    title: 'Pengaturan Konsultasi',
    route: '/dashboard/admin/consultants',
    icon: 'psychology',
    duration: '02:45',
    videoUrl: '',
    summary: 'Mengatur kategori konsultasi dan menetapkan user sebagai pakar/konsultan.',
    steps: [
      'Tambahkan kategori konsultasi beserta ikonnya.',
      'Tetapkan akun pakar pada masing-masing kategori agar muncul di fitur Chat Konsultasi.',
    ],
  },
  {
    id: 'user_agreement_config',
    category: 'Lainnya',
    title: 'Syarat & Ketentuan',
    route: '/dashboard/admin/user-agreement',
    icon: 'gavel',
    duration: '01:50',
    videoUrl: '',
    summary: 'Mengatur naskah Lembar Kesepakatan & Ketentuan Data pengguna.',
    steps: [
      'Perbarui isi syarat & ketentuan yang wajib disetujui pengguna.',
      'Simpan perubahan dan pilih apakah perlu persetujuan ulang.',
    ],
  },
  {
    id: 'maintenance_mode',
    category: 'Lainnya',
    title: 'Mode Maintenance (Perawatan)',
    route: '/dashboard/admin/maintenance',
    icon: 'engineering',
    duration: '01:45',
    videoUrl: '',
    summary: 'Mengaktifkan atau menonaktifkan mode pemeliharaan web untuk publik & non-admin.',
    steps: [
      'Aktifkan toggle Mode Maintenance saat melakukan pembaruan besar.',
      'Isi pesan pemberitahuan dan estimasi selesai untuk pengunjung.',
    ],
  },
];

// Helper to match current route with ROUTE_TUTORIALS or ADMIN_VIDEO_TUTORIALS
export const getTutorialForRoute = (pathname, user) => {
  const admin = isAdminUser(user);

  // 1. Exact or prefix match in user/shared ROUTE_TUTORIALS
  const matchedKey = Object.keys(ROUTE_TUTORIALS).find(
    (key) => pathname === key || pathname.startsWith(`${key}/`)
  );
  if (matchedKey) {
    const cfg = ROUTE_TUTORIALS[matchedKey];
    if (cfg.adminOnly && !admin) return null;
    return cfg;
  }

  // 2. Admin routes: strictly only for admins!
  if (admin) {
    const matchedAdminVideo = ADMIN_VIDEO_TUTORIALS.find(
      (item) => pathname === item.route || pathname.startsWith(`${item.route}/`)
    );
    if (matchedAdminVideo) {
      return {
        id: `admin_${matchedAdminVideo.id}`,
        title: `Panduan ${matchedAdminVideo.title}`,
        adminOnly: true,
        videoTutorial: matchedAdminVideo,
        steps: [
          {
            target: null,
            title: matchedAdminVideo.title,
            description: matchedAdminVideo.summary,
            icon: matchedAdminVideo.icon,
          },
          ...matchedAdminVideo.steps.map((stepText, index) => ({
            target: null,
            title: `Langkah ${index + 1}`,
            description: stepText,
            icon: 'check_circle',
          })),
        ],
      };
    }
  }

  return null;
};
