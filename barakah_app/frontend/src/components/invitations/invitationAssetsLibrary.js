// Rich self-contained vector ornaments, Islamic calligraphy, frames, dividers, and background textures

const svgUri = (svg) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

export const STUDIO_ASSET_CATEGORIES = [
    { key: 'all', label: 'Semua' },
    { key: 'floral', label: 'Bunga & Daun' },
    { key: 'islamic', label: 'Islami' },
    { key: 'frame', label: 'Bingkai' },
    { key: 'divider', label: 'Divider & Stiker' },
    { key: 'background', label: 'Background' },
];

export const STUDIO_BUILTIN_ASSETS = [
    // === FLORAL & BOTANICAL ===
    {
        id: 'fl-corner-gold',
        category: 'floral',
        name: 'Sudut Floral Emas',
        defaultW: 36,
        defaultH: 22,
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180" fill="none"><path d="M10 170 C15 90, 60 25, 170 12" stroke="#B08D57" stroke-width="2" stroke-opacity="0.75"/><path d="M22 145 C42 115, 78 90, 115 72" stroke="#B08D57" stroke-width="1.3" stroke-opacity="0.5"/><ellipse cx="52" cy="68" rx="16" ry="7" transform="rotate(-35 52 68)" fill="#E6D5B8" fill-opacity="0.85"/><ellipse cx="88" cy="40" rx="15" ry="6" transform="rotate(-15 88 40)" fill="#E6D5B8" fill-opacity="0.85"/><ellipse cx="32" cy="108" rx="14" ry="6" transform="rotate(-62 32 108)" fill="#E6D5B8" fill-opacity="0.75"/><circle cx="40" cy="44" r="11" fill="#B08D57" fill-opacity="0.3"/><circle cx="40" cy="44" r="5" fill="#B08D57" fill-opacity="0.85"/></svg>`),
    },
    {
        id: 'fl-corner-rose',
        category: 'floral',
        name: 'Sudut Mawar Dusty Rose',
        defaultW: 38,
        defaultH: 24,
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180" fill="none"><path d="M12 168 C22 86, 74 28, 168 12" stroke="#9C4E5D" stroke-width="1.8" stroke-opacity="0.7"/><circle cx="42" cy="48" r="15" fill="#F3CBD3" fill-opacity="0.9"/><circle cx="42" cy="48" r="7" fill="#B55264" fill-opacity="0.75"/><circle cx="72" cy="30" r="10" fill="#FADCE2" fill-opacity="0.9"/><ellipse cx="98" cy="36" rx="16" ry="6.5" transform="rotate(-20 98 36)" fill="#8CA891" fill-opacity="0.75"/><ellipse cx="32" cy="88" rx="14" ry="6" transform="rotate(-65 32 88)" fill="#8CA891" fill-opacity="0.75"/><ellipse cx="58" cy="76" rx="12" ry="5" transform="rotate(-40 58 76)" fill="#A3C1AD" fill-opacity="0.7"/></svg>`),
    },
    {
        id: 'fl-eucalyptus',
        category: 'floral',
        name: 'Ranting Eucalyptus Sage',
        defaultW: 34,
        defaultH: 30,
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 200" fill="none"><path d="M80 186 C75 130, 82 70, 80 14" stroke="#68846D" stroke-width="2"/><ellipse cx="56" cy="52" rx="18" ry="11" transform="rotate(-28 56 52)" fill="#9EB9A2" fill-opacity="0.85"/><ellipse cx="104" cy="68" rx="18" ry="11" transform="rotate(28 104 68)" fill="#87A68C" fill-opacity="0.85"/><ellipse cx="52" cy="96" rx="20" ry="12" transform="rotate(-24 52 96)" fill="#87A68C" fill-opacity="0.8"/><ellipse cx="106" cy="116" rx="19" ry="11" transform="rotate(25 106 116)" fill="#9EB9A2" fill-opacity="0.8"/><ellipse cx="58" cy="144" rx="17" ry="10" transform="rotate(-22 58 144)" fill="#A7C2AB" fill-opacity="0.8"/><circle cx="80" cy="24" r="6" fill="#68846D" fill-opacity="0.65"/></svg>`),
    },
    {
        id: 'fl-garland-top',
        category: 'floral',
        name: 'Mahkota Bunga Atas',
        defaultW: 78,
        defaultH: 18,
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 110" fill="none"><path d="M24 22 C110 85, 250 85, 336 22" stroke="#B08D57" stroke-width="1.8" stroke-opacity="0.7"/><ellipse cx="108" cy="54" rx="18" ry="7" transform="rotate(22 108 54)" fill="#9EB9A2" fill-opacity="0.75"/><ellipse cx="252" cy="54" rx="18" ry="7" transform="rotate(-22 252 54)" fill="#9EB9A2" fill-opacity="0.75"/><circle cx="180" cy="66" r="16" fill="#F3CBD3" fill-opacity="0.9"/><circle cx="180" cy="66" r="7" fill="#B55264" fill-opacity="0.75"/><circle cx="150" cy="62" r="11" fill="#F9E5B4" fill-opacity="0.9"/><circle cx="210" cy="62" r="11" fill="#F9E5B4" fill-opacity="0.9"/><circle cx="72" cy="36" r="7" fill="#D4AF37" fill-opacity="0.5"/><circle cx="288" cy="36" r="7" fill="#D4AF37" fill-opacity="0.5"/></svg>`),
    },
    {
        id: 'fl-watercolor-blush',
        category: 'floral',
        name: 'Sapuan Cat Air Blush',
        defaultW: 66,
        defaultH: 34,
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 160" fill="none"><ellipse cx="110" cy="80" rx="85" ry="48" fill="#F4C2C2" fill-opacity="0.35"/><ellipse cx="155" cy="88" rx="75" ry="42" fill="#F7E3AF" fill-opacity="0.35"/><ellipse cx="128" cy="64" rx="64" ry="34" fill="#E8B4BC" fill-opacity="0.3"/></svg>`),
    },

    // === ISLAMIC & CALLIGRAPHY ===
    {
        id: 'is-bismillah-gold',
        category: 'islamic',
        name: 'Kaligrafi Bismillah (Emas)',
        defaultW: 62,
        defaultH: 14,
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 80" fill="none"><text x="180" y="50" text-anchor="middle" font-family="serif" font-size="34" fill="#B08D57" font-weight="bold">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ</text><path d="M40 66 H145 M215 66 H320" stroke="#B08D57" stroke-width="1.2" stroke-opacity="0.65"/><circle cx="180" cy="66" r="4" fill="#B08D57"/></svg>`),
    },
    {
        id: 'is-bismillah-white',
        category: 'islamic',
        name: 'Kaligrafi Bismillah (Putih)',
        defaultW: 62,
        defaultH: 14,
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 80" fill="none"><text x="180" y="50" text-anchor="middle" font-family="serif" font-size="34" fill="#FAF6EE" font-weight="bold">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ</text><path d="M40 66 H145 M215 66 H320" stroke="#E7D3B0" stroke-width="1.2" stroke-opacity="0.75"/><circle cx="180" cy="66" r="4" fill="#E7D3B0"/></svg>`),
    },
    {
        id: 'is-star-rub',
        category: 'islamic',
        name: 'Ornamen Bintang Islami',
        defaultW: 28,
        defaultH: 20,
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 140" fill="none"><rect x="28" y="28" width="84" height="84" stroke="#D4AF37" stroke-width="1.8" fill="#D4AF37" fill-opacity="0.08"/><rect x="28" y="28" width="84" height="84" transform="rotate(45 70 70)" stroke="#D4AF37" stroke-width="1.8" fill="#D4AF37" fill-opacity="0.08"/><circle cx="70" cy="70" r="22" stroke="#D4AF37" stroke-width="1.4"/><circle cx="70" cy="70" r="6" fill="#D4AF37" fill-opacity="0.8"/></svg>`),
    },
    {
        id: 'is-mihrab-arch',
        category: 'islamic',
        name: 'Kubah Mihrab Emas',
        defaultW: 72,
        defaultH: 64,
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 300" fill="none"><path d="M20 286 V120 C20 75, 70 40, 120 14 C170 40, 220 75, 220 120 V286 Z" stroke="#D4AF37" stroke-width="2.4"/><path d="M32 276 V124 C32 85, 76 54, 120 30 C164 54, 208 85, 208 124 V276 Z" stroke="#D4AF37" stroke-width="1.1" stroke-dasharray="4 4"/></svg>`),
    },
    {
        id: 'is-lantern',
        category: 'islamic',
        name: 'Lentera Fanous Gantung',
        defaultW: 22,
        defaultH: 30,
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 200" fill="none"><line x1="60" y1="0" x2="60" y2="52" stroke="#D4AF37" stroke-width="2"/><path d="M44 52 H76 L86 72 L76 138 H44 L34 72 Z" stroke="#D4AF37" stroke-width="2" fill="#D4AF37" fill-opacity="0.16"/><path d="M60 38 L70 52 H50 Z" fill="#D4AF37"/><circle cx="60" cy="96" r="10" fill="#FDE68A" fill-opacity="0.8"/><path d="M48 138 L60 156 L72 138 Z" fill="#D4AF37"/></svg>`),
    },

    // === PHOTO & SECTION FRAMES ===
    {
        id: 'fr-arch-double',
        category: 'frame',
        name: 'Bingkai Kubah Ganda',
        defaultW: 68,
        defaultH: 58,
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 320" fill="none"><path d="M16 308 V120 C16 58 62 14 120 14 C178 14 224 58 224 120 V308 Z" stroke="#D4AF37" stroke-width="2.5"/><path d="M26 298 V122 C26 67 68 24 120 24 C172 24 214 67 214 122 V298 Z" stroke="#D4AF37" stroke-width="1.1" stroke-dasharray="4 4"/></svg>`),
    },
    {
        id: 'fr-artdeco-rect',
        category: 'frame',
        name: 'Bingkai Sudut Klasik',
        defaultW: 88,
        defaultH: 84,
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400" fill="none"><rect x="14" y="14" width="272" height="372" stroke="#B08D57" stroke-width="2"/><rect x="24" y="24" width="252" height="352" stroke="#B08D57" stroke-width="1"/><path d="M14 42 H42 V14 M258 14 V42 H286 M14 358 H42 V386 M258 386 V358 H286" stroke="#B08D57" stroke-width="2.5"/></svg>`),
    },
    {
        id: 'fr-wreath-circle',
        category: 'frame',
        name: 'Wreath Lingkaran Daun',
        defaultW: 62,
        defaultH: 46,
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220" fill="none"><circle cx="110" cy="110" r="88" stroke="#9E7B46" stroke-width="1.6"/><circle cx="110" cy="110" r="81" stroke="#9E7B46" stroke-width="0.9" stroke-dasharray="3 5"/><ellipse cx="110" cy="22" rx="14" ry="6" fill="#9EB9A2" fill-opacity="0.85"/><ellipse cx="172" cy="48" rx="14" ry="6" transform="rotate(45 172 48)" fill="#9EB9A2" fill-opacity="0.85"/><ellipse cx="198" cy="110" rx="6" ry="14" fill="#9EB9A2" fill-opacity="0.85"/><ellipse cx="48" cy="48" rx="14" ry="6" transform="rotate(-45 48 48)" fill="#9EB9A2" fill-opacity="0.85"/><ellipse cx="22" cy="110" rx="6" ry="14" fill="#9EB9A2" fill-opacity="0.85"/><circle cx="110" cy="198" r="8" fill="#F3CBD3"/><circle cx="110" cy="198" r="3.5" fill="#B55264"/></svg>`),
    },

    // === DIVIDERS, STICKERS & SEALS ===
    {
        id: 'dv-diamond',
        category: 'divider',
        name: 'Garis Hias Diamond',
        defaultW: 64,
        defaultH: 10,
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 64" fill="none"><path d="M20 32 H115 M205 32 H300" stroke="#B08D57" stroke-width="1.4" stroke-opacity="0.8"/><path d="M160 8 L182 32 L160 56 L138 32 Z" stroke="#B08D57" stroke-width="1.5" fill="#B08D57" fill-opacity="0.16"/><circle cx="160" cy="32" r="7" fill="#B08D57"/></svg>`),
    },
    {
        id: 'dv-leaf-heart',
        category: 'divider',
        name: 'Divider Hati & Daun',
        defaultW: 58,
        defaultH: 10,
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 60" fill="none"><path d="M24 30 H126 M194 30 H296" stroke="#B55264" stroke-width="1.2" stroke-opacity="0.65"/><path d="M160 22 C164 14, 176 16, 176 25 C176 34, 160 44, 160 44 C160 44, 144 34, 144 25 C144 16, 156 14, 160 22 Z" fill="#B55264" fill-opacity="0.75"/></svg>`),
    },
    {
        id: 'dv-rings',
        category: 'divider',
        name: 'Stiker Cincin Kawin',
        defaultW: 26,
        defaultH: 14,
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 90" fill="none"><circle cx="54" cy="48" r="24" stroke="#D4AF37" stroke-width="4"/><circle cx="86" cy="48" r="24" stroke="#B08D57" stroke-width="4"/><path d="M86 14 L92 22 L86 26 L80 22 Z" fill="#FDE68A" stroke="#B08D57" stroke-width="1.2"/></svg>`),
    },
    {
        id: 'dv-wax-seal',
        category: 'divider',
        name: 'Stempel Lilin Emas',
        defaultW: 24,
        defaultH: 16,
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="none"><path d="M60 12 C74 10, 86 18, 96 26 C106 36, 110 50, 108 64 C106 80, 96 96, 80 104 C64 112, 46 110, 32 100 C18 90, 12 74, 14 56 C16 40, 26 24, 42 16 C48 13, 54 12, 60 12 Z" fill="#B08D57" fill-opacity="0.88"/><circle cx="60" cy="60" r="32" stroke="#FAF6EE" stroke-width="1.5" stroke-opacity="0.7"/><path d="M60 44 C64 36, 76 38, 76 47 C76 56, 60 66, 60 66 C60 66, 44 56, 44 47 C44 38, 56 36, 60 44 Z" fill="#FAF6EE" fill-opacity="0.85"/></svg>`),
    },
    {
        id: 'dv-ribbon-banner',
        category: 'divider',
        name: 'Pita Ribbon Klasik',
        defaultW: 66,
        defaultH: 14,
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 72" fill="none"><path d="M18 22 H60 V54 H18 L34 38 Z" fill="#9E7B46" fill-opacity="0.85"/><path d="M302 22 H260 V54 H302 L286 38 Z" fill="#9E7B46" fill-opacity="0.85"/><rect x="52" y="14" width="216" height="38" rx="6" fill="#D4AF37" stroke="#9E7B46" stroke-width="1.5"/></svg>`),
    },

    // === BACKGROUND PATTERNS & TEXTURES ===
    {
        id: 'bg-arabesque-gold',
        category: 'background',
        name: 'Pola Arabesque Emas',
        defaultW: 100,
        defaultH: 100,
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120" fill="none"><rect width="120" height="120" fill="#FAF6EE"/><path d="M60 0 L120 60 L60 120 L0 60 Z" stroke="#D4AF37" stroke-opacity="0.22" stroke-width="1"/><circle cx="60" cy="60" r="28" stroke="#D4AF37" stroke-opacity="0.22" stroke-width="1"/><circle cx="0" cy="0" r="28" stroke="#D4AF37" stroke-opacity="0.18" stroke-width="1"/><circle cx="120" cy="0" r="28" stroke="#D4AF37" stroke-opacity="0.18" stroke-width="1"/><circle cx="0" cy="120" r="28" stroke="#D4AF37" stroke-opacity="0.18" stroke-width="1"/><circle cx="120" cy="120" r="28" stroke="#D4AF37" stroke-opacity="0.18" stroke-width="1"/></svg>`),
    },
    {
        id: 'bg-emerald-pattern',
        category: 'background',
        name: 'Latar Zamrud Geometris',
        defaultW: 100,
        defaultH: 100,
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160" fill="none"><rect width="160" height="160" fill="#0A2E21"/><rect x="30" y="30" width="100" height="100" stroke="#D4AF37" stroke-opacity="0.18" stroke-width="1.2"/><rect x="30" y="30" width="100" height="100" transform="rotate(45 80 80)" stroke="#D4AF37" stroke-opacity="0.18" stroke-width="1.2"/><circle cx="80" cy="80" r="24" stroke="#D4AF37" stroke-opacity="0.16"/></svg>`),
    },
    {
        id: 'bg-bokeh-luxury',
        category: 'background',
        name: 'Efek Bokeh Emas Malam',
        defaultW: 100,
        defaultH: 100,
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" fill="none"><defs><radialGradient id="g1" cx="50%" cy="40%" r="60%"><stop offset="0%" stop-color="#3B2F23"/><stop offset="100%" stop-color="#0F172A"/></radialGradient></defs><rect width="400" height="600" fill="url(#g1)"/><circle cx="70" cy="110" r="46" fill="#FDE68A" fill-opacity="0.09"/><circle cx="320" cy="180" r="64" fill="#D4AF37" fill-opacity="0.08"/><circle cx="150" cy="430" r="78" fill="#FDE68A" fill-opacity="0.07"/><circle cx="310" cy="510" r="50" fill="#D4AF37" fill-opacity="0.09"/><circle cx="240" cy="90" r="24" fill="#FFFFFF" fill-opacity="0.06"/></svg>`),
    },
    {
        id: 'bg-pastel-blush',
        category: 'background',
        name: 'Latar Pastel Rose Soft',
        defaultW: 100,
        defaultH: 100,
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" fill="none"><defs><linearGradient id="rb" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FFF5F7"/><stop offset="50%" stop-color="#FCE7EC"/><stop offset="100%" stop-color="#FFFDF9"/></linearGradient></defs><rect width="400" height="600" fill="url(#rb)"/><circle cx="60" cy="120" r="120" fill="#F3CBD3" fill-opacity="0.28"/><circle cx="340" cy="480" r="140" fill="#F9E5B4" fill-opacity="0.25"/></svg>`),
    },
    {
        id: 'bg-sage-botanical',
        category: 'background',
        name: 'Latar Sage Botanical',
        defaultW: 100,
        defaultH: 100,
        src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" fill="none"><defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#F2F7F3"/><stop offset="100%" stop-color="#E4EEE6"/></linearGradient></defs><rect width="400" height="600" fill="url(#sg)"/><circle cx="330" cy="100" r="110" fill="#A3C1AD" fill-opacity="0.2"/><circle cx="70" cy="500" r="130" fill="#C9D9C2" fill-opacity="0.28"/></svg>`),
    },
];
