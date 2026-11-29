import React, { useState, useEffect, useRef } from 'react';
import { getMediaUrl } from '../../utils/mediaUtils';
import {
    DEFAULT_CLIENT_DATA,
    formatIndonesianDate,
    getPhotoShapeStyle,
    resolveTokens,
} from './invitationDefaults';

const CountdownBoxes = ({ targetDatetime, primaryColor, surfaceColor, textColor, mutedColor }) => {
    const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0, passed: false });

    useEffect(() => {
        const compute = () => {
            const target = new Date(targetDatetime || '2026-12-20T09:00').getTime();
            if (Number.isNaN(target)) return;
            const diff = target - Date.now();
            if (diff <= 0) {
                setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, passed: true });
                return;
            }
            setTimeLeft({
                days: Math.floor(diff / (1000 * 60 * 60 * 24)),
                hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
                minutes: Math.floor((diff / (1000 * 60)) % 60),
                seconds: Math.floor((diff / 1000) % 60),
                passed: false,
            });
        };
        compute();
        const timer = setInterval(compute, 1000);
        return () => clearInterval(timer);
    }, [targetDatetime]);

    const items = [
        { label: 'Hari', val: timeLeft.days },
        { label: 'Jam', val: timeLeft.hours },
        { label: 'Menit', val: timeLeft.minutes },
        { label: 'Detik', val: timeLeft.seconds },
    ];

    return (
        <div className="grid grid-cols-4 gap-2.5 max-w-xs mx-auto mt-5">
            {items.map((item) => (
                <div
                    key={item.label}
                    className="rounded-xl py-3 px-2 text-center shadow-sm border"
                    style={{
                        backgroundColor: surfaceColor || 'rgba(255,255,255,0.12)',
                        borderColor: `${primaryColor}40`,
                    }}
                >
                    <div className="text-2xl font-bold leading-none" style={{ color: textColor }}>
                        {String(item.val).padStart(2, '0')}
                    </div>
                    <div className="text-[10px] uppercase tracking-wider mt-1.5" style={{ color: mutedColor || textColor, opacity: 0.8 }}>
                        {item.label}
                    </div>
                </div>
            ))}
        </div>
    );
};

const PhotoSlotImage = ({ src, alt, shape, borderColor, className = '', style = {} }) => {
    const shapeStyle = getPhotoShapeStyle(shape);
    const resolved = src ? getMediaUrl(src) : '';
    return (
        <div
            className={`overflow-hidden relative flex items-center justify-center bg-black/10 ${className}`}
            style={{
                ...shapeStyle,
                border: `3px solid ${borderColor || '#D4AF37'}`,
                ...style,
            }}
        >
            {resolved ? (
                <img src={resolved} alt={alt || 'Foto'} className="w-full h-full object-cover" />
            ) : (
                <div className="flex flex-col items-center justify-center text-center p-3 opacity-60">
                    <span className="material-icons text-3xl">photo_camera</span>
                    <span className="text-[10px] mt-1 font-medium">{alt || 'Foto Klien'}</span>
                </div>
            )}
        </div>
    );
};

const InvitationCanvasRenderer = ({
    designConfig,
    clientData,
    guestName = 'Tamu Undangan',
    rsvps = [],
    mode = 'public', // 'public' | 'preview' | 'studio'
    selectedSectionId = null,
    selectedLayerId = null,
    snapEnabled = true,
    onSelectSection,
    onSelectLayer,
    onUpdateLayer,
    onDropNewLayer,
    onOpenInvitation,
    onSubmitRsvp,
    isOpened = false,
}) => {
    const theme = {
        primaryColor: '#9E7B46',
        secondaryColor: '#D6B882',
        bgColor: '#FAF6EE',
        surfaceColor: '#FFFFFF',
        textColor: '#2E251D',
        mutedColor: '#7B6C5D',
        headingFont: 'Cormorant Garamond',
        scriptFont: 'Great Vibes',
        bodyFont: 'Plus Jakarta Sans',
        globalBgImage: '',
        globalBgOpacity: 0.12,
        frameBorder: 'none',
        ...(designConfig?.theme || {}),
    };

    const sections = designConfig?.sections || [];
    const cd = { ...DEFAULT_CLIENT_DATA, ...(clientData || {}) };
    const [copiedIdx, setCopiedIdx] = useState(null);
    const [lightboxUrl, setLightboxUrl] = useState(null);
    const [rsvpForm, setRsvpForm] = useState({ guest_name: guestName !== 'Tamu Undangan' ? guestName : '', attendance: 'hadir', guest_count: 1, message: '' });
    const [submittingRsvp, setSubmittingRsvp] = useState(false);
    const [rsvpFeedback, setRsvpFeedback] = useState(null);
    const [snapGuides, setSnapGuides] = useState({ xCenter: false, yCenter: false });

    const sectionRefs = useRef({});
    const dragState = useRef(null);

    const resolveClientPhoto = (slotKey) => {
        if (!slotKey) return '';
        if (slotKey.startsWith('custom_photo_')) {
            return cd.custom_photos?.[slotKey] || '';
        }
        return cd[slotKey] || '';
    };

    // Load Google Fonts dynamically
    useEffect(() => {
        const fonts = Array.from(new Set([theme.headingFont, theme.scriptFont, theme.bodyFont].filter(Boolean)));
        if (fonts.length === 0) return;
        const families = fonts.map((f) => `family=${encodeURIComponent(f).replace(/%20/g, '+')}:wght@400;500;600;700`).join('&');
        const href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
        const linkId = 'invitation-google-fonts';
        let el = document.getElementById(linkId);
        if (!el) {
            el = document.createElement('link');
            el.id = linkId;
            el.rel = 'stylesheet';
            document.head.appendChild(el);
        }
        if (el.href !== href) el.href = href;
    }, [theme.headingFont, theme.scriptFont, theme.bodyFont]);

    // Studio pointer move/up handlers for freeform drag & resize
    useEffect(() => {
        if (mode !== 'studio') return;
        const onMove = (e) => {
            const st = dragState.current;
            if (!st) return;
            const rect = st.containerEl.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const dxPct = ((e.clientX - st.startX) / rect.width) * 100;
            const dyPct = ((e.clientY - st.startY) / rect.height) * 100;

            if (st.kind === 'move') {
                let nextX = Math.max(-10, Math.min(95, st.origX + dxPct));
                let nextY = Math.max(-10, Math.min(95, st.origY + dyPct));
                let snappedX = false;
                let snappedY = false;
                if (snapEnabled) {
                    const centerX = nextX + st.origW / 2;
                    if (Math.abs(centerX - 50) < 2.2) {
                        nextX = 50 - st.origW / 2;
                        snappedX = true;
                    }
                    const centerY = nextY + st.origH / 2;
                    if (Math.abs(centerY - 50) < 2.2) {
                        nextY = 50 - st.origH / 2;
                        snappedY = true;
                    }
                }
                setSnapGuides({ xCenter: snappedX, yCenter: snappedY });
                onUpdateLayer?.(st.sectionId, st.layerId, {
                    x: Number(nextX.toFixed(1)),
                    y: Number(nextY.toFixed(1)),
                }, false);
            } else if (st.kind === 'resize') {
                const nextW = Math.max(6, Math.min(100, st.origW + dxPct));
                const nextH = Math.max(4, Math.min(100, st.origH + dyPct));
                onUpdateLayer?.(st.sectionId, st.layerId, {
                    w: Number(nextW.toFixed(1)),
                    h: Number(nextH.toFixed(1)),
                }, false);
            }
        };

        const onUp = () => {
            if (dragState.current) {
                dragState.current = null;
                setSnapGuides({ xCenter: false, yCenter: false });
            }
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        return () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
        };
    }, [mode, snapEnabled, onUpdateLayer]);

    const startLayerDrag = (e, sectionId, layer, kind) => {
        if (mode !== 'studio') return;
        e.stopPropagation();
        e.preventDefault();
        onSelectSection?.(sectionId);
        onSelectLayer?.(sectionId, layer.id);
        const containerEl = sectionRefs.current[sectionId];
        if (!containerEl) return;
        dragState.current = {
            kind,
            sectionId,
            layerId: layer.id,
            containerEl,
            startX: e.clientX,
            startY: e.clientY,
            origX: layer.x ?? 10,
            origY: layer.y ?? 10,
            origW: layer.w ?? 30,
            origH: layer.h ?? 20,
        };
    };

    const handleCopyBank = (accountNumber, idx) => {
        navigator.clipboard?.writeText(accountNumber);
        setCopiedIdx(idx);
        setTimeout(() => setCopiedIdx(null), 1800);
    };

    const handleRsvpSubmit = async (e) => {
        e.preventDefault();
        if (!onSubmitRsvp) return;
        setSubmittingRsvp(true);
        setRsvpFeedback(null);
        try {
            await onSubmitRsvp(rsvpForm);
            setRsvpFeedback({ type: 'success', text: 'Terima kasih! Konfirmasi & ucapan Anda telah tersimpan.' });
            setRsvpForm((prev) => ({ ...prev, message: '' }));
        } catch (err) {
            const msg = err?.response?.data?.guest_name?.[0] || err?.response?.data?.detail || 'Gagal mengirim ucapan.';
            setRsvpFeedback({ type: 'error', text: msg });
        } finally {
            setSubmittingRsvp(false);
        }
    };

    const visibleSections = mode === 'studio'
        ? sections
        : sections.filter((s) => s.visible !== false);

    // If public mode and not yet opened, show only the cover section (if any) as gatekeeper
    const renderedSections =
        mode === 'public' && !isOpened && visibleSections.some((s) => s.type === 'cover')
            ? visibleSections.filter((s) => s.type === 'cover').slice(0, 1)
            : visibleSections;

    const getLayerFontFamily = (fontKey) => {
        if (fontKey === 'script') return `"${theme.scriptFont}", cursive`;
        if (fontKey === 'heading') return `"${theme.headingFont}", serif`;
        if (fontKey === 'body') return `"${theme.bodyFont}", sans-serif`;
        return fontKey || `"${theme.bodyFont}", sans-serif`;
    };

    const renderLayer = (section, layer) => {
        const isSelected = mode === 'studio' && selectedSectionId === section.id && selectedLayerId === layer.id;
        const st = layer.style || {};

        let inner = null;
        if (layer.type === 'image') {
            inner = (
                <img
                    src={layer.src?.startsWith('data:') ? layer.src : getMediaUrl(layer.src)}
                    alt={layer.name}
                    draggable={false}
                    className="w-full h-full pointer-events-none select-none"
                    style={{
                        objectFit: st.objectFit || 'contain',
                        borderRadius: st.borderRadius ? `${st.borderRadius}px` : undefined,
                    }}
                />
            );
        } else if (layer.type === 'photo_slot') {
            const photoUrl = resolveClientPhoto(layer.slotKey);
            inner = (
                <PhotoSlotImage
                    src={photoUrl}
                    alt={layer.name}
                    shape={layer.photoShape || 'arch'}
                    borderColor={st.borderColor || theme.secondaryColor}
                    className="w-full h-full pointer-events-none select-none"
                    style={{ borderWidth: `${st.borderWidth ?? 3}px` }}
                />
            );
        } else if (layer.type === 'shape') {
            inner = (
                <div
                    className="w-full h-full pointer-events-none"
                    style={{
                        backgroundColor: st.bgColor || 'rgba(255,255,255,0.12)',
                        border: `${st.borderWidth ?? 1}px solid ${st.borderColor || theme.secondaryColor}`,
                        borderRadius: `${st.borderRadius ?? 16}px`,
                    }}
                />
            );
        } else if (layer.type === 'button') {
            inner = (
                <button
                    type="button"
                    onClick={(e) => {
                        if (mode === 'studio') {
                            e.preventDefault();
                            return;
                        }
                        if (layer.action === 'open_invitation') {
                            onOpenInvitation?.();
                        } else if (layer.url) {
                            window.open(layer.url, '_blank', 'noopener,noreferrer');
                        }
                    }}
                    className="w-full h-full flex items-center justify-center shadow-md transition-transform active:scale-95"
                    style={{
                        backgroundColor: st.bgColor || theme.primaryColor,
                        color: st.textColor || '#FFFFFF',
                        borderRadius: `${st.borderRadius ?? 999}px`,
                        fontSize: `${st.fontSize || 13}px`,
                        fontWeight: st.fontWeight || '600',
                    }}
                >
                    {resolveTokens(layer.text || 'Tombol', cd, guestName)}
                </button>
            );
        } else {
            inner = (
                <div
                    className="w-full h-full flex items-center justify-center px-1 break-words select-none pointer-events-none"
                    style={{
                        fontFamily: getLayerFontFamily(st.fontFamily),
                        fontSize: `${st.fontSize || 24}px`,
                        fontWeight: st.fontWeight || '600',
                        color: st.color || section.textColor || theme.textColor,
                        textAlign: st.textAlign || 'center',
                        letterSpacing: `${st.letterSpacing || 0}px`,
                        lineHeight: st.lineHeight || 1.25,
                    }}
                >
                    <span className="w-full">{resolveTokens(layer.text || '', cd, guestName)}</span>
                </div>
            );
        }

        return (
            <div
                key={layer.id}
                onPointerDown={(e) => startLayerDrag(e, section.id, layer, 'move')}
                onClick={(e) => {
                    if (mode === 'studio') {
                        e.stopPropagation();
                        onSelectSection?.(section.id);
                        onSelectLayer?.(section.id, layer.id);
                    }
                }}
                className={`absolute ${mode === 'studio' ? 'cursor-move group' : ''}`}
                style={{
                    left: `${layer.x ?? 10}%`,
                    top: `${layer.y ?? 10}%`,
                    width: `${layer.w ?? 30}%`,
                    height: `${layer.h ?? 20}%`,
                    transform: `rotate(${layer.rotation || 0}deg)`,
                    opacity: layer.opacity ?? 1,
                    zIndex: layer.zIndex || 10,
                    outline: isSelected ? '2px solid #10b981' : mode === 'studio' ? '1px dashed transparent' : 'none',
                }}
            >
                {inner}
                {mode === 'studio' && (
                    <>
                        <div className={`absolute -top-5 left-0 px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-600 text-white whitespace-nowrap shadow ${isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-90'} pointer-events-none`}>
                            {layer.name}
                        </div>
                        {isSelected && (
                            <div
                                onPointerDown={(e) => startLayerDrag(e, section.id, layer, 'resize')}
                                title="Tarik untuk ubah ukuran"
                                className="absolute -right-1.5 -bottom-1.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white shadow cursor-nwse-resize z-50"
                            />
                        )}
                    </>
                )}
            </div>
        );
    };

    const renderSectionBody = (section, secTextColor) => {
        const cfg = section.config || {};
        const alignCls = section.align === 'left' ? 'text-left' : section.align === 'right' ? 'text-right' : 'text-center';
        const coupleTitle = `${cd.groom_nickname || 'Andi'} & ${cd.bride_nickname || 'Sari'}`;
        const formattedMainDate = formatIndonesianDate(cd.main_event_datetime || cd.events?.[0]?.date);

        switch (section.type) {
            case 'cover':
                return (
                    <div className={`relative z-10 flex flex-col items-center justify-center min-h-[inherit] px-6 py-8 ${alignCls}`}>
                        <p className="text-[11px] uppercase tracking-[0.28em] font-semibold opacity-80" style={{ color: theme.secondaryColor }}>
                            {cfg.eyebrow || 'THE WEDDING OF'}
                        </p>
                        <div className="my-5">
                            <PhotoSlotImage
                                src={cd.cover_photo || cd.hero_photo}
                                alt={coupleTitle}
                                shape={cfg.photoShape || 'arch'}
                                borderColor={theme.secondaryColor}
                                className="w-44 h-56 mx-auto shadow-2xl"
                            />
                        </div>
                        <h1
                            className="text-4xl sm:text-5xl leading-tight"
                            style={{ fontFamily: `"${theme.scriptFont}", cursive`, color: secTextColor }}
                        >
                            {coupleTitle}
                        </h1>
                        <p className="text-xs tracking-[0.18em] uppercase mt-2 opacity-85">
                            {formattedMainDate}
                        </p>

                        {cfg.showGuestName !== false && (
                            <div
                                className="mt-7 px-6 py-4 rounded-2xl border backdrop-blur-sm max-w-xs w-full"
                                style={{
                                    borderColor: `${theme.secondaryColor}55`,
                                    backgroundColor: 'rgba(255,255,255,0.08)',
                                }}
                            >
                                <p className="text-[11px] opacity-80">Kepada Yth. Bapak/Ibu/Saudara/i:</p>
                                <p className="text-base font-semibold mt-1" style={{ fontFamily: `"${theme.headingFont}", serif` }}>
                                    {guestName || 'Tamu Undangan'}
                                </p>
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={() => mode === 'public' && onOpenInvitation?.()}
                            className="mt-6 px-7 py-3 rounded-full text-xs font-bold uppercase tracking-widest shadow-lg flex items-center gap-2 transition-transform hover:scale-105 active:scale-95"
                            style={{ backgroundColor: theme.primaryColor, color: '#FFFFFF' }}
                        >
                            <span className="material-icons text-sm">mail_outline</span>
                            <span>{cfg.buttonText || 'Buka Undangan'}</span>
                        </button>
                    </div>
                );

            case 'hero':
                return (
                    <div className={`relative z-10 px-6 ${alignCls}`}>
                        <p className="text-[11px] uppercase tracking-[0.28em] font-semibold" style={{ color: theme.primaryColor }}>
                            {cfg.eyebrow || 'Walimatul Ursy'}
                        </p>
                        <h2
                            className="text-4xl sm:text-5xl mt-3"
                            style={{ fontFamily: `"${theme.scriptFont}", cursive`, color: theme.primaryColor }}
                        >
                            {coupleTitle}
                        </h2>
                        <div className="my-6">
                            <PhotoSlotImage
                                src={cd.hero_photo || cd.cover_photo}
                                alt={coupleTitle}
                                shape={cfg.photoShape || 'arch'}
                                borderColor={theme.secondaryColor}
                                className="w-56 h-72 mx-auto shadow-xl"
                            />
                        </div>
                        {cfg.showDateBadge !== false && (
                            <div
                                className="inline-block px-5 py-2 rounded-full border text-xs font-semibold tracking-wider"
                                style={{
                                    borderColor: `${theme.primaryColor}55`,
                                    backgroundColor: `${theme.primaryColor}12`,
                                    color: secTextColor,
                                }}
                            >
                                {formattedMainDate}
                            </div>
                        )}
                        <p className="text-xs leading-relaxed mt-5 max-w-sm mx-auto opacity-85">
                            {cd.opening_greeting}
                            <br />
                            {cd.opening_text}
                        </p>
                    </div>
                );

            case 'quote':
                return (
                    <div className={`relative z-10 px-6 max-w-md mx-auto ${alignCls}`}>
                        <span className="material-icons text-3xl opacity-50" style={{ color: theme.primaryColor }}>
                            format_quote
                        </span>
                        <p
                            className="text-sm sm:text-base italic leading-relaxed mt-2"
                            style={{ fontFamily: `"${theme.headingFont}", serif` }}
                        >
                            "{cd.quote_text}"
                        </p>
                        {cd.quote_source && (
                            <p className="text-xs font-bold tracking-widest uppercase mt-3" style={{ color: theme.primaryColor }}>
                                — {cd.quote_source} —
                            </p>
                        )}
                    </div>
                );

            case 'couple':
                return (
                    <div className={`relative z-10 px-6 ${alignCls}`}>
                        <h3
                            className="text-3xl mb-6"
                            style={{ fontFamily: `"${theme.scriptFont}", cursive`, color: theme.primaryColor }}
                        >
                            {cfg.sectionTitle || 'Mempelai'}
                        </h3>
                        <div className="space-y-8">
                            {/* Groom */}
                            <div className="flex flex-col items-center">
                                <PhotoSlotImage
                                    src={cd.groom_photo}
                                    alt={cd.groom_full_name}
                                    shape={cfg.photoShape || 'arch'}
                                    borderColor={theme.secondaryColor}
                                    className="w-36 h-44 shadow-lg"
                                />
                                <h4 className="text-2xl font-bold mt-4" style={{ fontFamily: `"${theme.headingFont}", serif`, color: theme.primaryColor }}>
                                    {cd.groom_full_name}
                                </h4>
                                <p className="text-xs mt-1.5 max-w-xs opacity-80 leading-relaxed">{cd.groom_parents}</p>
                                {cd.groom_instagram && (
                                    <span className="text-[11px] mt-1.5 font-medium opacity-70">{cd.groom_instagram}</span>
                                )}
                            </div>

                            <div className="text-3xl" style={{ fontFamily: `"${theme.scriptFont}", cursive`, color: theme.primaryColor }}>
                                &amp;
                            </div>

                            {/* Bride */}
                            <div className="flex flex-col items-center">
                                <PhotoSlotImage
                                    src={cd.bride_photo}
                                    alt={cd.bride_full_name}
                                    shape={cfg.photoShape || 'arch'}
                                    borderColor={theme.secondaryColor}
                                    className="w-36 h-44 shadow-lg"
                                />
                                <h4 className="text-2xl font-bold mt-4" style={{ fontFamily: `"${theme.headingFont}", serif`, color: theme.primaryColor }}>
                                    {cd.bride_full_name}
                                </h4>
                                <p className="text-xs mt-1.5 max-w-xs opacity-80 leading-relaxed">{cd.bride_parents}</p>
                                {cd.bride_instagram && (
                                    <span className="text-[11px] mt-1.5 font-medium opacity-70">{cd.bride_instagram}</span>
                                )}
                            </div>
                        </div>
                    </div>
                );

            case 'countdown':
                return (
                    <div className={`relative z-10 px-6 ${alignCls}`}>
                        <p className="text-[11px] uppercase tracking-[0.25em] opacity-80" style={{ color: theme.secondaryColor }}>
                            {cfg.subtitle || 'Save The Date'}
                        </p>
                        <h3 className="text-3xl mt-1" style={{ fontFamily: `"${theme.scriptFont}", cursive` }}>
                            {cfg.sectionTitle || 'Menuju Hari Bahagia'}
                        </h3>
                        <CountdownBoxes
                            targetDatetime={cd.main_event_datetime}
                            primaryColor={theme.secondaryColor}
                            surfaceColor="rgba(255,255,255,0.1)"
                            textColor={secTextColor}
                            mutedColor={secTextColor}
                        />
                    </div>
                );

            case 'events':
                return (
                    <div className={`relative z-10 px-5 ${alignCls}`}>
                        <h3 className="text-3xl mb-6" style={{ fontFamily: `"${theme.scriptFont}", cursive`, color: theme.primaryColor }}>
                            {cfg.sectionTitle || 'Rangkaian Acara'}
                        </h3>
                        <div className="space-y-4">
                            {(cd.events || []).map((ev, i) => (
                                <div
                                    key={i}
                                    className="p-5 rounded-2xl border shadow-sm text-center"
                                    style={{
                                        backgroundColor: theme.surfaceColor,
                                        borderColor: `${theme.primaryColor}30`,
                                        color: theme.textColor,
                                    }}
                                >
                                    <h4 className="text-xl font-bold" style={{ fontFamily: `"${theme.headingFont}", serif`, color: theme.primaryColor }}>
                                        {ev.title}
                                    </h4>
                                    <p className="text-xs font-semibold mt-2">{formatIndonesianDate(ev.date)}</p>
                                    <p className="text-xs opacity-80 mt-0.5">
                                        {ev.time_start}{ev.time_end ? ` – ${ev.time_end}` : ''}
                                    </p>
                                    <div className="my-3 border-t opacity-15" style={{ borderColor: theme.primaryColor }} />
                                    <p className="text-sm font-semibold">{ev.venue}</p>
                                    <p className="text-xs opacity-75 mt-1 leading-relaxed">{ev.address}</p>
                                    {ev.maps_url && (
                                        <a
                                            href={ev.maps_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            onClick={(e) => mode === 'studio' && e.preventDefault()}
                                            className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 rounded-full text-xs font-semibold text-white shadow"
                                            style={{ backgroundColor: theme.primaryColor }}
                                        >
                                            <span className="material-icons text-sm">location_on</span>
                                            <span>{cfg.buttonText || 'Buka Google Maps'}</span>
                                        </a>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                );

            case 'story':
                return (
                    <div className={`relative z-10 px-6 ${alignCls}`}>
                        <h3 className="text-3xl text-center mb-6" style={{ fontFamily: `"${theme.scriptFont}", cursive`, color: theme.primaryColor }}>
                            {cfg.sectionTitle || 'Cerita Kami'}
                        </h3>
                        <div className="space-y-4 border-l-2 pl-4 ml-2" style={{ borderColor: `${theme.primaryColor}45` }}>
                            {(cd.stories || []).map((st, idx) => (
                                <div key={idx} className="relative p-4 rounded-xl border shadow-sm text-left" style={{ backgroundColor: theme.surfaceColor, borderColor: `${theme.primaryColor}25`, color: theme.textColor }}>
                                    <span
                                        className="absolute -left-[25px] top-4 w-3.5 h-3.5 rounded-full border-2 border-white"
                                        style={{ backgroundColor: theme.primaryColor }}
                                    />
                                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: theme.primaryColor }}>
                                        {st.year}
                                    </span>
                                    <h4 className="font-bold text-sm mt-2" style={{ fontFamily: `"${theme.headingFont}", serif` }}>{st.title}</h4>
                                    <p className="text-xs opacity-80 mt-1 leading-relaxed">{st.description}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                );

            case 'gallery': {
                const imgs = cd.gallery || [];
                return (
                    <div className={`relative z-10 px-5 ${alignCls}`}>
                        <h3 className="text-3xl mb-5" style={{ fontFamily: `"${theme.scriptFont}", cursive`, color: theme.primaryColor }}>
                            {cfg.sectionTitle || 'Galeri Momen'}
                        </h3>
                        {imgs.length > 0 ? (
                            <div className={`grid gap-2.5 ${cfg.columns === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
                                {imgs.map((img, i) => {
                                    const url = getMediaUrl(typeof img === 'string' ? img : img.url);
                                    return (
                                        <button
                                            key={i}
                                            type="button"
                                            onClick={() => mode === 'public' && setLightboxUrl(url)}
                                            className="aspect-[4/5] rounded-xl overflow-hidden border shadow-sm group"
                                            style={{ borderColor: `${theme.primaryColor}25` }}
                                        >
                                            <img src={url} alt={`Galeri ${i + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                                        </button>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-2.5">
                                {[1, 2, 3, 4].map((n) => (
                                    <div key={n} className="aspect-[4/5] rounded-xl border-2 border-dashed flex flex-col items-center justify-center opacity-45" style={{ borderColor: theme.primaryColor }}>
                                        <span className="material-icons text-2xl">image</span>
                                        <span className="text-[10px] mt-1">Foto Galeri {n}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                );
            }

            case 'gift':
                return (
                    <div className={`relative z-10 px-5 ${alignCls}`}>
                        <h3 className="text-3xl" style={{ fontFamily: `"${theme.scriptFont}", cursive`, color: theme.primaryColor }}>
                            {cfg.sectionTitle || 'Tanda Kasih'}
                        </h3>
                        <p className="text-xs opacity-80 mt-2 max-w-sm mx-auto leading-relaxed">
                            {cfg.subtitle || 'Doa restu Anda merupakan karunia yang sangat berarti bagi kami.'}
                        </p>
                        <div className="space-y-3 mt-5">
                            {(cd.gifts || []).map((g, idx) => (
                                <div
                                    key={idx}
                                    className="p-4 rounded-2xl border shadow-sm text-left"
                                    style={{ backgroundColor: theme.surfaceColor, borderColor: `${theme.primaryColor}35`, color: theme.textColor }}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <div>
                                            <p className="text-xs font-bold uppercase tracking-wider" style={{ color: theme.primaryColor }}>{g.bank_name}</p>
                                            <p className="text-base font-bold tracking-wider mt-1">{g.account_number}</p>
                                            <p className="text-xs opacity-75">a.n. {g.account_holder}</p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleCopyBank(g.account_number, idx)}
                                            className="px-3 py-1.5 rounded-lg text-[11px] font-semibold text-white shrink-0"
                                            style={{ backgroundColor: theme.primaryColor }}
                                        >
                                            {copiedIdx === idx ? 'Tersalin!' : 'Salin'}
                                        </button>
                                    </div>
                                </div>
                            ))}
                            {cd.gift_address && (
                                <div className="p-4 rounded-2xl border text-left text-xs" style={{ backgroundColor: theme.surfaceColor, borderColor: `${theme.primaryColor}25`, color: theme.textColor }}>
                                    <p className="font-bold flex items-center gap-1" style={{ color: theme.primaryColor }}>
                                        <span className="material-icons text-sm">local_shipping</span> Alamat Pengiriman Kado
                                    </p>
                                    <p className="mt-1 opacity-80">{cd.gift_address}</p>
                                </div>
                            )}
                        </div>
                    </div>
                );

            case 'rsvp':
                return (
                    <div className={`relative z-10 px-5 ${alignCls}`}>
                        <h3 className="text-3xl" style={{ fontFamily: `"${theme.scriptFont}", cursive`, color: theme.primaryColor }}>
                            {cfg.sectionTitle || 'Konfirmasi Kehadiran & Ucapan'}
                        </h3>
                        <p className="text-xs opacity-80 mt-2 max-w-sm mx-auto">
                            {cfg.subtitle || 'Mohon konfirmasi kehadiran dan tuliskan doa terbaik Anda.'}
                        </p>
                        <form
                            onSubmit={handleRsvpSubmit}
                            className="mt-5 p-4 rounded-2xl border shadow-sm text-left space-y-3"
                            style={{ backgroundColor: theme.surfaceColor, borderColor: `${theme.primaryColor}30`, color: theme.textColor }}
                        >
                            <div>
                                <label className="block text-[11px] font-semibold mb-1">Nama Anda</label>
                                <input
                                    type="text"
                                    required
                                    disabled={mode === 'studio'}
                                    value={rsvpForm.guest_name}
                                    onChange={(e) => setRsvpForm((p) => ({ ...p, guest_name: e.target.value }))}
                                    placeholder="Nama lengkap tamu"
                                    className="w-full px-3 py-2 rounded-lg border text-xs bg-transparent"
                                    style={{ borderColor: `${theme.primaryColor}40` }}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-2.5">
                                <div>
                                    <label className="block text-[11px] font-semibold mb-1">Kehadiran</label>
                                    <select
                                        disabled={mode === 'studio'}
                                        value={rsvpForm.attendance}
                                        onChange={(e) => setRsvpForm((p) => ({ ...p, attendance: e.target.value }))}
                                        className="w-full px-3 py-2 rounded-lg border text-xs bg-transparent"
                                        style={{ borderColor: `${theme.primaryColor}40` }}
                                    >
                                        <option value="hadir">Hadir</option>
                                        <option value="tidak_hadir">Tidak Hadir</option>
                                        <option value="ragu">Masih Ragu</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[11px] font-semibold mb-1">Jumlah Tamu</label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="20"
                                        disabled={mode === 'studio'}
                                        value={rsvpForm.guest_count}
                                        onChange={(e) => setRsvpForm((p) => ({ ...p, guest_count: Number(e.target.value) || 1 }))}
                                        className="w-full px-3 py-2 rounded-lg border text-xs bg-transparent"
                                        style={{ borderColor: `${theme.primaryColor}40` }}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-[11px] font-semibold mb-1">Ucapan & Doa</label>
                                <textarea
                                    rows={3}
                                    disabled={mode === 'studio'}
                                    value={rsvpForm.message}
                                    onChange={(e) => setRsvpForm((p) => ({ ...p, message: e.target.value }))}
                                    placeholder="Tuliskan ucapan selamat & doa..."
                                    className="w-full px-3 py-2 rounded-lg border text-xs bg-transparent"
                                    style={{ borderColor: `${theme.primaryColor}40` }}
                                />
                            </div>
                            {rsvpFeedback && (
                                <p className={`text-xs font-medium ${rsvpFeedback.type === 'success' ? 'text-emerald-600' : 'text-red-500'}`}>
                                    {rsvpFeedback.text}
                                </p>
                            )}
                            <button
                                type="submit"
                                disabled={mode === 'studio' || submittingRsvp}
                                className="w-full py-2.5 rounded-xl text-xs font-bold text-white shadow disabled:opacity-60"
                                style={{ backgroundColor: theme.primaryColor }}
                            >
                                {submittingRsvp ? 'Mengirim...' : 'Kirim Konfirmasi & Ucapan'}
                            </button>
                        </form>

                        {/* Wishes Feed */}
                        <div className="mt-4 space-y-2.5 max-h-64 overflow-y-auto text-left">
                            {(rsvps.length > 0 ? rsvps : mode !== 'public' ? [
                                { id: 'sample-1', guest_name: 'H. Ridwan & Keluarga', attendance: 'hadir', message: 'Barakallahu lakuma wa baraka alaikuma. Semoga menjadi keluarga sakinah mawaddah warahmah.' },
                            ] : []).map((w) => (
                                <div
                                    key={w.id}
                                    className="p-3 rounded-xl border text-xs"
                                    style={{ backgroundColor: theme.surfaceColor, borderColor: `${theme.primaryColor}20`, color: theme.textColor }}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-bold">{w.guest_name}</span>
                                        <span
                                            className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                                            style={{ backgroundColor: `${theme.primaryColor}18`, color: theme.primaryColor }}
                                        >
                                            {w.attendance === 'hadir' ? 'Hadir' : w.attendance === 'tidak_hadir' ? 'Tidak Hadir' : 'Masih Ragu'}
                                        </span>
                                    </div>
                                    {w.message && <p className="mt-1 opacity-80 leading-relaxed">{w.message}</p>}
                                </div>
                            ))}
                        </div>
                    </div>
                );

            case 'closing':
                return (
                    <div className={`relative z-10 px-6 ${alignCls}`}>
                        <h3 className="text-3xl" style={{ fontFamily: `"${theme.scriptFont}", cursive` }}>
                            {cfg.thankYouTitle || 'Terima Kasih'}
                        </h3>
                        <p className="text-xs opacity-85 mt-3 max-w-sm mx-auto leading-relaxed">{cd.closing_text}</p>
                        {cd.turut_mengundang && (
                            <div className="mt-5 pt-4 border-t border-white/15">
                                <p className="text-[10px] uppercase tracking-widest opacity-70">Turut Mengundang</p>
                                <p className="text-xs font-medium mt-1">{cd.turut_mengundang}</p>
                            </div>
                        )}
                        <p className="text-2xl mt-5" style={{ fontFamily: `"${theme.scriptFont}", cursive`, color: theme.secondaryColor }}>
                            {coupleTitle}
                        </p>
                    </div>
                );

            case 'custom_canvas':
            default:
                return (
                    <div className="relative z-10 px-6 text-center pointer-events-none">
                        {mode === 'studio' && (!section.layers || section.layers.length === 0) && (
                            <div className="py-12 border-2 border-dashed rounded-2xl opacity-50" style={{ borderColor: theme.primaryColor }}>
                                <span className="material-icons text-3xl">drag_indicator</span>
                                <p className="text-xs font-semibold mt-1">Kanvas Bebas (Drag &amp; Drop elemen ke sini)</p>
                            </div>
                        )}
                    </div>
                );
        }
    };

    const borderFrameClass =
        theme.frameBorder === 'double'
            ? 'ring-4 ring-double'
            : theme.frameBorder === 'gold-line'
            ? 'ring-2'
            : '';

    return (
        <div
            className={`relative w-full overflow-hidden ${borderFrameClass}`}
            style={{
                backgroundColor: theme.bgColor,
                color: theme.textColor,
                fontFamily: `"${theme.bodyFont}", sans-serif`,
                '--tw-ring-color': theme.secondaryColor,
            }}
        >
            {/* Global Background Texture */}
            {theme.globalBgImage && (
                <div
                    className="absolute inset-0 pointer-events-none bg-cover bg-center"
                    style={{
                        backgroundImage: `url("${getMediaUrl(theme.globalBgImage)}")`,
                        opacity: theme.globalBgOpacity ?? 0.12,
                    }}
                />
            )}

            <div className="relative z-10">
                {renderedSections.map((section) => {
                    const secBg = section.bgColor || 'transparent';
                    const secText = section.textColor || theme.textColor;
                    const isSecSelected = mode === 'studio' && selectedSectionId === section.id && !selectedLayerId;

                    return (
                        <section
                            key={section.id}
                            ref={(el) => {
                                sectionRefs.current[section.id] = el;
                            }}
                            onClick={() => {
                                if (mode === 'studio') {
                                    onSelectSection?.(section.id);
                                    onSelectLayer?.(section.id, null);
                                }
                            }}
                            onDragOver={(e) => {
                                if (mode === 'studio') e.preventDefault();
                            }}
                            onDrop={(e) => {
                                if (mode !== 'studio' || !onDropNewLayer) return;
                                e.preventDefault();
                                const raw = e.dataTransfer.getData('application/x-invitation-layer');
                                if (!raw) return;
                                try {
                                    const payload = JSON.parse(raw);
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    const xPct = Math.max(2, Math.min(70, ((e.clientX - rect.left) / rect.width) * 100 - 15));
                                    const yPct = Math.max(2, Math.min(80, ((e.clientY - rect.top) / rect.height) * 100 - 8));
                                    onDropNewLayer(section.id, payload, Number(xPct.toFixed(1)), Number(yPct.toFixed(1)));
                                } catch {
                                    // ignore
                                }
                            }}
                            className={`relative overflow-hidden transition-all ${mode === 'studio' ? 'hover:ring-1 hover:ring-emerald-400/70' : ''} ${section.visible === false ? 'opacity-40 grayscale' : ''}`}
                            style={{
                                minHeight: `${section.minHeight || 300}px`,
                                paddingTop: `${section.paddingY ?? 44}px`,
                                paddingBottom: `${section.paddingY ?? 44}px`,
                                backgroundColor: secBg,
                                color: secText,
                                outline: isSecSelected ? '2px solid #059669' : undefined,
                            }}
                        >
                            {section.bgImage && (
                                <>
                                    <div
                                        className="absolute inset-0 bg-cover bg-center pointer-events-none"
                                        style={{ backgroundImage: `url("${getMediaUrl(section.bgImage)}")` }}
                                    />
                                    <div
                                        className="absolute inset-0 pointer-events-none"
                                        style={{ backgroundColor: `rgba(0,0,0,${section.bgOverlay ?? 0.25})` }}
                                    />
                                </>
                            )}

                            {/* Studio Label & Snap Guides */}
                            {mode === 'studio' && (
                                <div className="absolute top-1.5 left-2 z-40 px-2 py-0.5 rounded bg-black/55 text-white text-[10px] font-semibold pointer-events-none">
                                    {section.label} {section.visible === false ? '(Tersembunyi)' : ''}
                                </div>
                            )}
                            {mode === 'studio' && selectedSectionId === section.id && snapGuides.xCenter && (
                                <div className="absolute inset-y-0 left-1/2 w-px bg-emerald-400 z-50 pointer-events-none" />
                            )}
                            {mode === 'studio' && selectedSectionId === section.id && snapGuides.yCenter && (
                                <div className="absolute inset-x-0 top-1/2 h-px bg-emerald-400 z-50 pointer-events-none" />
                            )}

                            {/* Structured Content */}
                            {renderSectionBody(section, secText)}

                            {/* Freeform Drag & Drop Layers */}
                            {(section.layers || []).map((layer) => renderLayer(section, layer))}
                        </section>
                    );
                })}
            </div>

            {/* Gallery Lightbox */}
            {lightboxUrl && (
                <div
                    onClick={() => setLightboxUrl(null)}
                    className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
                >
                    <img src={lightboxUrl} alt="Preview" className="max-w-full max-h-[85vh] rounded-xl shadow-2xl object-contain" />
                </div>
            )}
        </div>
    );
};

export default InvitationCanvasRenderer;
