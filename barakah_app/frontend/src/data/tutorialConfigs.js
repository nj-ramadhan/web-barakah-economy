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
      id: 'dash-menu-view-shop',
      target: '[data-tour="menu-view_shop"]',
      title: 'Lihat Toko',
      description:
        'Klik untuk membuka pratinjau halaman toko publik Anda seperti yang dilihat oleh pembeli.',
      icon: 'visibility',
      optional: true,
    },
    {
      id: 'dash-menu-testimonials',
      target: '[data-tour="menu-my_testimonials"]',
      title: 'Testimoni Saya',
      description:
        'Tulis atau perbarui ulasan Anda tentang pengalaman menggunakan Barakah App.',
      icon: 'rate_review',
      optional: true,
    },
    {
      id: 'dash-menu-campaigns',
      target: '[data-tour="menu-submit_campaign"]',
      title: 'Ajukan Charity',
      description:
        'Buat pengajuan program penggalangan dana sosial/charity dan pantau status persetujuannya.',
      icon: 'campaign',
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
      id: 'dash-menu-articles',
      target: '[data-tour="menu-write_article"]',
      title: 'Tulis Artikel',
      description:
        'Buat dan publikasikan artikel edukatif atau berita komunitas menggunakan editor rich text.',
      icon: 'edit_note',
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
      id: 'dash-menu-business-data',
      target: '[data-tour="menu-business_data"]',
      title: 'Pendataan Partner Bisnis',
      description:
        'Daftarkan profil usaha Anda agar terhubung dengan jaringan partner resmi Barakah Economy.',
      icon: 'handshake',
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
      id: 'dash-menu-sinergy',
      target: '[data-tour="menu-sinergy_products"]',
      title: 'Produk Toko (Sinergy)',
      description:
        'Kelola produk fisik, stok, dan proses pesanan pengiriman pembeli.',
      icon: 'inventory',
      optional: true,
    },
    {
      id: 'dash-replay-btn',
      target: '[data-tour="dashboard-replay-tutorial"]',
      title: 'Tombol Bantuan (? help)',
      description:
        'Kapan saja Anda butuh melihat panduan ini lagi, cukup klik tombol (? help) kecil ini.',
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
        id: 'dash-admin-cat-finance',
        target: '[data-tour="admin-section-0"]',
        title: 'Admin Keuangan & Bisnis',
        description:
          'Kelola metode pembayaran (Transfer/QRIS), pencairan saldo, rekap uang masuk, transaksi, serta pengaturan & verifikasi ZIS.',
        icon: 'account_balance',
        adminOnly: true,
        optional: true,
      },
      {
        id: 'dash-admin-cat-business',
        target: '[data-tour="admin-section-1"]',
        title: 'Admin Bisnis',
        description:
          'Moderasi produk Sinergy, testimoni, produk digital, E-Course, partner bisnis, slot landing page, dan undangan digital.',
        icon: 'storefront',
        adminOnly: true,
        optional: true,
      },
      {
        id: 'dash-admin-cat-content',
        target: '[data-tour="admin-section-2"]',
        title: 'Admin Konten & Pengumuman',
        description:
          'Kirim Broadcast WA & Email, atur Gateway WA, changelog What\'s New, pop-up pengumuman, Kegiatan Kami, kalender, dan artikel.',
        icon: 'campaign',
        adminOnly: true,
        optional: true,
      },
      {
        id: 'dash-admin-cat-event',
        target: '[data-tour="admin-section-3"]',
        title: 'Admin Event & Agenda',
        description:
          'Kelola persetujuan & peserta event, Bingkai Otomatis (Photo Framer), Rekap Global CRM, dan Agenda Rapat Internal.',
        icon: 'event',
        adminOnly: true,
        optional: true,
      },
      {
        id: 'dash-admin-cat-user',
        target: '[data-tour="admin-section-4"]',
        title: 'Admin User, Role & Kaderisasi',
        description:
          'Kelola data lengkap pengguna, atur hak akses Role & Label, serta pantau data kaderisasi anggota.',
        icon: 'people',
        adminOnly: true,
        optional: true,
      },
      {
        id: 'dash-admin-cat-charity',
        target: '[data-tour="admin-section-5"]',
        title: 'Admin Charity & Jasa',
        description:
          'Kelola program charity aktif, persetujuan pengajuan charity & jasa, verifikasi donatur, dan laporan realisasi.',
        icon: 'volunteer_activism',
        adminOnly: true,
        optional: true,
      },
      {
        id: 'dash-admin-cat-other',
        target: '[data-tour="admin-section-6"]',
        title: 'Pengaturan Sistem & Lainnya',
        description:
          'Moderasi forum, Live Streaming, Hero Banner, Tentang Kami, Partner, Konsultasi, Syarat & Ketentuan, serta Mode Maintenance.',
        icon: 'settings',
        adminOnly: true,
        optional: true,
      },
      {
        id: 'dash-admin-video-hub',
        target: '[data-tour="admin-video-hub-btn"]',
        title: 'Pusat Video Tutorial Admin',
        description:
          'Klik tombol ini untuk membuka katalog lengkap 40 Video Tutorial per fitur dan per menu khusus Admin.',
        icon: 'ondemand_video',
        adminOnly: true,
        optional: true,
      }
    );
  }

  return steps;
};

// 4. Per-Menu Route Tutorials (Each page targets its own real buttons, tabs & info blocks)
export const ROUTE_TUTORIALS = {
  '/profile': {
    id: 'profile',
    title: 'Panduan Halaman Profil',
    adminOnly: false,
    steps: [
      {
        target: 'h1, h2, .rounded-3xl',
        title: 'Informasi Profil Anda',
        description:
          'Di bagian ini tampil foto profil, nama lengkap, status keanggotaan, dan ringkasan data akun Anda.',
        icon: 'account_circle',
      },
      {
        target: 'a[href*="/profile/edit"], button:text("Edit Profil"), a:text("Edit Profil")',
        title: 'Tombol Edit Profil',
        description:
          'Klik tombol ini untuk mengubah foto profil, nomor WhatsApp, alamat lengkap, pendidikan, dan pekerjaan.',
        icon: 'edit',
        optional: true,
      },
      {
        target: 'a[href="/dashboard"], button:text("Dashboard"), a:text("Dashboard")',
        title: 'Masuk ke Dashboard',
        description:
          'Klik tombol Dashboard ini untuk mengelola saldo BAE, produk, event, ZIS, dan menu bisnis Anda.',
        icon: 'dashboard',
        optional: true,
      },
    ],
  },
  '/profile/edit': {
    id: 'profile_edit',
    title: 'Panduan Edit Profil',
    adminOnly: false,
    steps: PROFILE_EDIT_STEPS,
  },
  '/dashboard/landing-pages/builder': {
    id: 'landing_page_builder',
    title: 'Panduan Editor Landing Page',
    adminOnly: false,
    steps: [
      {
        target: 'h1, h2, header',
        title: 'Area Editor Landing Page',
        description:
          'Susun blok konten halaman promosi Anda di sini secara visual.',
        icon: 'view_quilt',
      },
      {
        target: 'button:text("Tambah"), button:text("Blok"), button:text("Section")',
        title: 'Tambah Blok Konten',
        description:
          'Klik tombol tambah blok untuk menyisipkan Hero Banner, Produk, Testimoni, FAQ, atau Tombol CTA.',
        icon: 'add_circle',
        optional: true,
      },
      {
        target: 'button:text("Simpan"), button[type="submit"]',
        title: 'Simpan & Publikasikan',
        description:
          'Setelah selesai mengatur teks dan gambar, klik Simpan agar perubahan langsung aktif.',
        icon: 'save',
        optional: true,
      },
    ],
  },
  '/dashboard/landing-pages': {
    id: 'landing_pages',
    title: 'Panduan Landing Page Builder',
    adminOnly: false,
    steps: [
      {
        target: 'h1, h2',
        title: 'Daftar Landing Page Anda',
        description:
          'Halaman ini menampilkan seluruh landing page yang sudah Anda buat beserta kuota slot yang tersedia.',
        icon: 'web',
      },
      {
        target: 'a[href*="builder"], button:text("Buat"), button:text("Tambah")',
        title: 'Tombol Buat Landing Page',
        description:
          'Klik tombol ini untuk membuka editor visual dan membuat halaman promosi baru tanpa coding.',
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
        target: 'h1',
        title: 'Manajemen Produk Digital',
        description:
          'Kelola e-book, template, file, atau aset digital yang Anda jual di sini.',
        icon: 'inventory_2',
      },
      {
        target: 'button:text("Tambah"), button:text("Buat")',
        title: 'Tombol Tambah Produk',
        description:
          'Klik tombol ini untuk mengunggah produk digital baru, mengisi harga, thumbnail, dan file unduhan.',
        icon: 'add_box',
        optional: true,
      },
      {
        target: 'button:text("Pembeli"), button:text("Edit")',
        title: 'Lihat Pembeli & Edit Produk',
        description:
          'Gunakan tombol aksi di kartu produk untuk mengedit detail atau memantau daftar pembeli.',
        icon: 'group',
        optional: true,
      },
    ],
  },
  '/dashboard/ecourses': {
    id: 'ecourses',
    title: 'Panduan E-Course Saya',
    adminOnly: false,
    steps: [
      {
        target: 'h1',
        title: 'Manajemen E-Course',
        description:
          'Kelola kelas online, kurikulum materi video, sertifikat, dan peserta belajar Anda.',
        icon: 'video_library',
      },
      {
        target: 'a[href*="/ecourses/new"], button:text("Tambah"), a:text("Buat")',
        title: 'Buat E-Course Baru',
        description:
          'Klik tombol ini untuk membuat kelas baru lengkap dengan deskripsi, kategori, dan harga.',
        icon: 'add_circle',
        optional: true,
      },
      {
        target: 'a[href*="materials"], a[href*="progress"], button:text("Materi")',
        title: 'Kelola Materi & Progres',
        description:
          'Buka menu Materi untuk upload video/modul, atau Progres untuk memantau perkembangan peserta.',
        icon: 'insights',
        optional: true,
      },
    ],
  },
  '/dashboard/shop-settings': {
    id: 'shop_settings',
    title: 'Panduan Pengaturan Toko',
    adminOnly: false,
    steps: [
      {
        target: 'h1, h2',
        title: 'Profil & Pengaturan Toko',
        description:
          'Atur identitas toko Anda agar pembeli mudah mengenali dan mempercayai produk Anda.',
        icon: 'storefront',
      },
      {
        target: 'form input, form select',
        title: 'Isi Data Toko & Kurir',
        description:
          'Lengkapi nama toko, alamat asal pengiriman, dan pilih kurir ekspedisi yang aktif.',
        icon: 'local_shipping',
        optional: true,
      },
      {
        target: 'button[type="submit"], button:text("Simpan")',
        title: 'Simpan Pengaturan',
        description:
          'Klik tombol Simpan setelah memperbarui data toko dan kurir.',
        icon: 'save',
        optional: true,
      },
    ],
  },
  '/dashboard/my-campaigns': {
    id: 'my_campaigns',
    title: 'Panduan Ajukan Charity',
    adminOnly: false,
    steps: [
      {
        target: 'h1, h2',
        title: 'Program Charity Saya',
        description:
          'Pantau status pengajuan program penggalangan dana sosial yang Anda ajukan.',
        icon: 'campaign',
      },
      {
        target: 'button:text("Ajukan"), button:text("Tambah"), a:text("Buat")',
        title: 'Ajukan Program Baru',
        description:
          'Klik tombol ini untuk mengisi target dana, proposal deskripsi, dan foto kampanye charity.',
        icon: 'add_circle',
        optional: true,
      },
    ],
  },
  '/dashboard/services': {
    id: 'my_services',
    title: 'Panduan Produk Jasa Saya',
    adminOnly: false,
    steps: [
      {
        target: 'h1, h2',
        title: 'Layanan Jasa Saya',
        description:
          'Kelola daftar keahlian atau jasa yang Anda tawarkan kepada pengguna Barakah Economy.',
        icon: 'handyman',
      },
      {
        target: 'button:text("Tambah"), button:text("Buat")',
        title: 'Tambah Layanan Jasa',
        description:
          'Klik tombol ini untuk menambahkan layanan jasa baru beserta tarif dan portofolionya.',
        icon: 'add_circle',
        optional: true,
      },
    ],
  },
  '/dashboard/articles': {
    id: 'my_articles',
    title: 'Panduan Tulis Artikel',
    adminOnly: false,
    steps: [
      {
        target: 'input[type="text"], h1',
        title: 'Judul & Kategori Artikel',
        description:
          'Masukkan judul artikel yang menarik dan lengkapi informasi kategori serta gambar sampul.',
        icon: 'title',
      },
      {
        target: '.ck-editor, textarea',
        title: 'Editor Konten Artikel',
        description:
          'Tulis isi artikel di area editor ini, Anda bisa menambahkan format teks, tautan, dan gambar.',
        icon: 'edit_note',
        optional: true,
      },
      {
        target: 'button[type="submit"], button:text("Simpan"), button:text("Terbit")',
        title: 'Simpan / Terbitkan',
        description:
          'Klik tombol ini setelah artikel selesai ditulis agar dapat dibaca oleh komunitas.',
        icon: 'publish',
        optional: true,
      },
    ],
  },
  '/dashboard/my-events': {
    id: 'my_events',
    title: 'Panduan Event Barakah',
    adminOnly: false,
    steps: [
      {
        target: 'h1',
        title: 'Daftar Event Saya',
        description:
          'Pantau seluruh event yang pernah Anda ajukan, status persetujuannya, dan jumlah pendaftar.',
        icon: 'celebration',
      },
      {
        target: 'a[href="/event/ajukan"], button:text("Ajukan"), a:text("Ajukan")',
        title: 'Tombol Ajukan Event',
        description:
          'Klik tombol ini untuk membuat event baru (kajian, seminar, workshop, atau komunitas).',
        icon: 'add_circle',
        optional: true,
      },
      {
        target: 'a[href*="/event/edit/"], a[href*="/submissions/"], a[href*="/scan/"]',
        title: 'Kelola Peserta, Edit & Scan QR',
        description:
          'Gunakan tombol aksi pada kartu event untuk mengedit poster/detail, cek peserta, atau scan QR absensi.',
        icon: 'qr_code_scanner',
        optional: true,
      },
    ],
  },
  '/event/ajukan': {
    id: 'event_submission',
    title: 'Panduan Pengajuan Event',
    adminOnly: false,
    steps: [
      {
        target: 'input[name="title"], input[type="text"]',
        title: 'Isi Judul & Detail Event',
        description:
          'Lengkapi judul, tanggal mulai & selesai, lokasi/link online, dan deskripsi acara.',
        icon: 'event',
        optional: true,
      },
      {
        target: '#thumb-upload-container, label[for="thumb-upload"]',
        title: 'Upload & Potong Poster (16:9)',
        description:
          'Klik area ini untuk memilih gambar poster/thumbnail event Anda agar tampil menarik.',
        icon: 'image',
        optional: true,
      },
      {
        target: 'button[type="submit"], button:text("AJUKAN"), button:text("SIMPAN")',
        title: 'Kirim Pengajuan Event',
        description:
          'Jika semua bagian sudah diisi, klik tombol ini untuk mengirim event ke antrean tinjauan.',
        icon: 'send',
        optional: true,
      },
    ],
  },
  '/event/edit': {
    id: 'event_edit',
    title: 'Panduan Edit Event',
    adminOnly: false,
    steps: [
      {
        target: 'input[name="title"], input[type="text"]',
        title: 'Perbarui Informasi Event',
        description:
          'Ubah judul, jadwal, kapasitas, atau detail lainnya sesuai kebutuhan terbaru.',
        icon: 'edit',
        optional: true,
      },
      {
        target: '#thumb-upload-container, label[for="thumb-upload"]',
        title: 'Ganti Thumbnail / Poster',
        description:
          'Klik tombol Pilih & Potong Foto Poster di sini untuk mengganti gambar thumbnail event.',
        icon: 'image',
        optional: true,
      },
      {
        target: 'button[type="submit"], button:text("SIMPAN")',
        title: 'Simpan Perubahan',
        description:
          'Klik tombol Simpan Perubahan setelah selesai mengedit agar langsung terupdate di halaman publik.',
        icon: 'save',
        optional: true,
      },
    ],
  },
  '/dashboard/event/submissions': {
    id: 'event_submissions',
    title: 'Panduan Data Peserta Event',
    adminOnly: false,
    steps: [
      {
        target: 'h1, h2',
        title: 'Data Pendaftar Event',
        description:
          'Pantau seluruh peserta yang mendaftar, status pembayaran, dan bukti transfer mereka.',
        icon: 'groups',
      },
      {
        target: 'input[type="text"], input[placeholder*="Cari"]',
        title: 'Cari Peserta',
        description:
          'Ketik nama, email, atau kode unik peserta untuk mencari data pendaftar dengan cepat.',
        icon: 'search',
        optional: true,
      },
      {
        target: 'button:text("Export"), button:text("Manual"), button:text("Setujui")',
        title: 'Verifikasi, Input Manual & Export',
        description:
          'Gunakan tombol aksi untuk menyetujui pendaftar, menambah peserta OTS, atau mengunduh Excel.',
        icon: 'fact_check',
        optional: true,
      },
    ],
  },
  '/dashboard/event/scan': {
    id: 'event_scan',
    title: 'Panduan Scan QR Absensi',
    adminOnly: false,
    steps: [
      {
        target: 'h1, h2',
        title: 'Scanner QR Kehadiran',
        description:
          'Gunakan halaman ini saat hari-H acara untuk mencatat kehadiran peserta secara instan.',
        icon: 'qr_code_scanner',
      },
      {
        target: '#reader, video, button:text("Kamera"), button:text("Scan")',
        title: 'Area Kamera Scanner',
        description:
          'Izinkan akses kamera lalu arahkan ke QR Code tiket peserta.',
        icon: 'photo_camera',
        optional: true,
      },
    ],
  },
  '/dashboard/business-data': {
    id: 'business_data',
    title: 'Panduan Pendataan Partner Bisnis',
    adminOnly: false,
    steps: [
      {
        target: 'h1, h2',
        title: 'Daftar Usaha Partner',
        description:
          'Data usaha Anda yang terdaftar sebagai jaringan partner resmi Barakah Economy.',
        icon: 'handshake',
      },
      {
        target: 'a[href*="/business-data/new"], button:text("Tambah"), a:text("Tambah")',
        title: 'Daftarkan Usaha Baru',
        description:
          'Klik tombol ini untuk mengisi profil usaha, bidang industri, dan kontak bisnis Anda.',
        icon: 'add_circle',
        optional: true,
      },
    ],
  },
  '/dashboard/zis': {
    id: 'zis',
    title: 'Panduan ZIS Rutin',
    adminOnly: false,
    steps: [
      {
        target: 'h1, h2',
        title: 'Form Setoran ZIS',
        description:
          'Pilih pos Zakat, Infaq, atau Sedekah dan masukkan nominal setoran Anda.',
        icon: 'payments',
      },
      {
        target: 'form input, form select',
        title: 'Pilih Pos & Nominal',
        description:
          'Isi nominal setoran, pilih rekening tujuan, dan unggah bukti transfer.',
        icon: 'upload_file',
        optional: true,
      },
      {
        target: 'a[href*="/zis/history"], button[type="submit"]',
        title: 'Kirim Setoran / Lihat Riwayat',
        description:
          'Klik Kirim untuk melaporkan setoran atau cek status verifikasi pada menu Riwayat ZIS.',
        icon: 'history',
        optional: true,
      },
    ],
  },
  '/dashboard/zis/history': {
    id: 'zis_history',
    title: 'Panduan Riwayat ZIS',
    adminOnly: false,
    steps: [
      {
        target: 'h1, h2',
        title: 'Riwayat Setoran ZIS',
        description:
          'Lihat daftar seluruh setoran ZIS yang pernah Anda laporkan beserta status verifikasinya.',
        icon: 'history',
      },
      {
        target: 'a[href="/dashboard/zis"], button:text("Setor")',
        title: 'Tambah Setoran Baru',
        description:
          'Klik tombol ini untuk kembali ke formulir setoran ZIS rutin.',
        icon: 'add_circle',
        optional: true,
      },
    ],
  },
  '/dashboard/sinergy/seller/orders': {
    id: 'sinergy_seller_orders',
    title: 'Panduan Pesanan Toko',
    adminOnly: false,
    steps: [
      {
        target: 'h1, h2',
        title: 'Pesanan Masuk Toko',
        description:
          'Pantau pesanan produk fisik dari pembeli yang siap dikemas dan dikirim.',
        icon: 'receipt_long',
      },
      {
        target: 'button:text("Resi"), button:text("Kirim"), button:text("Detail")',
        title: 'Proses & Input Resi',
        description:
          'Klik tombol aksi pada pesanan untuk menginput nomor resi pengiriman kurir.',
        icon: 'local_shipping',
        optional: true,
      },
    ],
  },
  '/dashboard/sinergy/seller': {
    id: 'sinergy_seller',
    title: 'Panduan Produk Toko (Sinergy)',
    adminOnly: false,
    steps: [
      {
        target: 'h1, h2',
        title: 'Katalog Produk Toko Anda',
        description:
          'Kelola stok, harga, berat, dan informasi produk fisik yang Anda jual.',
        icon: 'inventory',
      },
      {
        target: 'button:text("Tambah"), a[href*="orders"], button:text("Pesanan")',
        title: 'Tambah Produk & Cek Pesanan',
        description:
          'Gunakan tombol Tambah Produk untuk upload barang baru, atau buka menu Pesanan untuk memproses order masuk.',
        icon: 'add_circle',
        optional: true,
      },
    ],
  },
  '/chat': {
    id: 'chat',
    title: 'Panduan Chat & Konsultasi',
    adminOnly: false,
    steps: [
      {
        target: 'h1, h2',
        title: 'Ruang Chat & Konsultasi',
        description:
          'Tempat Anda berkonsultasi dengan pakar atau berkomunikasi dengan admin dan penjual.',
        icon: 'chat',
      },
      {
        target: 'button:text("Baru"), button:text("Konsultasi"), input[type="text"]',
        title: 'Mulai Percakapan',
        description:
          'Pilih percakapan yang ada atau mulai sesi konsultasi baru dengan pakar sesuai kategori.',
        icon: 'send',
        optional: true,
      },
    ],
  },
  // Public List vs Detail pages (separated so each layout gets accurate pointers!)
  '/charity': {
    id: 'charity_public',
    exact: true,
    title: 'Panduan Program Charity',
    adminOnly: false,
    steps: [
      {
        target: 'h1, h2',
        title: 'Daftar Program Charity',
        description:
          'Lihat berbagai program kebaikan dan penggalangan dana sosial yang sedang aktif.',
        icon: 'volunteer_activism',
      },
      {
        target: 'input[type="text"], input[placeholder*="Cari"]',
        title: 'Cari Program',
        description:
          'Ketik kata kunci di sini untuk menemukan program charity tertentu.',
        icon: 'search',
        optional: true,
      },
      {
        target: 'a[href^="/kampanye/"]',
        title: 'Pilih & Donasi',
        description:
          'Klik salah satu kartu program untuk melihat detail penyaluran dan menyalurkan donasi.',
        icon: 'payments',
        optional: true,
      },
    ],
  },
  '/kampanye/': {
    id: 'charity_detail',
    title: 'Panduan Detail Kampanye Charity',
    adminOnly: false,
    steps: [
      {
        target: 'h1',
        title: 'Informasi Program Charity',
        description:
          'Baca judul, target dana, dan progres perolehan donasi program ini.',
        icon: 'volunteer_activism',
      },
      {
        target: 'a[href*="/bayar-donasi/"], button:text("Donasi")',
        title: 'Tombol Donasi Sekarang',
        description:
          'Klik tombol Donasi ini untuk memilih nominal dan menyelesaikan pembayaran donasi Anda.',
        icon: 'payments',
        optional: true,
      },
    ],
  },
  '/store': {
    id: 'store_public',
    exact: true,
    title: 'Panduan Toko Sinergy',
    adminOnly: false,
    steps: [
      {
        target: 'input[type="text"], input[placeholder*="Cari"]',
        title: 'Cari Produk',
        description:
          'Ketik nama produk yang Anda cari di kolom pencarian ini.',
        icon: 'search',
        optional: true,
      },
      {
        target: 'a[href^="/produk/"], a[href^="/sinergy/"], a[href^="/ecommerce/"]',
        title: 'Pilih Produk',
        description:
          'Klik kartu produk untuk melihat foto, varian, ongkos kirim, dan menambahkannya ke keranjang.',
        icon: 'storefront',
        optional: true,
      },
    ],
  },
  '/produk/': {
    id: 'product_detail',
    title: 'Panduan Detail Produk',
    adminOnly: false,
    steps: [
      {
        target: 'h1',
        title: 'Informasi & Harga Produk',
        description:
          'Cek nama produk, harga, stok, serta informasi toko penjual di area ini.',
        icon: 'shopping_bag',
      },
      {
        target: 'button:text("Keranjang"), button:text("Beli")',
        title: 'Tambah ke Keranjang / Beli',
        description:
          'Klik tombol ini untuk memasukkan produk ke keranjang belanja atau langsung checkout.',
        icon: 'add_shopping_cart',
        optional: true,
      },
    ],
  },
  '/jasa': {
    id: 'jasa_public',
    exact: true,
    title: 'Panduan Layanan Jasa',
    adminOnly: false,
    steps: [
      {
        target: 'h1, h2',
        title: 'Direktori Layanan Jasa',
        description:
          'Temukan berbagai layanan keahlian profesional dari anggota komunitas Barakah Economy.',
        icon: 'handyman',
      },
      {
        target: 'a[href^="/jasa/"], a[href^="/services/"]',
        title: 'Lihat Detail Jasa',
        description:
          'Klik kartu jasa untuk melihat deskripsi layanan, tarif, dan menghubungi penyedia jasa.',
        icon: 'open_in_new',
        optional: true,
      },
    ],
  },
  '/jasa/': {
    id: 'jasa_detail',
    title: 'Panduan Detail Layanan Jasa',
    adminOnly: false,
    steps: [
      {
        target: 'h1',
        title: 'Detail Layanan & Tarif',
        description:
          'Pelajari cakupan layanan, estimasi pengerjaan, dan tarif dari penyedia jasa.',
        icon: 'handyman',
      },
      {
        target: 'button:text("Pesan"), button:text("Chat"), a:text("Hubungi")',
        title: 'Hubungi / Pesan Jasa',
        description:
          'Klik tombol ini untuk mulai berdiskusi atau memesan layanan jasa.',
        icon: 'chat',
        optional: true,
      },
    ],
  },
  '/academy/ecourse': {
    id: 'academy_public',
    exact: true,
    title: 'Panduan E-Course Academy',
    adminOnly: false,
    steps: [
      {
        target: 'h1, h2',
        title: 'Katalog Kelas Online',
        description:
          'Jelajahi daftar kelas pembelajaran untuk meningkatkan skill bisnis dan ekonomi syariah.',
        icon: 'school',
      },
      {
        target: 'a[href^="/academy/ecourse/"]',
        title: 'Buka Detail Kelas',
        description:
          'Klik kartu kelas untuk melihat silabus materi, instruktur, dan tombol gabung kelas.',
        icon: 'play_circle',
        optional: true,
      },
    ],
  },
  '/academy/ecourse/': {
    id: 'academy_detail',
    title: 'Panduan Detail Kelas E-Course',
    adminOnly: false,
    steps: [
      {
        target: 'h1',
        title: 'Ringkasan Kelas',
        description:
          'Lihat judul kelas, kurikulum materi, dan fasilitas sertifikat yang tersedia.',
        icon: 'school',
      },
      {
        target: 'a[href*="/ikut-kelas/"], a[href*="/kelas/buka/"], button:text("Gabung"), button:text("Ikut"), button:text("Buka Kelas")',
        title: 'Gabung / Mulai Belajar',
        description:
          'Klik tombol ini untuk mendaftar atau langsung membuka video pembelajaran kelas.',
        icon: 'play_circle',
        optional: true,
      },
    ],
  },
  '/articles': {
    id: 'articles_public',
    exact: true,
    title: 'Panduan Artikel Komunitas',
    adminOnly: false,
    steps: [
      {
        target: 'h1, h2',
        title: 'Portal Artikel BAE',
        description:
          'Baca berita, opini, dan edukasi seputar ekonomi syariah dan kewirausahaan.',
        icon: 'article',
      },
      {
        target: 'a[href^="/articles/"]',
        title: 'Baca Artikel Lengkap',
        description:
          'Klik salah satu kartu artikel untuk membaca isi selengkapnya.',
        icon: 'menu_book',
        optional: true,
      },
    ],
  },
  '/articles/': {
    id: 'article_detail',
    title: 'Panduan Membaca Artikel',
    adminOnly: false,
    steps: [
      {
        target: 'h1',
        title: 'Judul & Penulis Artikel',
        description:
          'Informasi judul, tanggal terbit, dan penulis artikel.',
        icon: 'article',
      },
      {
        target: 'button:text("Bagikan"), button:text("Share")',
        title: 'Bagikan Artikel',
        description:
          'Klik tombol bagikan untuk meneruskan artikel bermanfaat ini ke WhatsApp atau media sosial.',
        icon: 'share',
        optional: true,
      },
    ],
  },
  '/digital-products': {
    id: 'digital_products_public',
    exact: true,
    title: 'Panduan Produk Digital',
    adminOnly: false,
    steps: [
      {
        target: 'h1, h2',
        title: 'Katalog Produk Digital',
        description:
          'Temukan e-book, template, dan produk digital siap pakai dari para kreator BAE.',
        icon: 'inventory_2',
      },
      {
        target: 'a[href^="/digital-products/"], a[href^="/produk-digital/"]',
        title: 'Lihat Detail Produk',
        description:
          'Klik produk yang Anda minati untuk membaca detail fitur dan melakukan pembelian.',
        icon: 'open_in_new',
        optional: true,
      },
    ],
  },
  '/digital-products/': {
    id: 'digital_product_detail',
    title: 'Panduan Detail Produk Digital',
    adminOnly: false,
    steps: [
      {
        target: 'h1',
        title: 'Informasi Produk Digital',
        description:
          'Pelajari deskripsi, format file, dan harga produk digital ini.',
        icon: 'inventory_2',
      },
      {
        target: 'a[href*="/checkout"], button:text("Beli"), button:text("Download")',
        title: 'Beli / Unduh Produk',
        description:
          'Klik tombol ini untuk melakukan checkout dan mendapatkan akses file secara instan.',
        icon: 'download',
        optional: true,
      },
    ],
  },
  '/event': {
    id: 'event_list',
    exact: true,
    title: 'Panduan Daftar Event',
    adminOnly: false,
    steps: [
      {
        target: 'h1',
        title: 'Daftar Event Barakah',
        description:
          'Temukan jadwal kajian, seminar, workshop, dan kegiatan komunitas yang akan datang maupun yang sudah selesai.',
        icon: 'celebration',
      },
      {
        target: 'button:text("Semua"), button:text("Mendatang"), button:text("Terdekat")',
        title: 'Filter Status Event',
        description:
          'Gunakan tombol filter ini untuk menyaring event yang sedang dibuka atau yang telah selesai.',
        icon: 'filter_list',
        optional: true,
      },
      {
        target: 'a[href^="/event/"]:not([href="/event/ajukan"])',
        title: 'Buka Detail & Daftar',
        description:
          'Klik kartu event untuk melihat detail acara, pembicara, dan tombol pendaftaran.',
        icon: 'touch_app',
        optional: true,
      },
    ],
  },
  '/event/': {
    id: 'event_detail',
    title: 'Panduan Detail Event',
    adminOnly: false,
    steps: [
      {
        target: '.swiper, img[alt]',
        title: 'Poster & Galeri Event',
        description:
          'Geser slide ini untuk melihat poster utama, galeri, maupun foto dokumentasi event.',
        icon: 'photo_library',
        optional: true,
      },
      {
        target: 'h1',
        title: 'Judul & Info Utama',
        description:
          'Di kartu ini terdapat judul event, rating testimoni, serta tombol Suka dan Lihat Ukuran Penuh.',
        icon: 'info',
      },
      {
        target: 'button:text("Suka"), button:text("Lihat Ukuran Penuh")',
        title: 'Tombol Suka & Ukuran Penuh',
        description:
          'Klik Suka untuk mengapresiasi event, atau Lihat Ukuran Penuh untuk memperbesar poster.',
        icon: 'favorite',
        optional: true,
      },
      {
        target: 'button:text("Tentang"), button:text("Peserta"), button:text("Dokumen")',
        title: 'Tab Informasi Event',
        description:
          'Berpindah antar tab Tentang, Peserta, Dokumen, dan Testimoni untuk melihat detail lengkap acara.',
        icon: 'tab',
        optional: true,
      },
      {
        target: 'button:text("Daftar"), button:text("Tiket"), button:text("Ikut"), a:text("Daftar")',
        title: 'Tombol Daftar Event',
        description:
          'Klik tombol Daftar untuk mengisi formulir pendaftaran dan mendapatkan QR Code tiket kehadiran.',
        icon: 'qr_code',
        optional: true,
      },
    ],
  },
  '/forum': {
    id: 'forum_public',
    exact: true,
    title: 'Panduan Forum Diskusi',
    adminOnly: false,
    steps: [
      {
        target: 'h1, h2',
        title: 'Forum Komunitas BAE',
        description:
          'Ruang diskusi dan tanya jawab antar anggota komunitas Barakah Economy.',
        icon: 'forum',
      },
      {
        target: 'button:text("Buat"), button:text("Tulis"), button:text("Diskusi")',
        title: 'Buat Topik Baru',
        description:
          'Klik tombol ini untuk membuat pertanyaan atau topik diskusi baru.',
        icon: 'add_comment',
        optional: true,
      },
      {
        target: 'a[href^="/forum/"]',
        title: 'Buka & Beri Komentar',
        description:
          'Klik salah satu topik untuk membaca pembahasan lengkap dan memberikan tanggapan.',
        icon: 'chat_bubble_outline',
        optional: true,
      },
    ],
  },
  '/kegiatan': {
    id: 'kegiatan_public',
    exact: true,
    title: 'Panduan Kegiatan Kami',
    adminOnly: false,
    steps: [
      {
        target: 'h1',
        title: 'Dokumentasi Kegiatan Kami',
        description:
          'Kumpulan berita, dokumentasi, dan laporan program aktivitas komunitas BAE.',
        icon: 'event_note',
      },
      {
        target: 'a[href^="/kegiatan/"]',
        title: 'Baca Laporan Kegiatan',
        description:
          'Klik kartu kegiatan untuk melihat foto dokumentasi dan detail pelaksanaannya.',
        icon: 'touch_app',
        optional: true,
      },
    ],
  },
  '/kegiatan/': {
    id: 'kegiatan_detail',
    title: 'Panduan Detail Kegiatan',
    adminOnly: false,
    steps: [
      {
        target: 'h1',
        title: 'Judul & Tanggal Kegiatan',
        description:
          'Informasi waktu pelaksanaan dan ringkasan kegiatan komunitas.',
        icon: 'event_note',
      },
      {
        target: 'button:text("Bagikan"), button:text("Kembali")',
        title: 'Bagikan Laporan Kegiatan',
        description:
          'Klik tombol Bagikan untuk meneruskan informasi kegiatan ini ke rekan Anda.',
        icon: 'share',
        optional: true,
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
  {
    id: 'live_meet',
    category: 'Lainnya',
    title: 'Live Meet Prototype',
    route: '/live-meet-test',
    icon: 'videocam',
    duration: '02:00',
    videoUrl: '',
    summary: 'Uji coba fitur video conference Jitsi terintegrasi khusus untuk Administrator.',
    steps: [
      'Buka halaman Live Meet Prototype dari menu Admin.',
      'Masukkan nama ruang rapat dan izinkan akses kamera serta mikrofon.',
      'Uji kualitas audio, video, dan fitur share screen.',
    ],
  },
  {
    id: 'expedition_test',
    category: 'Lainnya',
    title: 'Uji Coba Ongkir & Ekspedisi',
    route: '/admin/test-expedition',
    icon: 'local_shipping',
    duration: '01:50',
    videoUrl: '',
    summary: 'Alat uji coba integrasi API cek ongkos kirim ekspedisi (JNE, POS, TIKI, J&T).',
    steps: [
      'Pilih kecamatan asal dan kecamatan tujuan pengiriman.',
      'Masukkan berat paket dalam gram lalu klik Cek Ongkir untuk melihat respons kurir.',
    ],
  },
];

// Alias routes for admin pages
const ADMIN_ROUTE_ALIASES = {
  '/dashboard/event': 'events',
  '/admin/role-management': 'roles',
};

// Helper to match current route with ROUTE_TUTORIALS or ADMIN_VIDEO_TUTORIALS
export const getTutorialForRoute = (pathname, user) => {
  const admin = isAdminUser(user);

  // 1. Exact or prefix match in user/shared ROUTE_TUTORIALS (sorted longest-first so sub-paths match accurately)
  const matchedKey = Object.keys(ROUTE_TUTORIALS)
    .sort((a, b) => b.length - a.length)
    .find((key) => {
      const cfg = ROUTE_TUTORIALS[key];
      if (cfg.exact) return pathname === key || pathname === `${key}/`;
      if (key.endsWith('/')) return pathname.startsWith(key) && pathname.length > key.length;
      return pathname === key || pathname.startsWith(`${key}/`);
    });

  if (matchedKey) {
    const cfg = ROUTE_TUTORIALS[matchedKey];
    if (cfg.adminOnly && !admin) return null;
    return cfg;
  }

  // 2. Admin routes & aliases: strictly only for admins!
  if (admin) {
    const aliasId = Object.keys(ADMIN_ROUTE_ALIASES).find(
      (alias) => pathname === alias || pathname.startsWith(`${alias}/`)
    );

    const matchedAdminVideo = aliasId
      ? ADMIN_VIDEO_TUTORIALS.find((item) => item.id === ADMIN_ROUTE_ALIASES[aliasId])
      : ADMIN_VIDEO_TUTORIALS.slice()
          .sort((a, b) => b.route.length - a.route.length)
          .find((item) => pathname === item.route || pathname.startsWith(`${item.route}/`));

    if (matchedAdminVideo) {
      // Point directly at real elements on the admin page!
      const adminSteps = [
        {
          target: 'h1, h2',
          title: matchedAdminVideo.title,
          description: matchedAdminVideo.summary,
          icon: matchedAdminVideo.icon,
          optional: true,
        },
        {
          target: 'button:text("Tambah"), button:text("Buat"), a:text("Tambah"), a:text("Buat"), button:text("Kirim"), button:text("Simpan")',
          title: 'Tombol Aksi Utama',
          description: matchedAdminVideo.steps[0] || 'Gunakan tombol ini untuk memulai tindakan utama di menu ini.',
          icon: 'add_circle',
          optional: true,
        },
        {
          target: 'input[type="text"], input[type="search"], input[placeholder*="Cari"], select',
          title: 'Pencarian & Filter Data',
          description: matchedAdminVideo.steps[1] || 'Gunakan kolom pencarian atau filter ini untuk menemukan data dengan cepat.',
          icon: 'search',
          optional: true,
        },
        {
          target: 'table, form, .grid',
          title: 'Area Data & Pengelolaan',
          description: matchedAdminVideo.steps[2] || matchedAdminVideo.steps[1] || 'Kelola daftar data atau formulir pengaturan pada area ini.',
          icon: 'view_list',
          optional: true,
        },
      ];

      return {
        id: `admin_${matchedAdminVideo.id}`,
        title: `Panduan ${matchedAdminVideo.title}`,
        adminOnly: true,
        videoTutorial: matchedAdminVideo,
        steps: adminSteps,
      };
    }
  }

  return null;
};
