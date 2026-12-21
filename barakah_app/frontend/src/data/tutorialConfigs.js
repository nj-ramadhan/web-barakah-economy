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

// 4. Per-Menu Route Tutorials (Step-by-step usage guide for EVERY menu)
export const ROUTE_TUTORIALS = {
  '/profile': {
    id: 'profile',
    title: 'Panduan Halaman Profil',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Langkah 1: Ringkasan Akun & Biodata',
        description:
          'Di halaman ini Anda bisa melihat foto profil, status keanggotaan, dan kelengkapan biodata Anda di Barakah Economy.',
        icon: 'account_circle',
      },
      {
        target: 'a[href*="/profile/edit"]',
        title: 'Langkah 2: Edit Profil',
        description:
          'Klik tombol Edit Profil jika ingin memperbarui nomor WhatsApp, alamat lengkap, data pendidikan, atau pekerjaan.',
        icon: 'edit',
        optional: true,
      },
      {
        target: 'a[href="/dashboard"]',
        title: 'Langkah 3: Masuk ke Dashboard',
        description:
          'Klik tombol Dashboard untuk mengakses saldo BAE, pengelolaan produk, event, ZIS, dan menu bisnis Anda.',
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
        target: null,
        title: 'Langkah 1: Pilih atau Tambah Blok',
        description:
          'Tambahkan blok Hero, Produk, Testimoni, FAQ, atau Tombol CTA sesuai kebutuhan halaman promosi Anda.',
        icon: 'view_quilt',
      },
      {
        target: null,
        title: 'Langkah 2: Atur Teks, Gambar & Warna',
        description:
          'Klik bagian yang ingin diubah untuk mengganti teks, mengunggah gambar, atau menyesuaikan warna dan tata letak.',
        icon: 'palette',
      },
      {
        target: null,
        title: 'Langkah 3: Simpan & Bagikan Link',
        description:
          'Klik Simpan/Publikasikan, lalu salin link landing page Anda untuk dibagikan ke WhatsApp atau media sosial.',
        icon: 'share',
      },
    ],
  },
  '/dashboard/landing-pages': {
    id: 'landing_pages',
    title: 'Panduan Landing Page Builder',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Langkah 1: Kelola Daftar Landing Page',
        description:
          'Halaman ini menampilkan seluruh landing page yang sudah Anda buat beserta kuota slot yang tersedia.',
        icon: 'web',
      },
      {
        target: 'button, a[href*="builder"]',
        title: 'Langkah 2: Buat Halaman Baru',
        description:
          'Klik tombol Buat Landing Page untuk merancang halaman promosi produk, jasa, atau event tanpa perlu coding.',
        icon: 'add_circle',
        optional: true,
      },
      {
        target: null,
        title: 'Langkah 3: Edit, Preview & Salin Link',
        description:
          'Anda bisa mengedit ulang halaman kapan saja, melihat pratinjau tampilan HP/Desktop, dan menyalin URL publiknya.',
        icon: 'link',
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
        title: 'Langkah 1: Tambah Produk Digital',
        description:
          'Klik tombol Tambah Produk untuk mengunggah e-book, template, software, atau file digital yang ingin Anda jual.',
        icon: 'add_box',
      },
      {
        target: null,
        title: 'Langkah 2: Atur Harga & Deskripsi',
        description:
          'Lengkapi judul, thumbnail menarik, deskripsi manfaat produk, dan tentukan harga jualnya.',
        icon: 'sell',
      },
      {
        target: null,
        title: 'Langkah 3: Penjualan Otomatis',
        description:
          'Saat pembeli membayar dan terverifikasi, file produk otomatis terbuka untuk pembeli dan saldo masuk ke Saldo BAE Anda.',
        icon: 'payments',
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
        title: 'Langkah 1: Buat Kelas Baru',
        description:
          'Klik Tambah E-Course untuk membuat kelas online baru, isi judul, kategori, harga, dan poster kelas.',
        icon: 'school',
      },
      {
        target: null,
        title: 'Langkah 2: Susun Bab & Materi Video',
        description:
          'Masuk ke menu Materi pada kelas yang dibuat untuk menambahkan modul video pembelajaran, PDF, atau kuis.',
        icon: 'video_library',
      },
      {
        target: null,
        title: 'Langkah 3: Pantau Progres Peserta',
        description:
          'Gunakan tombol Progres untuk melihat siapa saja peserta yang bergabung dan sejauh mana mereka menyelesaikan materi.',
        icon: 'insights',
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
        title: 'Langkah 1: Identitas & Tampilan Toko',
        description:
          'Isi nama toko, bio/deskripsi singkat, serta unggah foto profil dan banner toko agar terlihat profesional.',
        icon: 'storefront',
      },
      {
        target: null,
        title: 'Langkah 2: Lokasi & Kurir Pengiriman',
        description:
          'Pastikan alamat asal pengiriman dan kurir yang didukung sudah aktif agar ongkos kirim dapat dihitung otomatis saat checkout.',
        icon: 'local_shipping',
      },
      {
        target: null,
        title: 'Langkah 3: Simpan Pengaturan',
        description:
          'Klik Simpan Pengaturan dan cek pratinjau toko Anda melalui menu Lihat Toko di Dashboard.',
        icon: 'save',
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
        title: 'Langkah 1: Buat Pengajuan Charity',
        description:
          'Klik Ajukan Program untuk membuat kampanye penggalangan dana sosial, kemanusiaan, atau dakwah.',
        icon: 'campaign',
      },
      {
        target: null,
        title: 'Langkah 2: Lengkapi Target & Proposal',
        description:
          'Masukkan target dana, batas waktu, foto kampanye, serta penjelasan tujuan penyaluran dana secara transparan.',
        icon: 'description',
      },
      {
        target: null,
        title: 'Langkah 3: Tunggu Persetujuan Admin',
        description:
          'Setelah diajukan, tim admin akan meninjau program Anda. Jika disetujui, kampanye langsung tayang di halaman Charity.',
        icon: 'verified',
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
        title: 'Langkah 1: Daftarkan Layanan Jasa',
        description:
          'Klik Tambah Jasa untuk menawarkan keahlian Anda seperti desain, konsultasi, pemrograman, atau jasa lainnya.',
        icon: 'handyman',
      },
      {
        target: null,
        title: 'Langkah 2: Atur Paket Harga & Portofolio',
        description:
          'Cantumkan estimasi harga, lama pengerjaan, dan gambar portofolio agar calon klien yakin memilih jasa Anda.',
        icon: 'work',
      },
      {
        target: null,
        title: 'Langkah 3: Kelola Pesanan Masuk',
        description:
          'Pantau status persetujuan admin dan layani klien yang memesan jasa Anda melalui fitur chat.',
        icon: 'chat',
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
        title: 'Langkah 1: Tulis Judul & Kategori',
        description:
          'Masukkan judul artikel yang menarik dan pilih kategori pembahasan yang sesuai.',
        icon: 'title',
      },
      {
        target: null,
        title: 'Langkah 2: Susun Isi dengan Editor',
        description:
          'Gunakan editor teks untuk menulis isi artikel, menyisipkan gambar pendukung, tautan, dan format paragraf yang rapi.',
        icon: 'edit_note',
      },
      {
        target: null,
        title: 'Langkah 3: Simpan / Publikasikan',
        description:
          'Unggah gambar sampul lalu klik Simpan/Terbitkan agar artikel Anda dapat dibaca oleh seluruh anggota komunitas.',
        icon: 'publish',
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
        title: 'Langkah 1: Ajukan Event Baru',
        description:
          'Klik Ajukan Event untuk membuat acara kajian, seminar, workshop, atau kegiatan komunitas.',
        icon: 'add_circle',
      },
      {
        target: null,
        title: 'Langkah 2: Edit Detail & Thumbnail',
        description:
          'Anda bisa mengedit jadwal, lokasi/link online, form pendaftaran, harga tiket, serta mengganti poster thumbnail kapan saja.',
        icon: 'edit',
      },
      {
        target: null,
        title: 'Langkah 3: Kelola Peserta & Scan QR',
        description:
          'Buka halaman Peserta untuk memverifikasi pendaftar, export data, dan gunakan Scan QR untuk absensi kehadiran saat acara berlangsung.',
        icon: 'qr_code_scanner',
      },
    ],
  },
  '/event/ajukan': {
    id: 'event_submission',
    title: 'Panduan Pengajuan & Edit Event',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Langkah 1: Informasi Dasar Event',
        description:
          'Isi judul event, kategori, tanggal mulai & selesai, serta lokasi (atau centang Online jika melalui Zoom/GMeet).',
        icon: 'event',
      },
      {
        target: null,
        title: 'Langkah 2: Atur HTM & Form Pendaftaran',
        description:
          'Tentukan apakah event Gratis atau Berbayar, lalu susun kolom formulir yang wajib diisi peserta saat mendaftar.',
        icon: 'list_alt',
      },
      {
        target: null,
        title: 'Langkah 3: Upload Poster Thumbnail (16:9)',
        description:
          'Pilih dan potong gambar poster event dengan rapi, lalu klik Simpan/Ajukan Event.',
        icon: 'image',
      },
    ],
  },
  '/event/edit': {
    id: 'event_edit',
    title: 'Panduan Edit Event',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Langkah 1: Perbarui Data Event',
        description:
          'Ubah judul, deskripsi, jadwal, atau kapasitas peserta sesuai kebutuhan terbaru.',
        icon: 'edit',
      },
      {
        target: null,
        title: 'Langkah 2: Ganti Poster / Galeri',
        description:
          'Klik Pilih & Potong Foto Poster jika ingin mengganti thumbnail event, atau tambahkan foto dokumentasi/galeri.',
        icon: 'image',
      },
      {
        target: null,
        title: 'Langkah 3: Simpan Perubahan',
        description:
          'Scroll ke bagian paling bawah lalu klik Simpan Perubahan agar data terbaru langsung tampil.',
        icon: 'save',
      },
    ],
  },
  '/dashboard/event/submissions': {
    id: 'event_submissions',
    title: 'Panduan Data Peserta Event',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Langkah 1: Cek Daftar Pendaftar',
        description:
          'Lihat seluruh peserta yang mendaftar beserta status pembayaran dan data formulir yang mereka isi.',
        icon: 'groups',
      },
      {
        target: null,
        title: 'Langkah 2: Verifikasi & Input Manual',
        description:
          'Setujui pendaftaran yang sudah membayar atau tambahkan peserta secara manual (OTS) jika diperlukan.',
        icon: 'fact_check',
      },
      {
        target: null,
        title: 'Langkah 3: Export & Broadcast',
        description:
          'Unduh rekap peserta dalam format Excel/CSV atau kirim pengingat acara kepada peserta.',
        icon: 'download',
      },
    ],
  },
  '/dashboard/event/scan': {
    id: 'event_scan',
    title: 'Panduan Scan QR Absensi Event',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Langkah 1: Izinkan Akses Kamera',
        description:
          'Pastikan browser diizinkan mengakses kamera perangkat untuk memindai QR Code tiket peserta.',
        icon: 'photo_camera',
      },
      {
        target: null,
        title: 'Langkah 2: Arahkan ke QR Peserta',
        description:
          'Arahkan kamera ke QR Code peserta. Sistem otomatis memverifikasi tiket dan mencatat kehadiran peserta.',
        icon: 'qr_code_scanner',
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
        title: 'Langkah 1: Tambah Data Usaha',
        description:
          'Klik Tambah Usaha untuk mendaftarkan bisnis atau UMKM yang Anda jalankan ke direktori partner BAE.',
        icon: 'handshake',
      },
      {
        target: null,
        title: 'Langkah 2: Lengkapi Profil Usaha',
        description:
          'Isi nama usaha, bidang industri, alamat, omzet/skala usaha, serta akun media sosial atau website usaha.',
        icon: 'store',
      },
      {
        target: null,
        title: 'Langkah 3: Simpan & Perbarui Berkala',
        description:
          'Simpan data agar tim BAE dapat menghubungkan usaha Anda dengan peluang kolaborasi dan jaringan anggota.',
        icon: 'check_circle',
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
        title: 'Langkah 1: Pilih Pos ZIS & Nominal',
        description:
          'Pilih kategori Zakat, Infaq, atau Sedekah yang ingin Anda tunaikan dan masukkan nominal setorannya.',
        icon: 'payments',
      },
      {
        target: null,
        title: 'Langkah 2: Transfer ke Rekening Resmi',
        description:
          'Lakukan transfer ke rekening tujuan yang ditampilkan, lalu unggah bukti transfer sebagai konfirmasi.',
        icon: 'upload_file',
      },
      {
        target: null,
        title: 'Langkah 3: Pantau Riwayat & Verifikasi',
        description:
          'Lihat status setoran Anda di halaman Riwayat ZIS hingga diverifikasi oleh admin.',
        icon: 'history',
      },
    ],
  },
  '/dashboard/zis/history': {
    id: 'zis_history',
    title: 'Panduan Riwayat ZIS',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Langkah 1: Cek Status Setoran',
        description:
          'Pantau seluruh riwayat setoran Zakat, Infaq, dan Sedekah Anda beserta status verifikasinya (Pending / Terverifikasi).',
        icon: 'history',
      },
      {
        target: null,
        title: 'Langkah 2: Setor Lagi',
        description:
          'Klik tombol Tambah Setoran jika ingin melaporkan setoran ZIS bulan berikutnya.',
        icon: 'add_circle',
      },
    ],
  },
  '/dashboard/sinergy/seller/orders': {
    id: 'sinergy_seller_orders',
    title: 'Panduan Pesanan Toko',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Langkah 1: Cek Pesanan Masuk',
        description:
          'Lihat daftar pesanan produk fisik dari pembeli yang telah terverifikasi pembayarannya.',
        icon: 'receipt_long',
      },
      {
        target: null,
        title: 'Langkah 2: Proses & Input Resi',
        description:
          'Kemas barang pesanan, kirim melalui kurir yang dipilih pembeli, lalu masukkan nomor resi pengiriman.',
        icon: 'local_shipping',
      },
      {
        target: null,
        title: 'Langkah 3: Dana Masuk ke Saldo',
        description:
          'Setelah pesanan selesai diterima pembeli, dana penjualan otomatis masuk ke saldo tersedia Anda.',
        icon: 'account_balance_wallet',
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
        title: 'Langkah 1: Tambah Produk Fisik',
        description:
          'Klik Tambah Produk untuk menjual barang fisik. Lengkapi foto, berat (gram), stok, variasi, dan harga.',
        icon: 'inventory',
      },
      {
        target: null,
        title: 'Langkah 2: Pantau Pesanan Masuk',
        description:
          'Jika ada notifikasi pesanan baru, buka menu Pesanan Toko untuk memproses pengiriman dan menginput resi.',
        icon: 'local_shipping',
      },
      {
        target: null,
        title: 'Langkah 3: Perbarui Stok Berkala',
        description:
          'Selalu perbarui jumlah stok dan harga produk Anda agar pembeli mendapatkan informasi yang akurat.',
        icon: 'edit',
      },
    ],
  },
  '/chat': {
    id: 'chat',
    title: 'Panduan Chat & Konsultasi',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Langkah 1: Pilih Konsultan atau Percakapan',
        description:
          'Mulai sesi konsultasi baru dengan pakar sesuai kategori, atau lanjutkan percakapan yang sudah ada.',
        icon: 'chat',
      },
      {
        target: null,
        title: 'Langkah 2: Kirim Pesan Real-Time',
        description:
          'Tulis pertanyaan atau lampirkan informasi yang ingin didiskusikan dan dapatkan respons langsung.',
        icon: 'send',
      },
    ],
  },
  '/charity': {
    id: 'charity_public',
    title: 'Panduan Program Charity',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Langkah 1: Pilih Program Kebaikan',
        description:
          'Telusuri daftar program sosial dan kemanusiaan yang sedang aktif membutuhkan dukungan.',
        icon: 'volunteer_activism',
      },
      {
        target: null,
        title: 'Langkah 2: Salurkan Donasi',
        description:
          'Buka detail program, klik Donasi Sekarang, pilih nominal, dan selesaikan pembayaran sesuai instruksi.',
        icon: 'payments',
      },
    ],
  },
  '/store': {
    id: 'store_public',
    title: 'Panduan Toko Sinergy',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Langkah 1: Jelajahi Produk Komunitas',
        description:
          'Cari dan pilih produk fisik berkualitas dari para pelaku usaha anggota Barakah Economy.',
        icon: 'storefront',
      },
      {
        target: null,
        title: 'Langkah 2: Masukkan Keranjang & Checkout',
        description:
          'Tambahkan produk ke keranjang, pilih alamat & kurir pengiriman, lalu lakukan pembayaran.',
        icon: 'shopping_cart',
      },
    ],
  },
  '/jasa': {
    id: 'jasa_public',
    title: 'Panduan Layanan Jasa',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Langkah 1: Cari Layanan Keahlian',
        description:
          'Temukan penyedia jasa profesional dari komunitas BAE sesuai kebutuhan Anda.',
        icon: 'handyman',
      },
      {
        target: null,
        title: 'Langkah 2: Hubungi & Pesan Jasa',
        description:
          'Buka detail jasa untuk melihat portofolio dan tarif, lalu hubungi penyedia jasa untuk memulai kerja sama.',
        icon: 'chat',
      },
    ],
  },
  '/academy/ecourse': {
    id: 'academy_public',
    title: 'Panduan E-Course Academy',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Langkah 1: Pilih Kelas Pembelajaran',
        description:
          'Jelajahi berbagai kelas online untuk meningkatkan keterampilan bisnis, teknologi, dan syariah.',
        icon: 'school',
      },
      {
        target: null,
        title: 'Langkah 2: Daftar & Pelajari Materi',
        description:
          'Klik Gabung Kelas, selesaikan pendaftaran, lalu akses seluruh modul video pembelajaran kapan saja.',
        icon: 'play_circle',
      },
    ],
  },
  '/articles': {
    id: 'articles_public',
    title: 'Panduan Artikel Komunitas',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Langkah 1: Baca Artikel Terbaru',
        description:
          'Temukan wawasan bisnis, ekonomi syariah, dan berita komunitas dari penulis Barakah Economy.',
        icon: 'article',
      },
      {
        target: null,
        title: 'Langkah 2: Simpan atau Bagikan',
        description:
          'Buka artikel untuk membaca lengkap dan bagikan tautannya ke rekan atau media sosial Anda.',
        icon: 'share',
      },
    ],
  },
  '/digital-products': {
    id: 'digital_products_public',
    title: 'Panduan Produk Digital',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Langkah 1: Pilih Produk Digital',
        description:
          'Cari e-book, template, atau perangkat digital yang Anda butuhkan.',
        icon: 'inventory_2',
      },
      {
        target: null,
        title: 'Langkah 2: Beli & Unduh Instan',
        description:
          'Selesaikan pembayaran dan dapatkan akses unduhan file produk digital secara langsung.',
        icon: 'download',
      },
    ],
  },
  '/event': {
    id: 'event_public',
    title: 'Panduan Event Barakah',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Langkah 1: Temukan Event Menarik',
        description:
          'Lihat jadwal kajian, seminar, dan kegiatan komunitas yang akan datang atau sedang berlangsung.',
        icon: 'celebration',
      },
      {
        target: null,
        title: 'Langkah 2: Daftar & Simpan Tiket QR',
        description:
          'Buka detail event, isi formulir pendaftaran, dan simpan QR Code tiket Anda untuk absensi kehadiran.',
        icon: 'qr_code',
      },
    ],
  },
  '/forum': {
    id: 'forum_public',
    title: 'Panduan Forum Diskusi',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Langkah 1: Jelajahi Topik Diskusi',
        description:
          'Lihat pertanyaan, sharing pengalaman bisnis, dan diskusi hangat antar anggota komunitas.',
        icon: 'forum',
      },
      {
        target: null,
        title: 'Langkah 2: Buat Topik atau Beri Komentar',
        description:
          'Klik Buat Diskusi untuk bertanya/berbagi, atau buka thread yang ada untuk memberikan tanggapan.',
        icon: 'add_comment',
      },
    ],
  },
  '/kegiatan': {
    id: 'kegiatan_public',
    title: 'Panduan Kegiatan Kami',
    adminOnly: false,
    steps: [
      {
        target: null,
        title: 'Langkah 1: Dokumentasi Kegiatan BAE',
        description:
          'Lihat rekap berita, galeri foto, dan laporan kegiatan komunitas Barakah Economy yang telah terlaksana.',
        icon: 'event_note',
      },
      {
        target: null,
        title: 'Langkah 2: Baca Detail & Beri Apresiasi',
        description:
          'Klik kartu kegiatan untuk membaca laporan lengkapnya, memberikan suka, atau membagikan ke media sosial.',
        icon: 'favorite',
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
    .find((key) => pathname === key || pathname.startsWith(`${key}/`));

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
