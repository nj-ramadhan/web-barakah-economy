import urllib.parse


def _svg_data_uri(svg_str: str) -> str:
    return "data:image/svg+xml;utf8," + urllib.parse.quote(svg_str)


def _floral_corner_svg(color="#B08D57", accent="#D8C3A5"):
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180" fill="none">'
        f'<path d="M10 170 C15 90, 60 25, 170 12" stroke="{color}" stroke-width="2" stroke-opacity="0.65"/>'
        f'<path d="M22 145 C42 115, 78 90, 115 72" stroke="{color}" stroke-width="1.3" stroke-opacity="0.45"/>'
        f'<ellipse cx="52" cy="68" rx="16" ry="7" transform="rotate(-35 52 68)" fill="{accent}" fill-opacity="0.55"/>'
        f'<ellipse cx="88" cy="40" rx="15" ry="6" transform="rotate(-15 88 40)" fill="{accent}" fill-opacity="0.55"/>'
        f'<ellipse cx="32" cy="108" rx="14" ry="6" transform="rotate(-62 32 108)" fill="{accent}" fill-opacity="0.5"/>'
        f'<circle cx="40" cy="44" r="10" fill="{color}" fill-opacity="0.22"/>'
        f'<circle cx="40" cy="44" r="4" fill="{color}" fill-opacity="0.7"/>'
        f'<circle cx="128" cy="24" r="6" fill="{color}" fill-opacity="0.35"/>'
        f'</svg>'
    )
    return _svg_data_uri(svg)


def _bismillah_ornament_svg(color="#D4AF37"):
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 64" fill="none">'
        f'<path d="M20 32 H115 M205 32 H300" stroke="{color}" stroke-width="1.2" stroke-opacity="0.6"/>'
        f'<path d="M160 8 L182 32 L160 56 L138 32 Z" stroke="{color}" stroke-width="1.5" fill="{color}" fill-opacity="0.12"/>'
        f'<circle cx="160" cy="32" r="7" fill="{color}" fill-opacity="0.75"/>'
        f'<circle cx="125" cy="32" r="3" fill="{color}" fill-opacity="0.6"/>'
        f'<circle cx="195" cy="32" r="3" fill="{color}" fill-opacity="0.6"/>'
        f'</svg>'
    )
    return _svg_data_uri(svg)


def _build_base_sections(
    accent="#B08D57",
    accent_soft="#E6D5B8",
    cover_bg="#231D1A",
    cover_text="#FAF7F2",
    surface_tint="#FFFFFF",
    photo_shape="arch",
):
    corner_tl = _floral_corner_svg(accent, accent_soft)
    divider_svg = _bismillah_ornament_svg(accent)

    return [
        {
            "id": "sec-cover",
            "type": "cover",
            "label": "Sampul Undangan",
            "visible": True,
            "minHeight": 660,
            "paddingY": 44,
            "bgColor": cover_bg,
            "bgImage": "",
            "bgOverlay": 0.45,
            "textColor": cover_text,
            "align": "center",
            "animation": "fade-up",
            "config": {
                "eyebrow": "THE WEDDING OF",
                "buttonText": "Buka Undangan",
                "showGuestName": True,
                "photoShape": photo_shape,
            },
            "layers": [
                {
                    "id": "lyr-cover-orn-tl",
                    "type": "image",
                    "name": "Ornamen Sudut Kiri",
                    "x": 2,
                    "y": 2,
                    "w": 32,
                    "h": 18,
                    "rotation": 0,
                    "opacity": 0.9,
                    "zIndex": 15,
                    "src": corner_tl,
                    "style": {"objectFit": "contain"},
                },
                {
                    "id": "lyr-cover-orn-br",
                    "type": "image",
                    "name": "Ornamen Sudut Kanan",
                    "x": 66,
                    "y": 80,
                    "w": 32,
                    "h": 18,
                    "rotation": 180,
                    "opacity": 0.9,
                    "zIndex": 15,
                    "src": corner_tl,
                    "style": {"objectFit": "contain"},
                },
            ],
        },
        {
            "id": "sec-hero",
            "type": "hero",
            "label": "Hero & Tanggal",
            "visible": True,
            "minHeight": 540,
            "paddingY": 52,
            "bgColor": "",
            "bgImage": "",
            "bgOverlay": 0.15,
            "textColor": "",
            "align": "center",
            "animation": "fade-up",
            "config": {
                "eyebrow": "Walimatul Ursy",
                "photoShape": photo_shape,
                "showDateBadge": True,
            },
            "layers": [
                {
                    "id": "lyr-hero-div",
                    "type": "image",
                    "name": "Garis Hias Atas",
                    "x": 20,
                    "y": 3,
                    "w": 60,
                    "h": 8,
                    "rotation": 0,
                    "opacity": 0.85,
                    "zIndex": 12,
                    "src": divider_svg,
                    "style": {"objectFit": "contain"},
                }
            ],
        },
        {
            "id": "sec-quote",
            "type": "quote",
            "label": "Doa & Ayat Suci",
            "visible": True,
            "minHeight": 240,
            "paddingY": 40,
            "bgColor": surface_tint,
            "bgImage": "",
            "bgOverlay": 0,
            "textColor": "",
            "align": "center",
            "animation": "fade-up",
            "config": {
                "showOrnament": True,
            },
            "layers": [],
        },
        {
            "id": "sec-couple",
            "type": "couple",
            "label": "Profil Mempelai",
            "visible": True,
            "minHeight": 560,
            "paddingY": 48,
            "bgColor": "",
            "bgImage": "",
            "bgOverlay": 0,
            "textColor": "",
            "align": "center",
            "animation": "fade-up",
            "config": {
                "sectionTitle": "Mempelai",
                "photoShape": photo_shape,
                "layout": "stacked",
            },
            "layers": [],
        },
        {
            "id": "sec-countdown",
            "type": "countdown",
            "label": "Hitung Mundur",
            "visible": True,
            "minHeight": 240,
            "paddingY": 40,
            "bgColor": cover_bg,
            "bgImage": "",
            "bgOverlay": 0,
            "textColor": cover_text,
            "align": "center",
            "animation": "zoom-in",
            "config": {
                "sectionTitle": "Menuju Hari Bahagia",
                "subtitle": "Save The Date",
            },
            "layers": [],
        },
        {
            "id": "sec-events",
            "type": "events",
            "label": "Rangkaian Acara & Lokasi",
            "visible": True,
            "minHeight": 460,
            "paddingY": 48,
            "bgColor": "",
            "bgImage": "",
            "bgOverlay": 0,
            "textColor": "",
            "align": "center",
            "animation": "fade-up",
            "config": {
                "sectionTitle": "Rangkaian Acara",
                "buttonText": "Buka Google Maps",
            },
            "layers": [],
        },
        {
            "id": "sec-story",
            "type": "story",
            "label": "Kisah Cinta",
            "visible": True,
            "minHeight": 340,
            "paddingY": 44,
            "bgColor": surface_tint,
            "bgImage": "",
            "bgOverlay": 0,
            "textColor": "",
            "align": "left",
            "animation": "fade-up",
            "config": {
                "sectionTitle": "Cerita Kami",
            },
            "layers": [],
        },
        {
            "id": "sec-gallery",
            "type": "gallery",
            "label": "Galeri Foto",
            "visible": True,
            "minHeight": 380,
            "paddingY": 44,
            "bgColor": "",
            "bgImage": "",
            "bgOverlay": 0,
            "textColor": "",
            "align": "center",
            "animation": "fade-up",
            "config": {
                "sectionTitle": "Galeri Momen",
                "columns": 2,
            },
            "layers": [],
        },
        {
            "id": "sec-gift",
            "type": "gift",
            "label": "Amplop Digital & Hadiah",
            "visible": True,
            "minHeight": 320,
            "paddingY": 44,
            "bgColor": surface_tint,
            "bgImage": "",
            "bgOverlay": 0,
            "textColor": "",
            "align": "center",
            "animation": "fade-up",
            "config": {
                "sectionTitle": "Tanda Kasih",
                "subtitle": "Doa restu Anda merupakan karunia yang sangat berarti bagi kami. Namun jika memberi adalah ungkapan tanda kasih, Anda dapat memberi kado secara cashless.",
            },
            "layers": [],
        },
        {
            "id": "sec-rsvp",
            "type": "rsvp",
            "label": "RSVP & Ucapan Doa",
            "visible": True,
            "minHeight": 460,
            "paddingY": 48,
            "bgColor": "",
            "bgImage": "",
            "bgOverlay": 0,
            "textColor": "",
            "align": "center",
            "animation": "fade-up",
            "config": {
                "sectionTitle": "Konfirmasi Kehadiran & Ucapan",
                "subtitle": "Mohon konfirmasi kehadiran dan tuliskan doa terbaik Anda untuk kedua mempelai.",
            },
            "layers": [],
        },
        {
            "id": "sec-closing",
            "type": "closing",
            "label": "Penutup & Turut Mengundang",
            "visible": True,
            "minHeight": 280,
            "paddingY": 48,
            "bgColor": cover_bg,
            "bgImage": "",
            "bgOverlay": 0,
            "textColor": cover_text,
            "align": "center",
            "animation": "fade-up",
            "config": {
                "thankYouTitle": "Terima Kasih",
            },
            "layers": [],
        },
    ]


STARTER_TEMPLATES = [
    {
        "name": "Ivory Heritage Gold",
        "slug": "ivory-heritage-gold",
        "category": "luxury",
        "description": "Template pernikahan klasik bernuansa gading dan emas hangat dengan bingkai kubah (arch) elegan seperti our-wedding.link.",
        "design_config": {
            "theme": {
                "primaryColor": "#9E7B46",
                "secondaryColor": "#D6B882",
                "bgColor": "#FAF6EE",
                "surfaceColor": "#FFFFFF",
                "textColor": "#2E251D",
                "mutedColor": "#7B6C5D",
                "headingFont": "Cormorant Garamond",
                "scriptFont": "Great Vibes",
                "bodyFont": "Plus Jakarta Sans",
                "globalBgImage": "",
                "globalBgOpacity": 0.12,
                "frameBorder": "double",
            },
            "music": {
                "enabled": True,
                "url": "",
                "title": "Instrumental Akustik",
            },
            "sections": _build_base_sections(
                accent="#B08D57",
                accent_soft="#E7D3B0",
                cover_bg="#2B2118",
                cover_text="#FAF6EE",
                surface_tint="#F3ECE0",
                photo_shape="arch",
            ),
        },
    },
    {
        "name": "Islamic Emerald Noor",
        "slug": "islamic-emerald-noor",
        "category": "islamic",
        "description": "Nuansa hijau zamrud syar'i dipadukan aksen emas mewah untuk acara Walimatul Ursy yang khidmat dan berkelas.",
        "design_config": {
            "theme": {
                "primaryColor": "#0F5132",
                "secondaryColor": "#D4AF37",
                "bgColor": "#F3F8F5",
                "surfaceColor": "#FFFFFF",
                "textColor": "#102A20",
                "mutedColor": "#4E6E60",
                "headingFont": "Playfair Display",
                "scriptFont": "Alex Brush",
                "bodyFont": "Plus Jakarta Sans",
                "globalBgImage": "",
                "globalBgOpacity": 0.1,
                "frameBorder": "gold-line",
            },
            "music": {
                "enabled": True,
                "url": "",
                "title": "Nasyid Instrumental",
            },
            "sections": _build_base_sections(
                accent="#D4AF37",
                accent_soft="#A7D7C5",
                cover_bg="#0A2E21",
                cover_text="#F4FAF6",
                surface_tint="#E8F2EC",
                photo_shape="arch",
            ),
        },
    },
    {
        "name": "Sakura Blush Romantic",
        "slug": "sakura-blush-romantic",
        "category": "floral",
        "description": "Desain floral romantis warna dusty rose & blush lembut dengan tipografi kaligrafi yang manis.",
        "design_config": {
            "theme": {
                "primaryColor": "#B55264",
                "secondaryColor": "#E5A9B4",
                "bgColor": "#FFF8F9",
                "surfaceColor": "#FFFFFF",
                "textColor": "#3D2228",
                "mutedColor": "#8C636B",
                "headingFont": "Playfair Display",
                "scriptFont": "Dancing Script",
                "bodyFont": "Poppins",
                "globalBgImage": "",
                "globalBgOpacity": 0.14,
                "frameBorder": "soft-rounded",
            },
            "music": {
                "enabled": True,
                "url": "",
                "title": "Romantic Piano",
            },
            "sections": _build_base_sections(
                accent="#C86D7E",
                accent_soft="#F3CBD3",
                cover_bg="#421E26",
                cover_text="#FFF6F8",
                surface_tint="#FCEFF2",
                photo_shape="circle",
            ),
        },
    },
    {
        "name": "Midnight Royal Velvet",
        "slug": "midnight-royal-velvet",
        "category": "modern",
        "description": "Tema gelap editorial modern dengan kontras emas champagne yang dramatis dan eksklusif.",
        "design_config": {
            "theme": {
                "primaryColor": "#D4AF37",
                "secondaryColor": "#F3E5AB",
                "bgColor": "#0F172A",
                "surfaceColor": "#1E293B",
                "textColor": "#F8FAFC",
                "mutedColor": "#94A3B8",
                "headingFont": "Cinzel",
                "scriptFont": "Great Vibes",
                "bodyFont": "Inter",
                "globalBgImage": "",
                "globalBgOpacity": 0.12,
                "frameBorder": "thin-gold",
            },
            "music": {
                "enabled": True,
                "url": "",
                "title": "Orchestra Ballad",
            },
            "sections": _build_base_sections(
                accent="#D4AF37",
                accent_soft="#F3E5AB",
                cover_bg="#090D16",
                cover_text="#F8FAFC",
                surface_tint="#162032",
                photo_shape="rounded",
            ),
        },
    },
]


def ensure_starter_templates():
    """Seed built-in starter templates once if the database has no templates yet."""
    from .models import InvitationTemplate

    if InvitationTemplate.objects.exists():
        return []

    created = []
    for tpl in STARTER_TEMPLATES:
        obj, _ = InvitationTemplate.objects.get_or_create(
            slug=tpl["slug"],
            defaults={
                "name": tpl["name"],
                "category": tpl["category"],
                "description": tpl["description"],
                "design_config": tpl["design_config"],
                "is_active": True,
                "is_system_preset": True,
            },
        )
        created.append(obj)
    return created
