import React, { useState, useEffect, useRef } from 'react';
import { getMediaUrl } from '../../utils/mediaUtils';
import {
    DEFAULT_CLIENT_DATA,
    LAYER_FILTER_OPTIONS,
    formatIndonesianDate,
    getPhotoShapeStyle,
    resolveTokens,
} from './invitationDefaults';

const CountdownBoxes = ({
    targetDatetime,
    primaryColor,
    surfaceColor,
    textColor,
    mutedColor,
    daysLabel = 'Hari',
    hoursLabel = 'Jam',
    minutesLabel = 'Menit',
    secondsLabel = 'Detik',
    boxStyle = 'glass',
    showSeconds = true,
    expiredText = '',
}) => {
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

    if (timeLeft.passed && expiredText) {
        return (
            <div
                className="max-w-xs mx-auto mt-5 px-4 py-3 rounded-xl border text-xs font-bold"
                style={{ borderColor: `${primaryColor}55`, backgroundColor: surfaceColor || 'rgba(255,255,255,0.12)', color: textColor }}
            >
                {expiredText}
            </div>
        );
    }

    const items = [
        { label: daysLabel || 'Hari', val: timeLeft.days },
        { label: hoursLabel || 'Jam', val: timeLeft.hours },
        { label: minutesLabel || 'Menit', val: timeLeft.minutes },
        ...(showSeconds !== false ? [{ label: secondsLabel || 'Detik', val: timeLeft.seconds }] : []),
    ];

    const getBoxBg = () => {
        if (boxStyle === 'outline') return 'transparent';
        if (boxStyle === 'solid') return primaryColor;
        return surfaceColor || 'rgba(255,255,255,0.12)';
    };

    const boxValColor = boxStyle === 'solid' ? '#FFFFFF' : textColor;

    return (
        <div className={`grid ${items.length === 3 ? 'grid-cols-3' : 'grid-cols-4'} gap-2.5 max-w-xs mx-auto mt-5`}>
            {items.map((item) => (
                <div
                    key={item.label}
                    className="rounded-xl py-3 px-2 text-center shadow-sm border"
                    style={{
                        backgroundColor: getBoxBg(),
                        borderColor: boxStyle === 'outline' ? primaryColor : `${primaryColor}40`,
                    }}
                >
                    <div className="text-2xl font-bold leading-none" style={{ color: boxValColor }}>
                        {String(item.val).padStart(2, '0')}
                    </div>
                    <div className="text-[10px] uppercase tracking-wider mt-1.5" style={{ color: boxStyle === 'solid' ? '#FFFFFF' : (mutedColor || textColor), opacity: 0.85 }}>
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
    const strokeColor = borderColor || '#D4AF37';
    return (
        <div
            className={`overflow-hidden relative flex items-center justify-center ${className}`}
            style={{
                ...shapeStyle,
                border: `3px solid ${strokeColor}`,
                background: resolved
                    ? 'rgba(0,0,0,0.08)'
                    : `radial-gradient(circle at 50% 35%, ${strokeColor}26, rgba(0,0,0,0.16))`,
                ...style,
            }}
        >
            {resolved ? (
                <img src={resolved} alt={alt || 'Foto'} className="w-full h-full object-cover" />
            ) : (
                <svg viewBox="0 0 160 200" className="w-full h-full p-4 opacity-85" fill="none">
                    <circle cx="62" cy="76" r="18" stroke={strokeColor} strokeWidth="2.2" fill={strokeColor} fillOpacity="0.14" />
                    <path d="M32 146 C32 118, 92 118, 92 146" stroke={strokeColor} strokeWidth="2.2" fill={strokeColor} fillOpacity="0.12" />
                    <circle cx="100" cy="82" r="16" stroke={strokeColor} strokeWidth="2.2" fill={strokeColor} fillOpacity="0.14" />
                    <path d="M72 146 C72 120, 128 120, 128 146" stroke={strokeColor} strokeWidth="2.2" fill={strokeColor} fillOpacity="0.12" />
                    <path d="M80 42 C84 34, 95 36, 95 45 C95 54, 80 62, 80 62 C80 62, 65 54, 65 45 C65 36, 76 34, 80 42 Z" fill={strokeColor} fillOpacity="0.45" />
                </svg>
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
    const [rsvpForm, setRsvpForm] = useState({
        guest_name: guestName !== 'Tamu Undangan' ? guestName : '',
        guest_relation: '',
        attendance: 'hadir',
        guest_count: 1,
        message: '',
    });
    const [rsvpFilter, setRsvpFilter] = useState('all');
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

    // Load Google Fonts dynamically (global theme fonts + any per-layer custom Google Font)
    const layerCustomFontsKey = (sections || [])
        .flatMap((s) => (s.layers || []).map((l) => l.style?.fontFamily))
        .filter((f) => f && !['script', 'heading', 'body'].includes(f))
        .join('|');

    useEffect(() => {
        const extraFonts = layerCustomFontsKey ? layerCustomFontsKey.split('|') : [];
        const fonts = Array.from(new Set([theme.headingFont, theme.scriptFont, theme.bodyFont, ...extraFonts].filter(Boolean)));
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
    }, [theme.headingFont, theme.scriptFont, theme.bodyFont, layerCustomFontsKey]);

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
        if (layer.locked) return;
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
        if (fontKey) return `"${fontKey}", serif`;
        return `"${theme.bodyFont}", sans-serif`;
    };

    const getLayerFilterCss = (st) => {
        const parts = [];
        if (st.filterPreset && st.filterPreset !== 'none') {
            const found = LAYER_FILTER_OPTIONS.find((f) => f.key === st.filterPreset);
            if (found?.css) parts.push(found.css);
        }
        if (st.shadow) parts.push('drop-shadow(0 6px 12px rgba(0,0,0,0.28))');
        return parts.length > 0 ? parts.join(' ') : undefined;
    };

    const renderLayer = (section, layer) => {
        if (layer.hidden && mode !== 'studio') return null;
        const isSelected = mode === 'studio' && selectedSectionId === section.id && selectedLayerId === layer.id;
        const st = layer.style || {};
        const animClass =
            mode !== 'studio' && layer.animation && layer.animation !== 'none'
                ? `inv-anim-${layer.animation}`
                : '';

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
                        mixBlendMode: st.blendMode && st.blendMode !== 'normal' ? st.blendMode : undefined,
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
        } else if (layer.type === 'divider') {
            const lineColor = st.lineColor || theme.secondaryColor || '#D4AF37';
            const lineWidth = st.lineWidth ?? 2;
            const lineStyle = st.lineStyle || 'solid';
            inner = (
                <div className="w-full h-full flex items-center justify-center gap-2 pointer-events-none">
                    <div className="flex-1" style={{ borderTop: `${lineWidth}px ${lineStyle} ${lineColor}` }} />
                    {st.withDiamond !== false && (
                        <span
                            className="inline-block w-2.5 h-2.5 rotate-45 shrink-0"
                            style={{ backgroundColor: lineColor }}
                        />
                    )}
                    <div className="flex-1" style={{ borderTop: `${lineWidth}px ${lineStyle} ${lineColor}` }} />
                </div>
            );
        } else if (layer.type === 'shape') {
            const shapeBg =
                st.bgMode === 'gradient' && st.bgGradientTo
                    ? `linear-gradient(${st.bgGradientAngle ?? 135}deg, ${st.bgColor || 'rgba(255,255,255,0.2)'}, ${st.bgGradientTo})`
                    : undefined;
            const shapeRadius =
                st.shapeType === 'circle' || st.shapeType === 'pill'
                    ? '9999px'
                    : st.shapeType === 'arch'
                    ? '9999px 9999px 16px 16px'
                    : `${st.borderRadius ?? 16}px`;
            inner = (
                <div
                    className="w-full h-full pointer-events-none"
                    style={{
                        backgroundColor: shapeBg ? undefined : (st.bgColor || 'rgba(255,255,255,0.12)'),
                        background: shapeBg,
                        border: `${st.borderWidth ?? 1}px ${st.borderStyle || 'solid'} ${st.borderColor || theme.secondaryColor}`,
                        borderRadius: shapeRadius,
                        backdropFilter: st.backdropBlur ? `blur(${st.backdropBlur}px)` : undefined,
                        WebkitBackdropFilter: st.backdropBlur ? `blur(${st.backdropBlur}px)` : undefined,
                        boxShadow: st.shadow ? '0 10px 28px rgba(0,0,0,0.18)' : undefined,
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
                        border: st.borderWidth ? `${st.borderWidth}px solid ${st.borderColor || 'transparent'}` : undefined,
                    }}
                >
                    {resolveTokens(layer.text || 'Tombol', cd, guestName)}
                </button>
            );
        } else {
            inner = (
                <div
                    className="w-full h-full flex items-center justify-center break-words select-none pointer-events-none"
                    style={{
                        fontFamily: getLayerFontFamily(st.fontFamily),
                        fontSize: `${st.fontSize || 24}px`,
                        fontWeight: st.fontWeight || '600',
                        fontStyle: st.italic ? 'italic' : 'normal',
                        textTransform: st.textTransform || 'none',
                        color: st.color || section.textColor || theme.textColor,
                        textAlign: st.textAlign || 'center',
                        letterSpacing: `${st.letterSpacing || 0}px`,
                        lineHeight: st.lineHeight || 1.25,
                        backgroundColor: st.bgColor || 'transparent',
                        borderRadius: st.borderRadius ? `${st.borderRadius}px` : undefined,
                        border: st.borderWidth ? `${st.borderWidth}px solid ${st.borderColor || theme.secondaryColor}` : undefined,
                        padding: st.padding ? `${st.padding}px` : '2px 4px',
                        textShadow: st.textShadow ? '0 2px 8px rgba(0,0,0,0.35)' : undefined,
                    }}
                >
                    <span className="w-full whitespace-pre-line">{resolveTokens(layer.text || '', cd, guestName)}</span>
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
                className={`absolute ${mode === 'studio' ? (layer.locked ? 'cursor-not-allowed group' : 'cursor-move group') : ''}`}
                style={{
                    left: `${layer.x ?? 10}%`,
                    top: `${layer.y ?? 10}%`,
                    width: `${layer.w ?? 30}%`,
                    height: `${layer.h ?? 20}%`,
                    transform: `rotate(${layer.rotation || 0}deg) scaleX(${layer.flipX ? -1 : 1}) scaleY(${layer.flipY ? -1 : 1})`,
                    opacity: layer.hidden ? 0.25 : (layer.opacity ?? 1),
                    zIndex: layer.zIndex || 10,
                    filter: getLayerFilterCss(st),
                    outline: isSelected ? `2px solid ${layer.locked ? '#f59e0b' : '#10b981'}` : mode === 'studio' ? '1px dashed transparent' : 'none',
                }}
            >
                <div className={`w-full h-full ${animClass}`}>
                    {inner}
                </div>
                {mode === 'studio' && (
                    <>
                        <div className={`absolute -top-5 left-0 px-1.5 py-0.5 rounded text-[9px] font-bold ${layer.locked ? 'bg-amber-600' : 'bg-emerald-600'} text-white whitespace-nowrap shadow ${isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-90'} pointer-events-none`}>
                            {layer.locked ? '🔒 ' : ''}{layer.hidden ? '👁 ' : ''}{layer.name}
                        </div>
                        {isSelected && !layer.locked && (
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
        const secAccent = section.accentColor || theme.primaryColor;
        const secCardBg = section.cardBgColor || theme.surfaceColor;
        const alignCls = section.align === 'left' ? 'text-left' : section.align === 'right' ? 'text-right' : 'text-center';
        const coupleTitle = `${cd.groom_nickname || 'Andi'} & ${cd.bride_nickname || 'Sari'}`;
        const formattedMainDate = formatIndonesianDate(cd.main_event_datetime || cd.events?.[0]?.date);

        const renderCustomListBlock = () => {
            const listItems = cfg.customListItems || [];
            if (!cfg.customListTitle && listItems.length === 0) return null;
            return (
                <div className={`mt-5 space-y-2.5 ${alignCls}`}>
                    {cfg.customListTitle && (
                        <h4 className="text-lg font-bold" style={{ fontFamily: `"${theme.headingFont}", serif`, color: secAccent }}>
                            {resolveTokens(cfg.customListTitle, cd, guestName)}
                        </h4>
                    )}
                    <div className="space-y-2 text-left">
                        {listItems.map((item, idx) => (
                            <div
                                key={idx}
                                className="p-3 rounded-xl border shadow-sm flex items-start gap-2.5"
                                style={{ backgroundColor: secCardBg, borderColor: `${secAccent}28`, color: theme.textColor }}
                            >
                                <span className="material-icons text-base mt-0.5 shrink-0" style={{ color: secAccent }}>
                                    {item.icon || 'check_circle'}
                                </span>
                                <div className="min-w-0">
                                    <p className="text-xs font-bold">{resolveTokens(item.title || '', cd, guestName)}</p>
                                    {item.subtitle && (
                                        <p className="text-[11px] opacity-80 mt-0.5 leading-relaxed">
                                            {resolveTokens(item.subtitle, cd, guestName)}
                                        </p>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            );
        };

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
                            {cfg.titleOverride ? resolveTokens(cfg.titleOverride, cd, guestName) : coupleTitle}
                        </h1>
                        <p className="text-xs tracking-[0.18em] uppercase mt-2 opacity-85">
                            {cfg.dateOverride ? resolveTokens(cfg.dateOverride, cd, guestName) : formattedMainDate}
                        </p>

                        {cfg.showGuestName !== false && (
                            <div
                                className="mt-7 px-6 py-4 rounded-2xl border backdrop-blur-sm max-w-xs w-full"
                                style={{
                                    borderColor: `${theme.secondaryColor}55`,
                                    backgroundColor: 'rgba(255,255,255,0.08)',
                                }}
                            >
                                <p className="text-[11px] opacity-80">{cfg.guestLabel || 'Kepada Yth. Bapak/Ibu/Saudara/i:'}</p>
                                <p className="text-base font-semibold mt-1" style={{ fontFamily: `"${theme.headingFont}", serif` }}>
                                    {guestName || 'Tamu Undangan'}
                                </p>
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={() => mode === 'public' && onOpenInvitation?.()}
                            className="mt-6 px-7 py-3 rounded-full text-xs font-bold uppercase tracking-widest shadow-lg flex items-center gap-2 transition-transform hover:scale-105 active:scale-95"
                            style={{ backgroundColor: cfg.buttonBgColor || secAccent, color: cfg.buttonTextColor || '#FFFFFF' }}
                        >
                            <span className="material-icons text-sm">mail_outline</span>
                            <span>{cfg.buttonText || 'Buka Undangan'}</span>
                        </button>
                        {renderCustomListBlock()}
                    </div>
                );

            case 'hero':
                return (
                    <div className={`relative z-10 px-6 ${alignCls}`}>
                        <p className="text-[11px] uppercase tracking-[0.28em] font-semibold" style={{ color: secAccent }}>
                            {cfg.eyebrow || 'Walimatul Ursy'}
                        </p>
                        <h2
                            className="text-4xl sm:text-5xl mt-3"
                            style={{ fontFamily: `"${theme.scriptFont}", cursive`, color: secAccent }}
                        >
                            {cfg.titleOverride ? resolveTokens(cfg.titleOverride, cd, guestName) : coupleTitle}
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
                                    borderColor: `${secAccent}55`,
                                    backgroundColor: `${secAccent}12`,
                                    color: secTextColor,
                                }}
                            >
                                {formattedMainDate}
                            </div>
                        )}
                        <p className="text-xs leading-relaxed mt-5 max-w-sm mx-auto opacity-85">
                            {cfg.greetingOverride || cd.opening_greeting}
                            <br />
                            {cfg.openingTextOverride || cd.opening_text}
                        </p>
                        {renderCustomListBlock()}
                    </div>
                );

            case 'quote': {
                const quoteText = cfg.quoteText || cd.quote_text;
                const quoteSource = cfg.quoteSource !== undefined && cfg.quoteSource !== '' ? cfg.quoteSource : cd.quote_source;
                return (
                    <div className={`relative z-10 px-6 max-w-md mx-auto ${alignCls}`}>
                        <div
                            className={cfg.quoteStyle === 'card' ? 'p-5 rounded-2xl border shadow-sm' : ''}
                            style={
                                cfg.quoteStyle === 'card'
                                    ? { backgroundColor: secCardBg, borderColor: `${secAccent}30`, color: theme.textColor }
                                    : undefined
                            }
                        >
                            {cfg.showOrnament !== false && (
                                <span className="material-icons text-3xl opacity-50" style={{ color: secAccent }}>
                                    format_quote
                                </span>
                            )}
                            <p
                                className="text-sm sm:text-base italic leading-relaxed mt-2"
                                style={{ fontFamily: `"${theme.headingFont}", serif` }}
                            >
                                "{resolveTokens(quoteText, cd, guestName)}"
                            </p>
                            {quoteSource && (
                                <p className="text-xs font-bold tracking-widest uppercase mt-3" style={{ color: secAccent }}>
                                    — {quoteSource} —
                                </p>
                            )}
                        </div>
                        {renderCustomListBlock()}
                    </div>
                );
            }

            case 'couple': {
                const isGrid = cfg.layout === 'grid';
                return (
                    <div className={`relative z-10 px-6 ${alignCls}`}>
                        <h3
                            className="text-3xl"
                            style={{ fontFamily: `"${theme.scriptFont}", cursive`, color: secAccent }}
                        >
                            {cfg.sectionTitle || 'Mempelai'}
                        </h3>
                        {cfg.subtitle && <p className="text-xs opacity-75 mt-1">{cfg.subtitle}</p>}
                        <div className={`mt-6 ${isGrid ? 'grid grid-cols-2 gap-4 items-start' : 'space-y-8'}`}>
                            {/* Groom */}
                            <div className="flex flex-col items-center">
                                <PhotoSlotImage
                                    src={cd.groom_photo}
                                    alt={cd.groom_full_name}
                                    shape={cfg.photoShape || 'arch'}
                                    borderColor={theme.secondaryColor}
                                    className={`${isGrid ? 'w-28 h-36' : 'w-36 h-44'} shadow-lg`}
                                />
                                <h4 className={`${isGrid ? 'text-base' : 'text-2xl'} font-bold mt-3`} style={{ fontFamily: `"${theme.headingFont}", serif`, color: secAccent }}>
                                    {cfg.groomNameOverride || cd.groom_full_name}
                                </h4>
                                <p className="text-[11px] mt-1 max-w-xs opacity-80 leading-relaxed">{cd.groom_parents}</p>
                                {cd.groom_instagram && (
                                    <span className="text-[10px] mt-1 font-medium opacity-70">{cd.groom_instagram}</span>
                                )}
                            </div>

                            {!isGrid && (
                                <div className="text-3xl" style={{ fontFamily: `"${theme.scriptFont}", cursive`, color: secAccent }}>
                                    &amp;
                                </div>
                            )}

                            {/* Bride */}
                            <div className="flex flex-col items-center">
                                <PhotoSlotImage
                                    src={cd.bride_photo}
                                    alt={cd.bride_full_name}
                                    shape={cfg.photoShape || 'arch'}
                                    borderColor={theme.secondaryColor}
                                    className={`${isGrid ? 'w-28 h-36' : 'w-36 h-44'} shadow-lg`}
                                />
                                <h4 className={`${isGrid ? 'text-base' : 'text-2xl'} font-bold mt-3`} style={{ fontFamily: `"${theme.headingFont}", serif`, color: secAccent }}>
                                    {cfg.brideNameOverride || cd.bride_full_name}
                                </h4>
                                <p className="text-[11px] mt-1 max-w-xs opacity-80 leading-relaxed">{cd.bride_parents}</p>
                                {cd.bride_instagram && (
                                    <span className="text-[10px] mt-1 font-medium opacity-70">{cd.bride_instagram}</span>
                                )}
                            </div>
                        </div>
                        {renderCustomListBlock()}
                    </div>
                );
            }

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
                            targetDatetime={cfg.targetDatetime || cd.main_event_datetime}
                            primaryColor={section.accentColor || theme.secondaryColor}
                            surfaceColor={section.cardBgColor || 'rgba(255,255,255,0.1)'}
                            textColor={secTextColor}
                            mutedColor={secTextColor}
                            daysLabel={cfg.daysLabel}
                            hoursLabel={cfg.hoursLabel}
                            minutesLabel={cfg.minutesLabel}
                            secondsLabel={cfg.secondsLabel}
                            boxStyle={cfg.boxStyle || 'glass'}
                            showSeconds={cfg.showSeconds !== false}
                            expiredText={cfg.expiredText || ''}
                        />
                        {renderCustomListBlock()}
                    </div>
                );

            case 'events': {
                const eventItems = cfg.useBlockItems && Array.isArray(cfg.items) ? cfg.items : (cd.events || []);
                return (
                    <div className={`relative z-10 px-5 ${alignCls}`}>
                        <h3 className="text-3xl mb-6" style={{ fontFamily: `"${theme.scriptFont}", cursive`, color: secAccent }}>
                            {cfg.sectionTitle || 'Rangkaian Acara'}
                        </h3>
                        <div className="space-y-4">
                            {eventItems.map((ev, i) => (
                                <div
                                    key={i}
                                    className="p-5 rounded-2xl border shadow-sm text-center"
                                    style={{
                                        backgroundColor: secCardBg,
                                        borderColor: `${secAccent}30`,
                                        color: theme.textColor,
                                    }}
                                >
                                    <h4 className="text-xl font-bold" style={{ fontFamily: `"${theme.headingFont}", serif`, color: secAccent }}>
                                        {ev.title}
                                    </h4>
                                    <p className="text-xs font-semibold mt-2">{formatIndonesianDate(ev.date)}</p>
                                    <p className="text-xs opacity-80 mt-0.5">
                                        {ev.time_start}{ev.time_end ? ` – ${ev.time_end}` : ''}
                                    </p>
                                    <div className="my-3 border-t opacity-15" style={{ borderColor: secAccent }} />
                                    <p className="text-sm font-semibold">{ev.venue}</p>
                                    <p className="text-xs opacity-75 mt-1 leading-relaxed">{ev.address}</p>
                                    {ev.maps_url && (
                                        <a
                                            href={ev.maps_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            onClick={(e) => mode === 'studio' && e.preventDefault()}
                                            className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 rounded-full text-xs font-semibold text-white shadow"
                                            style={{ backgroundColor: secAccent }}
                                        >
                                            <span className="material-icons text-sm">location_on</span>
                                            <span>{cfg.buttonText || 'Buka Google Maps'}</span>
                                        </a>
                                    )}
                                </div>
                            ))}
                        </div>
                        {renderCustomListBlock()}
                    </div>
                );
            }

            case 'story': {
                const storyItems = cfg.useBlockItems && Array.isArray(cfg.items) ? cfg.items : (cd.stories || []);
                return (
                    <div className={`relative z-10 px-6 ${alignCls}`}>
                        <h3 className="text-3xl text-center mb-6" style={{ fontFamily: `"${theme.scriptFont}", cursive`, color: secAccent }}>
                            {cfg.sectionTitle || 'Cerita Kami'}
                        </h3>
                        <div className="space-y-4 border-l-2 pl-4 ml-2" style={{ borderColor: `${secAccent}45` }}>
                            {storyItems.map((st, idx) => (
                                <div key={idx} className="relative p-4 rounded-xl border shadow-sm text-left" style={{ backgroundColor: secCardBg, borderColor: `${secAccent}25`, color: theme.textColor }}>
                                    <span
                                        className="absolute -left-[25px] top-4 w-3.5 h-3.5 rounded-full border-2 border-white"
                                        style={{ backgroundColor: secAccent }}
                                    />
                                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: secAccent }}>
                                        {st.year}
                                    </span>
                                    <h4 className="font-bold text-sm mt-2" style={{ fontFamily: `"${theme.headingFont}", serif` }}>{st.title}</h4>
                                    <p className="text-xs opacity-80 mt-1 leading-relaxed">{st.description}</p>
                                </div>
                            ))}
                        </div>
                        {renderCustomListBlock()}
                    </div>
                );
            }

            case 'gallery': {
                const imgs = cfg.useBlockItems && Array.isArray(cfg.items) ? cfg.items : (cd.gallery || []);
                const aspectCls =
                    cfg.aspectRatio === '1/1'
                        ? 'aspect-square'
                        : cfg.aspectRatio === '16/9'
                        ? 'aspect-video'
                        : 'aspect-[4/5]';
                return (
                    <div className={`relative z-10 px-5 ${alignCls}`}>
                        <h3 className="text-3xl mb-5" style={{ fontFamily: `"${theme.scriptFont}", cursive`, color: secAccent }}>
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
                                            className={`${aspectCls} rounded-xl overflow-hidden border shadow-sm group`}
                                            style={{ borderColor: `${secAccent}25` }}
                                        >
                                            <img src={url} alt={`Galeri ${i + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                                        </button>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className={`grid gap-2.5 ${cfg.columns === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
                                {[1, 2, 3, 4].map((n) => (
                                    <div key={n} className={`${aspectCls} rounded-xl border-2 border-dashed flex flex-col items-center justify-center opacity-45`} style={{ borderColor: secAccent }}>
                                        <span className="material-icons text-2xl">image</span>
                                        <span className="text-[10px] mt-1">Foto Galeri {n}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                        {renderCustomListBlock()}
                    </div>
                );
            }

            case 'gift': {
                const giftItems = cfg.useBlockItems && Array.isArray(cfg.items) ? cfg.items : (cd.gifts || []);
                const giftAddress = cfg.giftAddress !== undefined && cfg.giftAddress !== '' ? cfg.giftAddress : cd.gift_address;
                return (
                    <div className={`relative z-10 px-5 ${alignCls}`}>
                        <h3 className="text-3xl" style={{ fontFamily: `"${theme.scriptFont}", cursive`, color: secAccent }}>
                            {cfg.sectionTitle || 'Tanda Kasih'}
                        </h3>
                        <p className="text-xs opacity-80 mt-2 max-w-sm mx-auto leading-relaxed">
                            {cfg.subtitle || 'Doa restu Anda merupakan karunia yang sangat berarti bagi kami.'}
                        </p>
                        <div className="space-y-3 mt-5">
                            {giftItems.map((g, idx) => (
                                <div
                                    key={idx}
                                    className="p-4 rounded-2xl border shadow-sm text-left"
                                    style={{ backgroundColor: secCardBg, borderColor: `${secAccent}35`, color: theme.textColor }}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <div>
                                            <p className="text-xs font-bold uppercase tracking-wider" style={{ color: secAccent }}>{g.bank_name}</p>
                                            <p className="text-base font-bold tracking-wider mt-1">{g.account_number}</p>
                                            <p className="text-xs opacity-75">a.n. {g.account_holder}</p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleCopyBank(g.account_number, idx)}
                                            className="px-3 py-1.5 rounded-lg text-[11px] font-semibold text-white shrink-0"
                                            style={{ backgroundColor: secAccent }}
                                        >
                                            {copiedIdx === idx ? 'Tersalin!' : 'Salin'}
                                        </button>
                                    </div>
                                </div>
                            ))}
                            {giftAddress && (
                                <div className="p-4 rounded-2xl border text-left text-xs" style={{ backgroundColor: secCardBg, borderColor: `${secAccent}25`, color: theme.textColor }}>
                                    <p className="font-bold flex items-center gap-1" style={{ color: secAccent }}>
                                        <span className="material-icons text-sm">local_shipping</span> Alamat Pengiriman Kado
                                    </p>
                                    <p className="mt-1 opacity-80">{giftAddress}</p>
                                </div>
                            )}
                        </div>
                        {renderCustomListBlock()}
                    </div>
                );
            }

            case 'rsvp': {
                const displayRsvps =
                    rsvps.length > 0
                        ? rsvps
                        : mode !== 'public'
                        ? [
                              {
                                  id: 'sample-1',
                                  guest_name: 'H. Ridwan & Keluarga',
                                  guest_relation: 'Keluarga Besar',
                                  attendance: 'hadir',
                                  guest_count: 2,
                                  message: 'Barakallahu lakuma wa baraka alaikuma. Semoga menjadi keluarga sakinah mawaddah warahmah.',
                                  created_at: new Date().toISOString(),
                              },
                              {
                                  id: 'sample-2',
                                  guest_name: 'Nadia Putri',
                                  guest_relation: 'Sahabat Kuliah',
                                  attendance: 'ragu',
                                  guest_count: 1,
                                  message: 'Selamat menempuh hidup baru! InsyaAllah diusahakan hadir, doa terbaik untuk kalian berdua.',
                                  created_at: new Date().toISOString(),
                              },
                          ]
                        : [];

                const hadirItems = displayRsvps.filter((w) => w.attendance === 'hadir');
                const hadirGuestsTotal = hadirItems.reduce((sum, w) => sum + (Number(w.guest_count) || 1), 0);
                const tidakHadirCount = displayRsvps.filter((w) => w.attendance === 'tidak_hadir').length;
                const raguCount = displayRsvps.filter((w) => w.attendance === 'ragu').length;
                const filteredWishes =
                    rsvpFilter === 'all'
                        ? displayRsvps
                        : displayRsvps.filter((w) => w.attendance === rsvpFilter);

                return (
                    <div className={`relative z-10 px-5 ${alignCls}`}>
                        <h3 className="text-3xl" style={{ fontFamily: `"${theme.scriptFont}", cursive`, color: secAccent }}>
                            {cfg.sectionTitle || 'Konfirmasi Kehadiran & Ucapan'}
                        </h3>
                        <p className="text-xs opacity-80 mt-2 max-w-sm mx-auto leading-relaxed">
                            {cfg.subtitle || 'Mohon konfirmasi kehadiran dan tuliskan ucapan doa terbaik Anda.'}
                        </p>

                        {/* Real-Time Attendance Stats */}
                        {cfg.showStats !== false && (
                            <div className="grid grid-cols-3 gap-2 mt-4 max-w-sm mx-auto">
                                <div
                                    className="rounded-xl p-2.5 border text-center"
                                    style={{ backgroundColor: secCardBg, borderColor: `${secAccent}28`, color: theme.textColor }}
                                >
                                    <div className="text-lg font-extrabold leading-none" style={{ color: '#059669' }}>
                                        {hadirItems.length}
                                    </div>
                                    <div className="text-[10px] font-bold mt-1 opacity-80">Akan Hadir</div>
                                    <div className="text-[9px] opacity-60">{hadirGuestsTotal} Orang</div>
                                </div>
                                <div
                                    className="rounded-xl p-2.5 border text-center"
                                    style={{ backgroundColor: secCardBg, borderColor: `${secAccent}28`, color: theme.textColor }}
                                >
                                    <div className="text-lg font-extrabold leading-none" style={{ color: '#d97706' }}>
                                        {raguCount}
                                    </div>
                                    <div className="text-[10px] font-bold mt-1 opacity-80">Masih Ragu</div>
                                    <div className="text-[9px] opacity-60">Responden</div>
                                </div>
                                <div
                                    className="rounded-xl p-2.5 border text-center"
                                    style={{ backgroundColor: secCardBg, borderColor: `${secAccent}28`, color: theme.textColor }}
                                >
                                    <div className="text-lg font-extrabold leading-none" style={{ color: '#e11d48' }}>
                                        {tidakHadirCount}
                                    </div>
                                    <div className="text-[10px] font-bold mt-1 opacity-80">Tidak Hadir</div>
                                    <div className="text-[9px] opacity-60">Kirim Doa</div>
                                </div>
                            </div>
                        )}

                        <form
                            onSubmit={handleRsvpSubmit}
                            className="mt-4 p-4 rounded-2xl border shadow-sm text-left space-y-3"
                            style={{ backgroundColor: secCardBg, borderColor: `${secAccent}30`, color: theme.textColor }}
                        >
                            <div>
                                <label className="block text-[11px] font-semibold mb-1">Nama Anda *</label>
                                <input
                                    type="text"
                                    required
                                    disabled={mode === 'studio'}
                                    value={rsvpForm.guest_name}
                                    onChange={(e) => setRsvpForm((p) => ({ ...p, guest_name: e.target.value }))}
                                    placeholder="Nama lengkap tamu"
                                    className="w-full px-3 py-2 rounded-lg border text-xs bg-transparent"
                                    style={{ borderColor: `${secAccent}40` }}
                                />
                            </div>

                            {cfg.showRelationField !== false && (
                                <div>
                                    <label className="block text-[11px] font-semibold mb-1">Hubungan / Asal (Opsional)</label>
                                    <input
                                        type="text"
                                        disabled={mode === 'studio'}
                                        value={rsvpForm.guest_relation || ''}
                                        onChange={(e) => setRsvpForm((p) => ({ ...p, guest_relation: e.target.value }))}
                                        placeholder="Misal: Keluarga, Sahabat, Rekan Kerja"
                                        className="w-full px-3 py-2 rounded-lg border text-xs bg-transparent"
                                        style={{ borderColor: `${secAccent}40` }}
                                    />
                                </div>
                            )}

                            <div>
                                <label className="block text-[11px] font-semibold mb-1.5">Konfirmasi Kehadiran *</label>
                                <div className="grid grid-cols-3 gap-1.5">
                                    {[
                                        { key: 'hadir', label: 'Akan Hadir', icon: 'check_circle', activeBg: '#059669' },
                                        { key: 'tidak_hadir', label: 'Tidak Hadir', icon: 'cancel', activeBg: '#e11d48' },
                                        { key: 'ragu', label: 'Masih Ragu', icon: 'help', activeBg: '#d97706' },
                                    ].map((opt) => {
                                        const selected = rsvpForm.attendance === opt.key;
                                        return (
                                            <button
                                                key={opt.key}
                                                type="button"
                                                disabled={mode === 'studio'}
                                                onClick={() => setRsvpForm((p) => ({ ...p, attendance: opt.key }))}
                                                className="py-2 px-1.5 rounded-xl border text-[10px] font-bold flex flex-col items-center justify-center gap-0.5 transition"
                                                style={{
                                                    backgroundColor: selected ? opt.activeBg : 'transparent',
                                                    borderColor: selected ? opt.activeBg : `${secAccent}40`,
                                                    color: selected ? '#FFFFFF' : theme.textColor,
                                                }}
                                            >
                                                <span className="material-icons text-sm">{opt.icon}</span>
                                                <span>{opt.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {cfg.showGuestCount !== false && rsvpForm.attendance !== 'tidak_hadir' && (
                                <div className="flex items-center justify-between gap-2 py-1">
                                    <label className="text-[11px] font-semibold">Jumlah Tamu yang Hadir</label>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            disabled={mode === 'studio' || rsvpForm.guest_count <= 1}
                                            onClick={() => setRsvpForm((p) => ({ ...p, guest_count: Math.max(1, (p.guest_count || 1) - 1) }))}
                                            className="w-7 h-7 rounded-lg border font-bold flex items-center justify-center disabled:opacity-40"
                                            style={{ borderColor: `${secAccent}45` }}
                                        >
                                            -
                                        </button>
                                        <span className="w-8 text-center text-xs font-extrabold">{rsvpForm.guest_count || 1}</span>
                                        <button
                                            type="button"
                                            disabled={mode === 'studio' || rsvpForm.guest_count >= 20}
                                            onClick={() => setRsvpForm((p) => ({ ...p, guest_count: Math.min(20, (p.guest_count || 1) + 1) }))}
                                            className="w-7 h-7 rounded-lg border font-bold flex items-center justify-center disabled:opacity-40"
                                            style={{ borderColor: `${secAccent}45` }}
                                        >
                                            +
                                        </button>
                                    </div>
                                </div>
                            )}

                            <div>
                                <label className="block text-[11px] font-semibold mb-1">Ucapan &amp; Doa untuk Mempelai</label>
                                <textarea
                                    rows={3}
                                    disabled={mode === 'studio'}
                                    value={rsvpForm.message}
                                    onChange={(e) => setRsvpForm((p) => ({ ...p, message: e.target.value }))}
                                    placeholder="Tuliskan ucapan selamat & doa terbaik Anda..."
                                    className="w-full px-3 py-2 rounded-lg border text-xs bg-transparent"
                                    style={{ borderColor: `${secAccent}40` }}
                                />
                            </div>
                            {rsvpFeedback && (
                                <p className={`text-xs font-semibold ${rsvpFeedback.type === 'success' ? 'text-emerald-600' : 'text-red-500'}`}>
                                    {rsvpFeedback.text}
                                </p>
                            )}
                            <button
                                type="submit"
                                disabled={mode === 'studio' || submittingRsvp}
                                className="w-full py-2.5 rounded-xl text-xs font-bold text-white shadow disabled:opacity-60"
                                style={{ backgroundColor: secAccent }}
                            >
                                {submittingRsvp ? 'Mengirim...' : (cfg.submitButtonText || 'Kirim Konfirmasi & Ucapan')}
                            </button>
                        </form>

                        {cfg.showWishesList !== false && (
                            <div className="mt-5 text-left space-y-2.5">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <h4 className="text-xs font-extrabold uppercase tracking-wider opacity-80">
                                        Ucapan &amp; Doa ({displayRsvps.length})
                                    </h4>
                                    <div className="flex gap-1 text-[10px] font-bold">
                                        {[
                                            { key: 'all', label: 'Semua' },
                                            { key: 'hadir', label: 'Hadir' },
                                            { key: 'tidak_hadir', label: 'Tidak' },
                                            { key: 'ragu', label: 'Ragu' },
                                        ].map((f) => (
                                            <button
                                                key={f.key}
                                                type="button"
                                                onClick={() => setRsvpFilter(f.key)}
                                                className="px-2 py-0.5 rounded-full border transition"
                                                style={{
                                                    backgroundColor: rsvpFilter === f.key ? secAccent : 'transparent',
                                                    borderColor: `${secAccent}45`,
                                                    color: rsvpFilter === f.key ? '#FFFFFF' : theme.textColor,
                                                }}
                                            >
                                                {f.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-0.5">
                                    {filteredWishes.length === 0 ? (
                                        <p className="text-xs text-center py-4 opacity-60">
                                            Belum ada ucapan di kategori ini. Jadilah yang pertama mengirim doa!
                                        </p>
                                    ) : (
                                        filteredWishes.map((w) => {
                                            const initial = (w.guest_name || 'T').trim().charAt(0).toUpperCase();
                                            const badgeColor =
                                                w.attendance === 'hadir'
                                                    ? '#059669'
                                                    : w.attendance === 'tidak_hadir'
                                                    ? '#e11d48'
                                                    : '#d97706';
                                            const badgeText =
                                                w.attendance === 'hadir'
                                                    ? `Hadir (${w.guest_count || 1} org)`
                                                    : w.attendance === 'tidak_hadir'
                                                    ? 'Tidak Hadir'
                                                    : 'Masih Ragu';
                                            const timeStr = w.created_at
                                                ? new Date(w.created_at).toLocaleDateString('id-ID', {
                                                      day: 'numeric',
                                                      month: 'short',
                                                      year: 'numeric',
                                                  })
                                                : '';
                                            return (
                                                <div
                                                    key={w.id}
                                                    className="p-3 rounded-xl border text-xs flex items-start gap-2.5"
                                                    style={{ backgroundColor: secCardBg, borderColor: `${secAccent}22`, color: theme.textColor }}
                                                >
                                                    <div
                                                        className="w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-xs text-white shrink-0"
                                                        style={{ backgroundColor: secAccent }}
                                                    >
                                                        {initial}
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-center justify-between gap-2 flex-wrap">
                                                            <div className="min-w-0">
                                                                <span className="font-bold">{w.guest_name}</span>
                                                                {w.guest_relation && (
                                                                    <span className="ml-1.5 text-[10px] opacity-65">• {w.guest_relation}</span>
                                                                )}
                                                            </div>
                                                            <span
                                                                className="px-2 py-0.5 rounded-full text-[9px] font-bold shrink-0"
                                                                style={{ backgroundColor: `${badgeColor}1a`, color: badgeColor }}
                                                            >
                                                                {badgeText}
                                                            </span>
                                                        </div>
                                                        {w.message && (
                                                            <p className="mt-1.5 opacity-85 leading-relaxed whitespace-pre-line">{w.message}</p>
                                                        )}
                                                        {timeStr && (
                                                            <p className="mt-1 text-[9px] opacity-50">{timeStr}</p>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>
                        )}
                        {renderCustomListBlock()}
                    </div>
                );
            }

            case 'closing': {
                const closingText = cfg.closingText || cd.closing_text;
                const turut = cfg.turutMengundang !== undefined && cfg.turutMengundang !== '' ? cfg.turutMengundang : cd.turut_mengundang;
                return (
                    <div className={`relative z-10 px-6 ${alignCls}`}>
                        <h3 className="text-3xl" style={{ fontFamily: `"${theme.scriptFont}", cursive` }}>
                            {cfg.thankYouTitle || 'Terima Kasih'}
                        </h3>
                        <p className="text-xs opacity-85 mt-3 max-w-sm mx-auto leading-relaxed">{closingText}</p>
                        {turut && (
                            <div className="mt-5 pt-4 border-t border-white/15">
                                <p className="text-[10px] uppercase tracking-widest opacity-70">Turut Mengundang</p>
                                <p className="text-xs font-medium mt-1">{turut}</p>
                            </div>
                        )}
                        <p className="text-2xl mt-5" style={{ fontFamily: `"${theme.scriptFont}", cursive`, color: theme.secondaryColor }}>
                            {coupleTitle}
                        </p>
                        {renderCustomListBlock()}
                    </div>
                );
            }

            case 'custom_canvas':
            default: {
                const hasList = Boolean(cfg.customListTitle) || (cfg.customListItems && cfg.customListItems.length > 0);
                return (
                    <div className={`relative z-10 px-6 ${alignCls} ${hasList ? '' : 'pointer-events-none'}`}>
                        {hasList && renderCustomListBlock()}
                        {mode === 'studio' && !hasList && (!section.layers || section.layers.length === 0) && (
                            <div className="py-12 border-2 border-dashed rounded-2xl opacity-50" style={{ borderColor: secAccent }}>
                                <span className="material-icons text-3xl">drag_indicator</span>
                                <p className="text-xs font-semibold mt-1">Kanvas Bebas (Drag &amp; Drop elemen atau tambah Daftar Kustom)</p>
                            </div>
                        )}
                    </div>
                );
            }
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
            <style>{`
                @keyframes invFloat { 0%,100% { transform: translateY(0px); } 50% { transform: translateY(-7px); } }
                @keyframes invSway { 0%,100% { transform: rotate(-2.5deg); } 50% { transform: rotate(2.5deg); } }
                @keyframes invPulse { 0%,100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.78; transform: scale(1.04); } }
                @keyframes invFadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
                .inv-anim-float { animation: invFloat 4.2s ease-in-out infinite; }
                .inv-anim-sway { animation: invSway 5s ease-in-out infinite; transform-origin: top center; }
                .inv-anim-pulse { animation: invPulse 3.5s ease-in-out infinite; }
                .inv-anim-fade-in { animation: invFadeIn 0.8s ease-out both; }
            `}</style>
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
                    const secBackground =
                        section.bgMode === 'gradient' && section.bgGradientTo
                            ? `linear-gradient(${section.bgGradientAngle ?? 135}deg, ${section.bgColor || theme.bgColor}, ${section.bgGradientTo})`
                            : undefined;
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
                                paddingLeft: section.paddingX ? `${section.paddingX}px` : undefined,
                                paddingRight: section.paddingX ? `${section.paddingX}px` : undefined,
                                backgroundColor: secBackground ? undefined : secBg,
                                background: secBackground,
                                color: secText,
                                borderStyle: section.borderStyle && section.borderStyle !== 'none' ? section.borderStyle : undefined,
                                borderWidth: section.borderStyle && section.borderStyle !== 'none' ? `${section.borderWidth || 2}px` : undefined,
                                borderColor: section.borderStyle && section.borderStyle !== 'none' ? (section.borderColor || theme.secondaryColor) : undefined,
                                borderRadius: section.borderRadius ? `${section.borderRadius}px` : undefined,
                                outline: isSecSelected ? '2px solid #059669' : undefined,
                            }}
                        >
                            {section.bgImage && (
                                <>
                                    <div
                                        className="absolute inset-0 pointer-events-none bg-no-repeat"
                                        style={{
                                            backgroundImage: `url("${getMediaUrl(section.bgImage)}")`,
                                            backgroundSize: section.bgSize || 'cover',
                                            backgroundPosition: section.bgPosition || 'center',
                                        }}
                                    />
                                    <div
                                        className="absolute inset-0 pointer-events-none"
                                        style={{
                                            backgroundColor: section.bgOverlayColor || '#000000',
                                            opacity: section.bgOverlay ?? 0.25,
                                        }}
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
