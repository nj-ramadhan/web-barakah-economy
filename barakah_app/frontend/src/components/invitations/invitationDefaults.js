// Defaults, dynamic token helpers, Google Fonts, built-in SVG ornaments, and starter block configs

export const GOOGLE_FONT_OPTIONS = [
    { key: 'Cormorant Garamond', label: 'Cormorant Garamond (Editorial Klasik)' },
    { key: 'Playfair Display', label: 'Playfair Display (Elegan & Mewah)' },
    { key: 'Cinzel', label: 'Cinzel (Royal Serif)' },
    { key: 'Marcellus', label: 'Marcellus (Klasik Romawi)' },
    { key: 'Bodoni Moda', label: 'Bodoni Moda (High Fashion Editorial)' },
    { key: 'Lora', label: 'Lora (Serif Hangat & Nyaman)' },
    { key: 'Great Vibes', label: 'Great Vibes (Kaligrafi Romantis)' },
    { key: 'Dancing Script', label: 'Dancing Script (Script Modern)' },
    { key: 'Alex Brush', label: 'Alex Brush (Kaligrafi Halus)' },
    { key: 'Sacramento', label: 'Sacramento (Tulisan Tangan Tipis)' },
    { key: 'Parisienne', label: 'Parisienne (Script Perancis Lembut)' },
    { key: 'Allura', label: 'Allura (Kaligrafi Klasik)' },
    { key: 'Pinyon Script', label: 'Pinyon Script (Kaligrafi Formal)' },
    { key: 'Tangerine', label: 'Tangerine (Kaligrafi Tinggi)' },
    { key: 'Amiri', label: 'Amiri (Klasik Islami / Arab)' },
    { key: 'Scheherazade New', label: 'Scheherazade New (Naskh Islami)' },
    { key: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans (Bersih & Modern)' },
    { key: 'Poppins', label: 'Poppins (Bulat & Ramah)' },
    { key: 'Montserrat', label: 'Montserrat (Geometris Elegan)' },
    { key: 'DM Sans', label: 'DM Sans (Bersih Editorial)' },
    { key: 'Quicksand', label: 'Quicksand (Lembut & Ringan)' },
    { key: 'Inter', label: 'Inter (Minimalis)' },
];

export const PHOTO_SHAPE_OPTIONS = [
    { key: 'arch', label: 'Kubah / Arch' },
    { key: 'arch-pointed', label: 'Kubah Islami Runcing' },
    { key: 'arch-bottom', label: 'Kubah Terbalik' },
    { key: 'oval', label: 'Oval Klasik' },
    { key: 'circle', label: 'Lingkaran' },
    { key: 'pill', label: 'Kapsul / Pill' },
    { key: 'hexagon', label: 'Hexagon Modern' },
    { key: 'diamond', label: 'Belah Ketupat' },
    { key: 'rounded', label: 'Kotak Lengkung' },
    { key: 'square', label: 'Kotak Tegas' },
];

export const THEME_PALETTE_PRESETS = [
    {
        name: 'Emerald Royal Gold',
        primaryColor: '#0F5132',
        secondaryColor: '#D4AF37',
        bgColor: '#FAF6EE',
        surfaceColor: '#FFFFFF',
        textColor: '#1E2923',
        mutedColor: '#5C6F63',
    },
    {
        name: 'Midnight Luxury',
        primaryColor: '#D4AF37',
        secondaryColor: '#F3DC9B',
        bgColor: '#0F172A',
        surfaceColor: '#1E293B',
        textColor: '#F8FAFC',
        mutedColor: '#CBD5E1',
    },
    {
        name: 'Dusty Rose Ivory',
        primaryColor: '#A94D62',
        secondaryColor: '#D6A4A4',
        bgColor: '#FFF7F8',
        surfaceColor: '#FFFFFF',
        textColor: '#3B2329',
        mutedColor: '#7D5C64',
    },
    {
        name: 'Sage Botanical',
        primaryColor: '#527359',
        secondaryColor: '#9EB9A2',
        bgColor: '#F4F8F4',
        surfaceColor: '#FFFFFF',
        textColor: '#253328',
        mutedColor: '#5F7163',
    },
    {
        name: 'Javanese Heritage',
        primaryColor: '#7A4B23',
        secondaryColor: '#C89B54',
        bgColor: '#F9F3E7',
        surfaceColor: '#FFFDF8',
        textColor: '#332214',
        mutedColor: '#755B43',
    },
    {
        name: 'Terracotta Rustic',
        primaryColor: '#B55B3D',
        secondaryColor: '#DF9B78',
        bgColor: '#FBF3EC',
        surfaceColor: '#FFFFFF',
        textColor: '#3B231A',
        mutedColor: '#7A5B4E',
    },
    {
        name: 'Ocean Pearl Navy',
        primaryColor: '#1E3A5F',
        secondaryColor: '#B59B6B',
        bgColor: '#F4F7FA',
        surfaceColor: '#FFFFFF',
        textColor: '#16253A',
        mutedColor: '#5A6D82',
    },
    {
        name: 'Minimalist Monochrome',
        primaryColor: '#18181B',
        secondaryColor: '#A1A1AA',
        bgColor: '#FAFAFA',
        surfaceColor: '#FFFFFF',
        textColor: '#18181B',
        mutedColor: '#63636B',
    },
];

export const LAYER_ANIMATION_OPTIONS = [
    { key: 'none', label: 'Tanpa Animasi' },
    { key: 'float', label: 'Melayang Halus (Float)' },
    { key: 'sway', label: 'Bergoyang Lembut (Bunga/Lentera)' },
    { key: 'pulse', label: 'Berkilau Pelan (Pulse)' },
    { key: 'fade-in', label: 'Muncul Halus (Fade In)' },
];

export const LAYER_FILTER_OPTIONS = [
    { key: 'none', label: 'Normal', css: '' },
    { key: 'warm', label: 'Hangat (Warm)', css: 'sepia(0.22) saturate(1.15)' },
    { key: 'vintage', label: 'Vintage Klasik', css: 'sepia(0.45) contrast(0.95) brightness(1.03)' },
    { key: 'bw', label: 'Hitam Putih', css: 'grayscale(1) contrast(1.08)' },
    { key: 'bright', label: 'Cerah Lembut', css: 'brightness(1.1) contrast(0.96)' },
    { key: 'vivid', label: 'Tajam & Kontras', css: 'contrast(1.16) saturate(1.2)' },
];

export const DYNAMIC_TOKENS = [
    { token: '{{couple_title}}', label: 'Nama Pasangan (Andi & Sari)' },
    { token: '{{groom_nickname}}', label: 'Panggilan Pria' },
    { token: '{{groom_full_name}}', label: 'Nama Lengkap Pria' },
    { token: '{{groom_parents}}', label: 'Orang Tua Pria' },
    { token: '{{bride_nickname}}', label: 'Panggilan Wanita' },
    { token: '{{bride_full_name}}', label: 'Nama Lengkap Wanita' },
    { token: '{{bride_parents}}', label: 'Orang Tua Wanita' },
    { token: '{{main_date_formatted}}', label: 'Tanggal Acara Utama' },
    { token: '{{guest_name}}', label: 'Nama Tamu (?to=...)' },
    { token: '{{opening_greeting}}', label: 'Salam Pembuka' },
    { token: '{{opening_text}}', label: 'Teks Pembuka' },
    { token: '{{quote_text}}', label: 'Kutipan Ayat / Doa' },
    { token: '{{quote_source}}', label: 'Sumber Kutipan' },
    { token: '{{closing_text}}', label: 'Teks Penutup' },
    { token: '{{turut_mengundang}}', label: 'Turut Mengundang' },
];

export const PHOTO_SLOT_OPTIONS = [
    { key: 'cover_photo', label: 'Foto Sampul (Cover)' },
    { key: 'hero_photo', label: 'Foto Utama (Hero)' },
    { key: 'groom_photo', label: 'Foto Mempelai Pria' },
    { key: 'bride_photo', label: 'Foto Mempelai Wanita' },
    { key: 'custom_photo_1', label: 'Foto Tambahan 1' },
    { key: 'custom_photo_2', label: 'Foto Tambahan 2' },
];

export const SECTION_LIBRARY = [
    { type: 'cover', label: 'Sampul Undangan', icon: 'menu_book', desc: 'Gatekeeper dengan tombol Buka Undangan & nama tamu' },
    { type: 'hero', label: 'Hero & Tanggal', icon: 'auto_awesome', desc: 'Header utama foto pasangan & tanggal acara' },
    { type: 'quote', label: 'Doa & Ayat Suci', icon: 'format_quote', desc: 'Kutipan ayat Al-Quran atau doa pernikahan' },
    { type: 'couple', label: 'Profil Mempelai', icon: 'favorite', desc: 'Foto, nama lengkap, orang tua, dan Instagram' },
    { type: 'countdown', label: 'Hitung Mundur', icon: 'timer', desc: 'Timer mundur Hari-H real-time' },
    { type: 'events', label: 'Rangkaian Acara', icon: 'event', desc: 'Akad, Resepsi, alamat, dan tombol Google Maps' },
    { type: 'story', label: 'Kisah Cinta', icon: 'timeline', desc: 'Linimasa perjalanan kisah cinta' },
    { type: 'gallery', label: 'Galeri Foto', icon: 'collections', desc: 'Kumpulan foto prewedding dengan lightbox' },
    { type: 'gift', label: 'Amplop Digital', icon: 'card_giftcard', desc: 'Nomor rekening / e-wallet dengan salin otomatis' },
    { type: 'rsvp', label: 'RSVP & Ucapan', icon: 'mark_chat_read', desc: 'Form konfirmasi kehadiran & buku tamu doa' },
    { type: 'closing', label: 'Penutup', icon: 'volunteer_activism', desc: 'Ucapan terima kasih & turut mengundang' },
    { type: 'custom_canvas', label: 'Kanvas Kosong Bebas', icon: 'dashboard_customize', desc: 'Blok bebas untuk drag & drop teks, gambar & ornamen' },
];

export const DEFAULT_CLIENT_DATA = {
    opening_greeting: "Assalamu'alaikum Warahmatullahi Wabarakatuh",
    opening_text: 'Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan acara pernikahan putra-putri kami:',
    quote_text: 'Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu isteri-isteri dari jenismu sendiri, supaya kamu cenderung dan merasa tenteram kepadanya, dan dijadikan-Nya di antaramu rasa kasih dan sayang.',
    quote_source: 'QS. Ar-Rum : 21',
    groom_nickname: 'Andi',
    groom_full_name: 'Andi Pratama, S.T.',
    groom_parents: 'Putra pertama dari Bapak H. Ahmad Fauzi & Ibu Hj. Siti Aminah',
    groom_instagram: '@andipratama',
    groom_photo: '',
    bride_nickname: 'Sari',
    bride_full_name: 'Sari Rahmawati, S.Pd.',
    bride_parents: 'Putri kedua dari Bapak Budi Santoso & Ibu Dewi Lestari',
    bride_instagram: '@sarirahma',
    bride_photo: '',
    cover_photo: '',
    hero_photo: '',
    music_url: '',
    music_title: 'Instrumental Romantis',
    main_event_datetime: '2026-12-20T09:00',
    events: [
        {
            title: 'Akad Nikah',
            date: '2026-12-20',
            time_start: '08:00 WIB',
            time_end: '10:00 WIB',
            venue: 'Masjid Agung Al-Azhar',
            address: 'Jl. Sisingamangaraja, Kebayoran Baru, Jakarta Selatan',
            maps_url: 'https://maps.google.com/?q=Masjid+Agung+Al-Azhar+Jakarta',
        },
        {
            title: 'Resepsi Pernikahan',
            date: '2026-12-20',
            time_start: '11:00 WIB',
            time_end: '14:00 WIB',
            venue: 'Gedung Serbaguna Harmoni',
            address: 'Jl. Jenderal Sudirman Kav. 45, Jakarta Selatan',
            maps_url: 'https://maps.google.com/?q=Jakarta+Selatan',
        },
    ],
    stories: [
        { year: '2022', title: 'Awal Pertemuan', description: 'Pertama kali dipertemukan dalam kegiatan sosial komunitas kampus.' },
        { year: '2024', title: 'Komitmen Bersama', description: 'Menjalin niat baik dan saling mengenalkan kedua keluarga besar.' },
        { year: '2026', title: 'Khidmat Menuju Halal', description: 'Memantapkan langkah menuju ikatan suci pernikahan.' },
    ],
    gallery: [],
    gifts: [
        { bank_name: 'Bank Syariah Indonesia (BSI)', account_number: '7123456789', account_holder: 'Andi Pratama' },
        { bank_name: 'Bank Mandiri', account_number: '1320098765432', account_holder: 'Sari Rahmawati' },
    ],
    gift_address: 'Jl. Melati Indah No. 12, Kebayoran Baru, Jakarta Selatan',
    closing_text: 'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir untuk memberikan doa restu.',
    turut_mengundang: 'Keluarga Besar Bapak H. Ahmad Fauzi & Keluarga Besar Bapak Budi Santoso',
    custom_photos: {},
};

const svgUri = (svg) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

export const BUILTIN_ORNAMENTS = [
    {
        id: 'orn-floral-gold',
        name: 'Sudut Floral Emas',
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180" fill="none"><path d="M10 170 C15 90, 60 25, 170 12" stroke="#B08D57" stroke-width="2" stroke-opacity="0.7"/><path d="M22 145 C42 115, 78 90, 115 72" stroke="#B08D57" stroke-width="1.3" stroke-opacity="0.45"/><ellipse cx="52" cy="68" rx="16" ry="7" transform="rotate(-35 52 68)" fill="#E6D5B8" fill-opacity="0.75"/><ellipse cx="88" cy="40" rx="15" ry="6" transform="rotate(-15 88 40)" fill="#E6D5B8" fill-opacity="0.75"/><ellipse cx="32" cy="108" rx="14" ry="6" transform="rotate(-62 32 108)" fill="#E6D5B8" fill-opacity="0.7"/><circle cx="40" cy="44" r="10" fill="#B08D57" fill-opacity="0.25"/><circle cx="40" cy="44" r="4" fill="#B08D57" fill-opacity="0.8"/></svg>`),
    },
    {
        id: 'orn-floral-rose',
        name: 'Sudut Bunga Rose',
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180" fill="none"><path d="M14 166 C20 82, 74 28, 166 14" stroke="#B55264" stroke-width="1.8" stroke-opacity="0.65"/><circle cx="42" cy="48" r="14" fill="#F3CBD3" fill-opacity="0.85"/><circle cx="42" cy="48" r="6" fill="#B55264" fill-opacity="0.65"/><ellipse cx="78" cy="36" rx="15" ry="6" transform="rotate(-20 78 36)" fill="#A3C1AD" fill-opacity="0.65"/><ellipse cx="32" cy="86" rx="14" ry="6" transform="rotate(-65 32 86)" fill="#A3C1AD" fill-opacity="0.65"/></svg>`),
    },
    {
        id: 'orn-divider-diamond',
        name: 'Garis Hias Diamond',
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 64" fill="none"><path d="M20 32 H115 M205 32 H300" stroke="#B08D57" stroke-width="1.3" stroke-opacity="0.7"/><path d="M160 8 L182 32 L160 56 L138 32 Z" stroke="#B08D57" stroke-width="1.5" fill="#B08D57" fill-opacity="0.14"/><circle cx="160" cy="32" r="7" fill="#B08D57" fill-opacity="0.8"/></svg>`),
    },
    {
        id: 'orn-arch-frame',
        name: 'Bingkai Kubah Emas',
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 320" fill="none"><path d="M16 308 V120 C16 58 62 14 120 14 C178 14 224 58 224 120 V308 Z" stroke="#D4AF37" stroke-width="2.2"/><path d="M26 298 V122 C26 67 68 24 120 24 C172 24 214 67 214 122 V298 Z" stroke="#D4AF37" stroke-width="1" stroke-dasharray="4 4"/></svg>`),
    },
    {
        id: 'orn-bismillah-badge',
        name: 'Ornamen Islami Bintang',
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 140" fill="none"><rect x="28" y="28" width="84" height="84" stroke="#D4AF37" stroke-width="1.5" fill="#D4AF37" fill-opacity="0.08"/><rect x="28" y="28" width="84" height="84" transform="rotate(45 70 70)" stroke="#D4AF37" stroke-width="1.5" fill="#D4AF37" fill-opacity="0.08"/><circle cx="70" cy="70" r="22" stroke="#D4AF37" stroke-width="1.2"/></svg>`),
    },
];

export const formatIndonesianDate = (dateStr) => {
    if (!dateStr) return 'Minggu, 20 Desember 2026';
    try {
        const d = new Date(dateStr);
        if (Number.isNaN(d.getTime())) return dateStr;
        return d.toLocaleDateString('id-ID', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        });
    } catch {
        return dateStr;
    }
};

export const resolveTokens = (text, clientData = {}, guestName = 'Tamu Undangan') => {
    if (!text) return '';
    const cd = { ...DEFAULT_CLIENT_DATA, ...clientData };
    const coupleTitle = `${cd.groom_nickname || 'Mempelai Pria'} & ${cd.bride_nickname || 'Mempelai Wanita'}`;
    const mainDate = formatIndonesianDate(cd.main_event_datetime || cd.events?.[0]?.date);
    const replacements = {
        '{{couple_title}}': coupleTitle,
        '{{groom_nickname}}': cd.groom_nickname || '',
        '{{groom_full_name}}': cd.groom_full_name || '',
        '{{groom_parents}}': cd.groom_parents || '',
        '{{bride_nickname}}': cd.bride_nickname || '',
        '{{bride_full_name}}': cd.bride_full_name || '',
        '{{bride_parents}}': cd.bride_parents || '',
        '{{main_date_formatted}}': mainDate,
        '{{guest_name}}': guestName || 'Tamu Undangan',
        '{{opening_greeting}}': cd.opening_greeting || '',
        '{{opening_text}}': cd.opening_text || '',
        '{{quote_text}}': cd.quote_text || '',
        '{{quote_source}}': cd.quote_source || '',
        '{{closing_text}}': cd.closing_text || '',
        '{{turut_mengundang}}': cd.turut_mengundang || '',
    };
    let out = String(text);
    Object.entries(replacements).forEach(([k, v]) => {
        out = out.split(k).join(v);
    });
    return out;
};

export const getPhotoShapeStyle = (shape) => {
    switch (shape) {
        case 'arch':
            return { borderRadius: '9999px 9999px 18px 18px' };
        case 'arch-pointed':
            return { borderRadius: '50% 50% 14px 14px / 38% 38% 14px 14px', clipPath: 'polygon(50% 0%, 88% 16%, 100% 42%, 100% 100%, 0% 100%, 0% 42%, 12% 16%)' };
        case 'arch-bottom':
            return { borderRadius: '18px 18px 9999px 9999px' };
        case 'oval':
            return { borderRadius: '50% / 42%' };
        case 'circle':
            return { borderRadius: '9999px' };
        case 'pill':
            return { borderRadius: '9999px' };
        case 'hexagon':
            return { borderRadius: '0px', clipPath: 'polygon(50% 0%, 95% 25%, 95% 75%, 50% 100%, 5% 75%, 5% 25%)' };
        case 'diamond':
            return { borderRadius: '0px', clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)' };
        case 'rounded':
            return { borderRadius: '22px' };
        case 'square':
        default:
            return { borderRadius: '6px' };
    }
};

export const createEmptySection = (type = 'custom_canvas') => {
    const meta = SECTION_LIBRARY.find((s) => s.type === type) || SECTION_LIBRARY[SECTION_LIBRARY.length - 1];
    return {
        id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type,
        label: meta.label,
        visible: true,
        minHeight: type === 'custom_canvas' ? 380 : 340,
        paddingY: 44,
        bgColor: '',
        bgImage: '',
        bgOverlay: 0.2,
        textColor: '',
        align: 'center',
        animation: 'fade-up',
        config: {
            sectionTitle: meta.label,
            eyebrow: type === 'cover' ? 'THE WEDDING OF' : '',
            buttonText: type === 'cover' ? 'Buka Undangan' : type === 'events' ? 'Buka Google Maps' : '',
            photoShape: 'arch',
            showGuestName: true,
        },
        layers: [],
    };
};

export const createDefaultLayer = (type = 'text', extra = {}) => {
    const id = `lyr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    if (type === 'image') {
        return {
            id,
            type: 'image',
            name: extra.name || 'Ornamen / Gambar',
            x: extra.x ?? 25,
            y: extra.y ?? 12,
            w: extra.w ?? 40,
            h: extra.h ?? 22,
            rotation: 0,
            opacity: 1,
            zIndex: 20,
            src: extra.src || BUILTIN_ORNAMENTS[0].src,
            style: { objectFit: 'contain', borderRadius: 0 },
        };
    }
    if (type === 'photo_slot') {
        return {
            id,
            type: 'photo_slot',
            name: extra.name || 'Slot Foto Klien',
            x: extra.x ?? 22,
            y: extra.y ?? 18,
            w: extra.w ?? 56,
            h: extra.h ?? 42,
            rotation: 0,
            opacity: 1,
            zIndex: 15,
            slotKey: extra.slotKey || 'hero_photo',
            photoShape: extra.photoShape || 'arch',
            style: { borderWidth: 3, borderColor: '#D4AF37' },
        };
    }
    if (type === 'shape') {
        return {
            id,
            type: 'shape',
            name: extra.name || 'Kotak Dekoratif',
            x: extra.x ?? 10,
            y: extra.y ?? 15,
            w: extra.w ?? 80,
            h: extra.h ?? 70,
            rotation: 0,
            opacity: 0.9,
            zIndex: 5,
            style: {
                bgColor: 'rgba(255,255,255,0.12)',
                borderColor: '#D4AF37',
                borderWidth: 1,
                borderRadius: 20,
            },
        };
    }
    if (type === 'divider') {
        return {
            id,
            type: 'divider',
            name: extra.name || 'Garis Pemisah',
            x: extra.x ?? 15,
            y: extra.y ?? 50,
            w: extra.w ?? 70,
            h: extra.h ?? 3,
            rotation: 0,
            opacity: 1,
            zIndex: 18,
            style: {
                lineColor: '#D4AF37',
                lineWidth: 2,
                lineStyle: 'solid', // 'solid' | 'dashed' | 'dotted' | 'double'
                withDiamond: true,
            },
        };
    }
    if (type === 'button') {
        return {
            id,
            type: 'button',
            name: extra.name || 'Tombol Aksi',
            x: extra.x ?? 24,
            y: extra.y ?? 75,
            w: extra.w ?? 52,
            h: extra.h ?? 11,
            rotation: 0,
            opacity: 1,
            zIndex: 25,
            text: extra.text || 'Buka Undangan',
            action: extra.action || 'open_invitation',
            url: extra.url || '',
            style: {
                bgColor: '#B08D57',
                textColor: '#FFFFFF',
                borderRadius: 999,
                fontSize: 13,
                fontWeight: '600',
            },
        };
    }
    return {
        id,
        type: 'text',
        name: extra.name || 'Teks Bebas / Token',
        x: extra.x ?? 10,
        y: extra.y ?? 20,
        w: extra.w ?? 80,
        h: extra.h ?? 14,
        rotation: 0,
        opacity: 1,
        zIndex: 22,
        text: extra.text || '{{couple_title}}',
        style: {
            fontFamily: 'script',
            fontSize: 28,
            fontWeight: '600',
            color: '',
            textAlign: 'center',
            letterSpacing: 0,
            lineHeight: 1.25,
        },
    };
};

const safeDecode = (str) => {
    try {
        return decodeURIComponent(str);
    } catch {
        return str;
    }
};

const normalizeGuestDisplay = (raw, treatHyphenAsSpace = false) => {
    if (!raw) return '';
    let out = safeDecode(String(raw)).replace(/\+/g, ' ').replace(/_/g, ' ').trim();
    if (treatHyphenAsSpace && !out.includes(' ') && out.includes('-')) {
        out = out.replace(/-/g, ' ');
    }
    return out.replace(/\s+/g, ' ').trim();
};

/**
 * Parse slug and guest name from flexible invitation URL formats:
 * - /undangan/CODE/slug?to=Bapak+Ahmad+%26+Ibu
 * - /undangan/CODE/slug?to=Bapak Ahmad & Keluarga  (unencoded &)
 * - /undangan/CODE/slug&Bapak-Ahmad-dan-Ibu
 * - /undangan/CODE/slug&Bapak Ahmad & Ibu
 * - /undangan/CODE/slug/Bapak-Ahmad-dan-Ibu
 * - /undangan/CODE/slug?Bapak+Ahmad
 */
export const parseInvitationSlugAndGuest = (rawSlug = '', guestSlugParam = '', rawSearch = '') => {
    const slugStr = String(rawSlug || '');
    const ampIdx = slugStr.indexOf('&');
    const cleanSlug = ampIdx >= 0 ? slugStr.slice(0, ampIdx) : slugStr;
    const afterAmpInSlug = ampIdx >= 0 ? slugStr.slice(ampIdx + 1) : '';

    // 1. Check query string (?to=..., ?kepada=..., ?guest=..., or bare ?Nama)
    const searchBody = String(rawSearch || '').replace(/^\?/, '');
    if (searchBody) {
        const keyMatch = searchBody.match(/(?:^|&)(?:to|kepada|guest|u)=/i);
        if (keyMatch) {
            const startPos = keyMatch.index + keyMatch[0].length;
            let val = searchBody.slice(startPos);
            // Only cut off at known tracking/system parameters so unencoded "& Keluarga" stays intact
            const knownParamCut = val.search(/&(?:fbclid|gclid|utm_[a-z_]+|preview|share|ref)=/i);
            if (knownParamCut >= 0) {
                val = val.slice(0, knownParamCut);
            }
            const parsed = normalizeGuestDisplay(val, !val.includes(' ') && !val.includes('+') && !val.includes('%20'));
            if (parsed) return { cleanSlug, guestName: parsed };
        } else if (!searchBody.includes('=')) {
            const parsed = normalizeGuestDisplay(searchBody, true);
            if (parsed) return { cleanSlug, guestName: parsed };
        }
    }

    // 2. Check & suffix directly after slug (/undangan/CODE/slug&Nama_Tamu)
    if (afterAmpInSlug) {
        const stripped = afterAmpInSlug.replace(/^(?:to|kepada|guest|u)=/i, '');
        const parsed = normalizeGuestDisplay(stripped, true);
        if (parsed) return { cleanSlug, guestName: parsed };
    }

    // 3. Check 4th path segment (/undangan/CODE/slug/Nama-Tamu)
    if (guestSlugParam) {
        const parsed = normalizeGuestDisplay(guestSlugParam, true);
        if (parsed) return { cleanSlug, guestName: parsed };
    }

    return { cleanSlug, guestName: 'Tamu Undangan' };
};

export const buildGuestInvitationUrl = (origin, uniqueCode, cleanSlug, guestName = '', format = 'query') => {
    const base = `${origin}/undangan/${uniqueCode}/${cleanSlug}`;
    const trimmed = String(guestName || '').trim();
    if (!trimmed) return base;
    if (format === 'amp') {
        const formatted = trimmed.replace(/\s+/g, '-');
        return `${base}&${encodeURIComponent(formatted).replace(/%26/g, '&').replace(/%20/g, '-')}`;
    }
    if (format === 'path') {
        const formatted = trimmed.replace(/\s+/g, '-');
        return `${base}/${encodeURIComponent(formatted).replace(/%26/g, '&')}`;
    }
    return `${base}?to=${encodeURIComponent(trimmed)}`;
};
