import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import InvitationCanvasRenderer from '../components/invitations/InvitationCanvasRenderer';
import InvitationAudioPlayer from '../components/invitations/InvitationAudioPlayer';
import DynaQRISModal from '../components/common/DynaQRISModal';
import { DEFAULT_CLIENT_DATA } from '../components/invitations/invitationDefaults';
import {
    getPublicInvitationLanding,
    createPublicInvitationOrder,
    uploadPublicInvitationOrderProof,
} from '../services/invitationApi';
import { getPublicPaymentConfig, generateDynaQRIS } from '../services/paymentApi';
import { getMediaUrl } from '../utils/mediaUtils';

const CATEGORY_LABELS = [
    { key: 'all', label: 'Semua Desain' },
    { key: 'luxury', label: 'Luxury & Royal' },
    { key: 'islamic', label: 'Islamic & Heritage' },
    { key: 'floral', label: 'Floral & Romantic' },
    { key: 'modern', label: 'Modern Minimalist' },
    { key: 'rustic', label: 'Rustic & Botanical' },
    { key: 'custom', label: 'Custom Studio' },
];

const FEATURES = [
    { icon: 'link', title: 'Link Unik per Klien', desc: 'Setiap klien mendapat URL unik (/undangan/KODE/slug-mempelai) & link personal nama tamu (?to=Nama).' },
    { icon: 'music_note', title: 'Musik Latar Autoplay', desc: 'Putar instrumen atau lagu pilihan otomatis saat dibuka lengkap dengan tombol mute/unmute.' },
    { icon: 'timer', title: 'Hitung Mundur Real-Time', desc: 'Countdown Hari-H menuju akad & resepsi yang presisi lengkap dengan penanda tanggal.' },
    { icon: 'location_on', title: 'Google Maps Lokasi', desc: 'Arahkan tamu langsung ke titik lokasi akad & resepsi hanya dengan satu ketukan.' },
    { icon: 'card_giftcard', title: 'Amplop Digital Cashless', desc: 'Tampilkan nomor rekening / e-wallet dengan tombol salin cepat dan alamat kirim kado.' },
    { icon: 'mark_chat_read', title: 'RSVP & Ucapan Doa', desc: 'Tamu dapat mengkonfirmasi kehadiran (Hadir / Tidak / Ragu) dan menulis doa terbaik.' },
];

const WhatsAppIcon = ({ className = 'w-4 h-4 shrink-0' }) => (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.26-1.38c1.45.79 3.08 1.21 4.78 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 14.12c-.24.68-1.41 1.3-1.95 1.38-.52.08-1.18.11-1.91-.12-.44-.14-1-.33-1.72-.64-3.02-1.3-4.99-4.35-5.14-4.55-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.6-.38.8-.38.2 0 .4 0 .58.01.19.01.44-.07.69.53.26.62.88 2.14.95 2.3.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.17-.32.39-.45.52-.15.15-.31.31-.13.61.18.3.78 1.29 1.68 2.09 1.15 1.03 2.12 1.35 2.42 1.5.3.15.48.13.66-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.67-.15.28.1 1.75.83 2.05.98.3.15.5.23.58.35.07.12.07.7-.17 1.38z" />
    </svg>
);

const InvitationLandingPage = () => {
    const [searchParams] = useSearchParams();
    const urlRef = searchParams.get('ref') || '';

    const activeRef = useMemo(() => {
        if (urlRef.trim()) {
            try {
                sessionStorage.setItem('invitation_ref_code', urlRef.trim());
            } catch {
                // ignore
            }
            return urlRef.trim();
        }
        try {
            return sessionStorage.getItem('invitation_ref_code') || '';
        } catch {
            return '';
        }
    }, [urlRef]);

    const [loading, setLoading] = useState(true);
    const [setting, setSetting] = useState({
        hero_badge: 'Platform Undangan Digital Profesional',
        hero_title: 'Undangan Digital Elegan & Siap Pakai dalam Hitungan Menit',
        hero_subtitle:
            'Pilih desain favorit Anda, kirimkan data & foto, dan dapatkan link undangan unik dengan musik latar, Google Maps, amplop digital, serta RSVP tamu real-time.',
        wa_message_template:
            "Assalamu'alaikum {pic_name}, saya ingin memesan Undangan Digital{template_part}. Mohon info detail pemesanannya.",
        pricing_packages: [],
        music_enabled: true,
        music_autoplay: true,
        music_url: '',
        music_title: 'Musik Latar Undangan',
    });
    const [activeContact, setActiveContact] = useState({
        source: 'default',
        ref_code: '',
        pic_name: 'Admin Barakah Undangan',
        role_title: 'Admin Layanan',
        whatsapp_number: '6285643848251',
    });
    const [templates, setTemplates] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [heroIndex, setHeroIndex] = useState(0);
    const [previewTemplate, setPreviewTemplate] = useState(null);

    // Web Payment & Order Checkout State
    const [paymentConfig, setPaymentConfig] = useState(null);
    const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
    const [checkoutForm, setCheckoutForm] = useState({
        customer_name: '',
        customer_phone: '',
        customer_email: '',
        package_name: '',
        template_id: '',
        design_label: '',
        customer_notes: '',
        payment_method: 'dynaqris',
    });
    const [submittingOrder, setSubmittingOrder] = useState(false);
    const [checkoutError, setCheckoutError] = useState('');
    const [createdOrder, setCreatedOrder] = useState(null);
    const [orderPaymentInfo, setOrderPaymentInfo] = useState(null);
    const [qrisModalOpen, setQrisModalOpen] = useState(false);
    const [qrisData, setQrisData] = useState(null);
    const [orderPaidSuccess, setOrderPaidSuccess] = useState(false);
    const [manualProofFile, setManualProofFile] = useState(null);
    const [uploadingProof, setUploadingProof] = useState(false);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            try {
                const [landingRes, payCfg] = await Promise.all([
                    getPublicInvitationLanding(activeRef),
                    getPublicPaymentConfig('invitation').catch(() => null),
                ]);
                if (landingRes.data?.setting) setSetting(landingRes.data.setting);
                if (landingRes.data?.active_contact) setActiveContact(landingRes.data.active_contact);
                if (landingRes.data?.templates) setTemplates(landingRes.data.templates);
                if (payCfg) setPaymentConfig(payCfg);
            } catch (err) {
                console.error('Failed to load invitation landing page:', err);
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [activeRef]);

    const openCheckoutModal = ({ templateObj = null, designLabel = '', packageName = '' } = {}) => {
        const pkgList = Array.isArray(setting.pricing_packages) ? setting.pricing_packages : [];
        const defaultPkg = packageName || (pkgList[0]?.name || 'Paket Hemat');
        const mode = paymentConfig?.active_mode || 'dynaqris';
        const defaultMethod = mode === 'manual' ? 'manual' : 'dynaqris';

        let savedUser = null;
        try {
            savedUser = JSON.parse(localStorage.getItem('user'));
        } catch {
            savedUser = null;
        }

        setCheckoutForm({
            customer_name: savedUser?.name_full || savedUser?.username || '',
            customer_phone: savedUser?.phone || '',
            customer_email: savedUser?.email || '',
            package_name: defaultPkg,
            template_id: templateObj?.id ? String(templateObj.id) : '',
            design_label: designLabel || '',
            customer_notes: '',
            payment_method: defaultMethod,
        });
        setCheckoutError('');
        setCreatedOrder(null);
        setOrderPaymentInfo(null);
        setQrisData(null);
        setQrisModalOpen(false);
        setOrderPaidSuccess(false);
        setManualProofFile(null);
        setCheckoutModalOpen(true);
    };

    const parsePriceNumber = (priceStr) => {
        const digits = String(priceStr || '').replace(/\D+/g, '');
        const num = Number(digits);
        return Number.isFinite(num) && num > 0 ? num : 99000;
    };

    const triggerDynaQrisForOrder = async (orderObj) => {
        if (!orderObj) return;
        const qrisRes = await generateDynaQRIS({
            amount: Number(orderObj.base_amount || 99000),
            reference_id: orderObj.order_number,
            type: 'invitation',
        });
        if (qrisRes?.error) {
            throw new Error(qrisRes.error);
        }
        setQrisData(qrisRes);
        setQrisModalOpen(true);
    };

    const handleSubmitCheckout = async (e) => {
        e.preventDefault();
        setCheckoutError('');
        setSubmittingOrder(true);
        try {
            const idx = templates.findIndex((t) => String(t.id) === String(checkoutForm.template_id));
            const chosenTpl = idx >= 0 ? templates[idx] : null;
            const resolvedLabel =
                checkoutForm.design_label ||
                (chosenTpl ? `Contoh Desain #${idx + 1} (${chosenTpl.category})` : '');

            const res = await createPublicInvitationOrder({
                customer_name: checkoutForm.customer_name,
                customer_phone: checkoutForm.customer_phone,
                customer_email: checkoutForm.customer_email,
                package_name: checkoutForm.package_name,
                template_id: checkoutForm.template_id || null,
                design_label: resolvedLabel,
                customer_notes: checkoutForm.customer_notes,
                ref_code: activeContact.ref_code || activeRef || '',
                payment_method: checkoutForm.payment_method,
            });
            const orderObj = res.data?.order;
            const payCfg = res.data?.payment_config;
            setCreatedOrder(orderObj);
            setOrderPaymentInfo(payCfg);

            if (orderObj && (payCfg?.payment_method === 'dynaqris' || orderObj.payment_method === 'dynaqris')) {
                await triggerDynaQrisForOrder(orderObj);
            }
        } catch (err) {
            const msg =
                err?.response?.data?.error ||
                err?.message ||
                'Gagal membuat pesanan. Pastikan nama, no HP, dan email terisi valid.';
            setCheckoutError(msg);
        } finally {
            setSubmittingOrder(false);
        }
    };

    const handleUploadManualProof = async (e) => {
        e.preventDefault();
        if (!createdOrder || !manualProofFile) return;
        setUploadingProof(true);
        setCheckoutError('');
        try {
            const res = await uploadPublicInvitationOrderProof(createdOrder.order_number, manualProofFile);
            if (res.data?.order) setCreatedOrder(res.data.order);
            setOrderPaidSuccess(true);
        } catch (err) {
            setCheckoutError(err?.response?.data?.error || 'Gagal mengunggah bukti pembayaran.');
        } finally {
            setUploadingProof(false);
        }
    };

    const buildWaLink = (designLabel = '', packageName = '') => {
        const phone = activeContact.whatsapp_number || '6285643848251';
        const picName = activeContact.pic_name || 'Admin';
        const parts = [];
        if (designLabel) parts.push(` (${designLabel})`);
        if (packageName) parts.push(` - ${packageName}`);
        const templatePart = parts.join('');
        const rawMsg =
            setting.wa_message_template ||
            "Assalamu'alaikum {pic_name}, saya ingin memesan Undangan Digital{template_part}.";
        const message = rawMsg
            .replaceAll('{pic_name}', picName)
            .replaceAll('{template_part}', templatePart)
            .replaceAll('{ref_code}', activeContact.ref_code || '-');
        return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    };

    const filteredTemplates =
        selectedCategory === 'all'
            ? templates
            : templates.filter((t) => t.category === selectedCategory);

    const spotlightTemplate = templates[heroIndex % Math.max(templates.length, 1)] || null;

    return (
        <div className="min-h-screen bg-[#FAF7F2] text-stone-900 font-sans">
            <Helmet>
                <title>{setting.hero_title || 'Undangan Digital'} | Barakah Economy</title>
                <meta name="description" content={setting.hero_subtitle || ''} />
            </Helmet>

            {/* Sticky Header (uses <header>, avoiding global Navigation.css rules on <nav>) */}
            <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-amber-900/10">
                <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
                    <Link to="/" className="inline-flex items-center gap-2.5 shrink-0 no-underline">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-800 to-teal-900 text-amber-300 flex items-center justify-center shadow-sm shrink-0">
                            <span className="material-icons text-lg leading-none">mark_email_read</span>
                        </div>
                        <div className="text-left">
                            <div className="font-extrabold text-sm sm:text-base tracking-tight text-stone-900 leading-tight">
                                Barakah <span className="text-amber-700">Undangan</span>
                            </div>
                            {activeContact.source === 'referral' && (
                                <p className="text-[10px] font-bold text-emerald-700 leading-tight">
                                    PIC: {activeContact.pic_name}
                                </p>
                            )}
                        </div>
                    </Link>

                    <div className="hidden md:flex items-center gap-8 text-xs font-bold text-stone-600">
                        <a href="#katalog-desain" className="hover:text-emerald-800 transition no-underline">Contoh Desain</a>
                        <a href="#fitur" className="hover:text-emerald-800 transition no-underline">Fitur</a>
                        <a href="#harga" className="hover:text-emerald-800 transition no-underline">Paket Harga</a>
                    </div>

                    <button
                        type="button"
                        onClick={() => openCheckoutModal()}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm transition shrink-0"
                    >
                        <span className="material-icons text-sm">qr_code_2</span>
                        <span>Pesan Sekarang</span>
                    </button>
                </div>
            </header>

            {/* Hero Section */}
            <section className="relative overflow-hidden py-10 sm:py-16 px-4 sm:px-8">
                <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                    <div className="lg:col-span-7 space-y-6">
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-100/90 border border-amber-300/70 text-amber-900 text-[11px] font-bold">
                            <span className="material-icons text-sm text-amber-700">auto_awesome</span>
                            <span>{setting.hero_badge}</span>
                        </div>

                        <h1 className="text-3xl sm:text-5xl font-extrabold text-stone-900 leading-[1.15] tracking-tight">
                            {setting.hero_title}
                        </h1>

                        <p className="text-sm sm:text-base text-stone-600 leading-relaxed max-w-2xl">
                            {setting.hero_subtitle}
                        </p>

                        {/* Active PIC / Referral Info Pill */}
                        <div className="inline-flex items-center gap-3 px-4 py-3 rounded-2xl bg-white border border-stone-200/90 shadow-sm text-xs">
                            <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                                <span className="material-icons text-lg">support_agent</span>
                            </div>
                            <div>
                                <div className="font-bold text-stone-800 flex items-center flex-wrap gap-2">
                                    <span>Dilayani oleh: {activeContact.pic_name}</span>
                                    {activeContact.source === 'referral' && (
                                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px]">
                                            Ref: {activeContact.ref_code}
                                        </span>
                                    )}
                                </div>
                                <div className="text-[11px] text-stone-500 mt-0.5">
                                    {activeContact.role_title} • Konsultasi &amp; Pemesanan via WhatsApp
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 pt-1">
                            <button
                                type="button"
                                onClick={() => openCheckoutModal()}
                                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold shadow-lg shadow-emerald-900/15 transition hover:scale-[1.02]"
                            >
                                <span className="material-icons text-lg">qr_code_2</span>
                                <span>Pesan &amp; Bayar Sekarang</span>
                            </button>
                            <a
                                href="#katalog-desain"
                                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white hover:bg-stone-100 text-stone-800 border border-stone-300 text-sm font-bold transition no-underline"
                            >
                                <span className="material-icons text-lg text-amber-700">style</span>
                                <span>Lihat Contoh Desain ({templates.length})</span>
                            </a>
                            <a
                                href={buildWaLink()}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-emerald-800 hover:bg-emerald-50 text-xs font-bold transition no-underline"
                            >
                                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                                <span>Tanya via WhatsApp</span>
                            </a>
                        </div>
                    </div>

                    {/* Hero Right: Live Phone Showcase (no template name exposed) */}
                    <div className="lg:col-span-5 flex flex-col items-center">
                        <div className="w-full max-w-[320px] rounded-[34px] border-[8px] border-stone-900 bg-white shadow-2xl overflow-hidden relative">
                            <div className="h-[490px] overflow-y-auto">
                                {spotlightTemplate ? (
                                    <InvitationCanvasRenderer
                                        designConfig={spotlightTemplate.design_config}
                                        clientData={DEFAULT_CLIENT_DATA}
                                        guestName="Bapak Ahmad & Keluarga"
                                        mode="preview"
                                    />
                                ) : (
                                    <div className="h-full flex items-center justify-center bg-stone-100 text-xs text-stone-400">
                                        Memuat Contoh Desain...
                                    </div>
                                )}
                            </div>
                            {spotlightTemplate && (
                                <div className="px-4 py-3 bg-stone-900 text-white flex items-center justify-between gap-2 text-xs">
                                    <span className="font-semibold text-stone-300 uppercase tracking-wider text-[10px]">
                                        Contoh #{(heroIndex % templates.length) + 1} • {spotlightTemplate.category}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setPreviewTemplate({ tpl: spotlightTemplate, number: (heroIndex % templates.length) + 1 })}
                                        className="px-3.5 py-1.5 rounded-full bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-[11px] shrink-0 transition"
                                    >
                                        Buka Full Preview
                                    </button>
                                </div>
                            )}
                        </div>

                        {templates.length > 1 && (
                            <div className="flex items-center gap-2 mt-4">
                                <button
                                    type="button"
                                    onClick={() => setHeroIndex((i) => (i - 1 + templates.length) % templates.length)}
                                    className="w-8 h-8 rounded-full bg-white border border-stone-300 flex items-center justify-center hover:bg-stone-100 shadow-sm"
                                    title="Desain Sebelumnya"
                                >
                                    <span className="material-icons text-base">chevron_left</span>
                                </button>
                                <div className="flex items-center gap-1.5">
                                    {templates.map((_, idx) => (
                                        <button
                                            key={idx}
                                            type="button"
                                            onClick={() => setHeroIndex(idx)}
                                            aria-label={`Contoh desain ${idx + 1}`}
                                            className={`h-2 rounded-full transition-all ${
                                                heroIndex % templates.length === idx ? 'w-6 bg-emerald-700' : 'w-2 bg-stone-300 hover:bg-stone-400'
                                            }`}
                                        />
                                    ))}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setHeroIndex((i) => (i + 1) % templates.length)}
                                    className="w-8 h-8 rounded-full bg-white border border-stone-300 flex items-center justify-center hover:bg-stone-100 shadow-sm"
                                    title="Desain Berikutnya"
                                >
                                    <span className="material-icons text-base">chevron_right</span>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* Katalog Contoh Desain (Tanpa Nama Template, Fokus Desain Contoh) */}
            <section id="katalog-desain" className="py-16 px-4 sm:px-8 bg-white border-y border-stone-200">
                <div className="max-w-7xl mx-auto space-y-8">
                    <div className="text-center max-w-2xl mx-auto space-y-2">
                        <span className="text-xs font-bold uppercase tracking-[0.2em] text-amber-700">Katalog Desain</span>
                        <h2 className="text-2xl sm:text-4xl font-extrabold text-stone-900">
                            Pilih Contoh Desain Undangan Favorit Anda
                        </h2>
                        <p className="text-xs sm:text-sm text-stone-500">
                            Klik desain mana saja untuk melihat pratinjau penuh dan memesan langsung melalui WhatsApp.
                        </p>
                    </div>

                    {/* Category Filter */}
                    <div className="flex flex-wrap justify-center gap-2">
                        {CATEGORY_LABELS.map((cat) => (
                            <button
                                key={cat.key}
                                type="button"
                                onClick={() => setSelectedCategory(cat.key)}
                                className={`px-4 py-2 rounded-full text-xs font-bold border transition ${
                                    selectedCategory === cat.key
                                        ? 'bg-stone-900 text-white border-stone-900'
                                        : 'bg-stone-50 text-stone-600 border-stone-200 hover:border-stone-400'
                                }`}
                            >
                                {cat.label}
                            </button>
                        ))}
                    </div>

                    {loading ? (
                        <div className="py-14 text-center text-sm text-stone-500">Memuat contoh desain...</div>
                    ) : filteredTemplates.length === 0 ? (
                        <div className="py-12 text-center text-sm text-stone-500 bg-stone-50 rounded-2xl border border-dashed border-stone-300">
                            Belum ada contoh desain di kategori ini.
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
                            {filteredTemplates.map((tpl, idx) => {
                                const designNumber = idx + 1;
                                const designLabel = `Contoh Desain #${designNumber} (${tpl.category})`;
                                const coverDesign = {
                                    ...(tpl.design_config || {}),
                                    sections: (tpl.design_config?.sections || []).slice(0, 1),
                                };
                                return (
                                    <div
                                        key={tpl.id}
                                        className="rounded-3xl border border-stone-200 overflow-hidden bg-stone-50 shadow-sm hover:shadow-xl transition-all flex flex-col"
                                    >
                                        {/* Live Scaled Visual Preview of the actual cover */}
                                        <div
                                            onClick={() => setPreviewTemplate({ tpl, number: designNumber })}
                                            className="relative h-[380px] overflow-hidden cursor-pointer group bg-stone-900"
                                        >
                                            <div
                                                className="origin-top-left pointer-events-none select-none"
                                                style={{
                                                    width: '410px',
                                                    transform: 'scale(0.86)',
                                                    transformOrigin: 'top center',
                                                    marginLeft: 'calc(50% - 205px)',
                                                }}
                                            >
                                                <InvitationCanvasRenderer
                                                    designConfig={coverDesign}
                                                    clientData={DEFAULT_CLIENT_DATA}
                                                    guestName="Bapak Ahmad & Ibu"
                                                    mode="preview"
                                                />
                                            </div>

                                            <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/90 text-stone-800 text-[10px] font-extrabold uppercase shadow">
                                                {tpl.category}
                                            </div>

                                            <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                                                <span className="px-4 py-2 rounded-full bg-white text-stone-900 text-xs font-extrabold shadow-lg inline-flex items-center gap-1.5">
                                                    <span className="material-icons text-sm">visibility</span>
                                                    <span>Lihat Preview Lengkap</span>
                                                </span>
                                            </div>
                                        </div>

                                        {/* Action Bar Only (No Template Name) */}
                                        <div className="p-3.5 bg-white border-t border-stone-200 grid grid-cols-2 gap-2.5 text-xs font-bold">
                                            <button
                                                type="button"
                                                onClick={() => setPreviewTemplate({ tpl, number: designNumber })}
                                                className="py-2.5 px-3 rounded-xl border border-stone-300 text-stone-700 hover:bg-stone-50 inline-flex items-center justify-center gap-1.5"
                                            >
                                                <span className="material-icons text-sm">visibility</span>
                                                <span>Preview</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => openCheckoutModal({ templateObj: tpl, designLabel })}
                                                className="py-2.5 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white inline-flex items-center justify-center gap-1.5 shadow-sm"
                                            >
                                                <span className="material-icons text-sm">shopping_bag</span>
                                                <span>Pesan Desain Ini</span>
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </section>

            {/* Fitur Lengkap */}
            <section id="fitur" className="py-16 px-4 sm:px-8">
                <div className="max-w-7xl mx-auto space-y-10">
                    <div className="text-center max-w-xl mx-auto space-y-2">
                        <span className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">Fitur Lengkap</span>
                        <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900">Semua Kebutuhan Undangan Digital</h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {FEATURES.map((f) => (
                            <div key={f.title} className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-2.5">
                                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                                    <span className="material-icons">{f.icon}</span>
                                </div>
                                <h3 className="font-bold text-base text-stone-900">{f.title}</h3>
                                <p className="text-xs text-stone-600 leading-relaxed">{f.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Paket Harga */}
            {Array.isArray(setting.pricing_packages) && setting.pricing_packages.length > 0 && (
                <section id="harga" className="py-16 px-4 sm:px-8 bg-white border-t border-stone-200">
                    <div className="max-w-6xl mx-auto space-y-10">
                        <div className="text-center max-w-xl mx-auto space-y-2">
                            <span className="text-xs font-bold uppercase tracking-[0.2em] text-amber-700">Pilihan Paket</span>
                            <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900">Investasi Hemat untuk Momen Spesial</h2>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {setting.pricing_packages.map((pkg, idx) => (
                                <div
                                    key={idx}
                                    className={`rounded-3xl p-6 border flex flex-col justify-between gap-6 ${
                                        idx === 1
                                            ? 'border-emerald-600 bg-emerald-950 text-white shadow-xl'
                                            : 'border-stone-200 bg-[#FAF7F2] text-stone-900'
                                    }`}
                                >
                                    <div>
                                        {pkg.badge && (
                                            <span
                                                className={`inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase mb-3 ${
                                                    idx === 1 ? 'bg-amber-400 text-stone-950' : 'bg-emerald-100 text-emerald-800'
                                                }`}
                                            >
                                                {pkg.badge}
                                            </span>
                                        )}
                                        <h3 className="font-extrabold text-lg">{pkg.name}</h3>
                                        <p className={`text-3xl font-black mt-2 ${idx === 1 ? 'text-amber-300' : 'text-emerald-800'}`}>
                                            {pkg.price}
                                        </p>
                                        <ul className="mt-5 space-y-2.5 text-xs">
                                            {(pkg.features || []).map((ft, fIdx) => (
                                                <li key={fIdx} className="flex items-start gap-2">
                                                    <span className={`material-icons text-sm mt-0.5 ${idx === 1 ? 'text-amber-300' : 'text-emerald-700'}`}>
                                                        check_circle
                                                    </span>
                                                    <span className={idx === 1 ? 'text-emerald-100' : 'text-stone-700'}>{ft}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => openCheckoutModal({ packageName: pkg.name })}
                                        className={`w-full py-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition ${
                                            idx === 1
                                                ? 'bg-amber-400 hover:bg-amber-300 text-stone-950'
                                                : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                                        }`}
                                    >
                                        <span className="material-icons text-sm">qr_code_2</span>
                                        <span>Pilih {pkg.name}</span>
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* Final CTA Banner */}
            <section className="py-14 px-4 sm:px-8 bg-gradient-to-br from-emerald-900 to-teal-950 text-white text-center">
                <div className="max-w-2xl mx-auto space-y-4">
                    <h2 className="text-2xl sm:text-3xl font-extrabold">Siap Membuat Undangan Digital Anda?</h2>
                    <p className="text-xs sm:text-sm text-emerald-100">
                        Hubungi {activeContact.pic_name} sekarang via WhatsApp untuk konsultasi desain atau pemesanan undangan.
                    </p>
                    <a
                        href={buildWaLink()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-amber-400 hover:bg-amber-300 text-stone-950 text-sm font-extrabold shadow-lg transition no-underline"
                    >
                        <WhatsAppIcon className="w-4 h-4 shrink-0" />
                        <span>Chat WhatsApp ({activeContact.pic_name})</span>
                    </a>
                </div>
            </section>

            {/* Floating Background Music Player (Autoplay + Mute/Unmute) */}
            <InvitationAudioPlayer
                src={
                    previewTemplate?.tpl?.design_config?.music?.enabled !== false &&
                    previewTemplate?.tpl?.design_config?.music?.url
                        ? previewTemplate.tpl.design_config.music.url
                        : setting.music_url
                }
                title={
                    previewTemplate?.tpl?.design_config?.music?.enabled !== false &&
                    previewTemplate?.tpl?.design_config?.music?.url
                        ? previewTemplate.tpl.design_config.music.title || 'Musik Desain'
                        : setting.music_title || 'Musik Latar'
                }
                autoplay={
                    previewTemplate?.tpl?.design_config?.music?.url
                        ? previewTemplate.tpl.design_config.music?.autoplay !== false
                        : setting.music_autoplay !== false
                }
                enabled={
                    previewTemplate?.tpl?.design_config?.music?.url
                        ? previewTemplate.tpl.design_config.music?.enabled !== false
                        : setting.music_enabled !== false
                }
                positionClass="bottom-5 left-5"
                showTitle={true}
            />

            {/* Floating WhatsApp Button */}
            <a
                href={buildWaLink()}
                target="_blank"
                rel="noopener noreferrer"
                title={`Chat ${activeContact.pic_name} di WhatsApp`}
                className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-green-600 hover:bg-green-700 text-white shadow-2xl text-xs font-bold no-underline transition"
            >
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Order via WA</span>
            </a>

            {/* Live Interactive Template Preview Modal (No Template Name Shown) */}
            {previewTemplate?.tpl && (
                <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
                    <div className="bg-white rounded-3xl max-w-md w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
                        <div className="px-4 py-3 border-b border-stone-200 flex items-center justify-between bg-stone-50">
                            <div>
                                <h3 className="font-extrabold text-sm text-stone-900">
                                    Preview Contoh Desain #{previewTemplate.number}
                                </h3>
                                <p className="text-[11px] text-stone-500 uppercase">
                                    Kategori: {previewTemplate.tpl.category} • Data Contoh
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPreviewTemplate(null)}
                                className="p-1.5 rounded-full hover:bg-stone-200 text-stone-600"
                            >
                                <span className="material-icons text-lg">close</span>
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto bg-stone-900">
                            <InvitationCanvasRenderer
                                designConfig={previewTemplate.tpl.design_config}
                                clientData={DEFAULT_CLIENT_DATA}
                                guestName="Bapak Ahmad & Keluarga"
                                mode="preview"
                            />
                        </div>
                        <div className="p-3.5 border-t border-stone-200 bg-white flex items-center justify-between gap-2">
                            <button
                                type="button"
                                onClick={() => setPreviewTemplate(null)}
                                className="px-4 py-2.5 rounded-xl border border-stone-300 text-xs font-bold text-stone-700"
                            >
                                Tutup
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    const chosen = previewTemplate.tpl;
                                    const lbl = `Contoh Desain #${previewTemplate.number} (${chosen.category})`;
                                    setPreviewTemplate(null);
                                    openCheckoutModal({ templateObj: chosen, designLabel: lbl });
                                }}
                                className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center justify-center gap-2"
                            >
                                <span className="material-icons text-sm">qr_code_2</span>
                                <span>Pesan Desain Ini</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Checkout Pemesanan Undangan Digital (QRIS / DynaQRIS & Manual Transfer sesuai Settingan Web) */}
            {checkoutModalOpen && (
                <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
                    <div className="bg-white rounded-3xl max-w-lg w-full my-auto max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-stone-200">
                        <div className="px-5 py-4 border-b border-stone-200 bg-stone-50 flex items-center justify-between">
                            <div>
                                <h3 className="font-extrabold text-base text-stone-900">
                                    {orderPaidSuccess ? 'Pesanan Berhasil Dibuat' : 'Form Pemesanan Undangan Digital'}
                                </h3>
                                <p className="text-[11px] text-stone-500">
                                    {activeContact.source === 'referral'
                                        ? `Referral PIC: ${activeContact.pic_name} (?ref=${activeContact.ref_code})`
                                        : 'Layanan Resmi Barakah Undangan • Pembayaran Terintegrasi Web'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setCheckoutModalOpen(false)}
                                className="p-1.5 rounded-full hover:bg-stone-200 text-stone-600"
                            >
                                <span className="material-icons text-lg">close</span>
                            </button>
                        </div>

                        <div className="p-5 overflow-y-auto space-y-4 text-xs">
                            {checkoutError && (
                                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold">
                                    {checkoutError}
                                </div>
                            )}

                            {orderPaidSuccess && createdOrder ? (
                                <div className="space-y-4 text-center py-2">
                                    <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                                        <span className="material-icons text-4xl">check_circle</span>
                                    </div>
                                    <div className="space-y-1">
                                        <h4 className="font-extrabold text-lg text-stone-900">
                                            {createdOrder.payment_status === 'paid'
                                                ? 'Pembayaran Berhasil Diverifikasi!'
                                                : 'Bukti Pembayaran Berhasil Dikirim!'}
                                        </h4>
                                        <p className="text-xs text-stone-600">
                                            Nomor Pesanan: <span className="font-mono font-bold text-stone-900">{createdOrder.order_number}</span>
                                        </p>
                                    </div>
                                    <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 text-left space-y-1.5">
                                        <div className="flex justify-between">
                                            <span className="text-stone-500">Pemesan</span>
                                            <span className="font-bold text-stone-900">{createdOrder.customer_name}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-stone-500">Paket</span>
                                            <span className="font-bold text-stone-900">{createdOrder.package_name}</span>
                                        </div>
                                        {createdOrder.design_label && (
                                            <div className="flex justify-between">
                                                <span className="text-stone-500">Desain</span>
                                                <span className="font-semibold text-stone-800">{createdOrder.design_label}</span>
                                            </div>
                                        )}
                                        <div className="flex justify-between">
                                            <span className="text-stone-500">Total Nominal</span>
                                            <span className="font-extrabold text-emerald-700">
                                                Rp {Number(createdOrder.final_amount || 0).toLocaleString('id-ID')}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-stone-500">PIC / Penanggung Jawab</span>
                                            <span className="font-bold text-amber-800">
                                                {createdOrder.assigned_pic_name || activeContact.pic_name || 'Admin Barakah Undangan'}
                                            </span>
                                        </div>
                                    </div>
                                    <p className="text-[11px] text-stone-500 leading-relaxed">
                                        Pesanan Anda sudah masuk ke sistem kami dan akan segera di-follow up oleh admin/PIC melalui WhatsApp ({createdOrder.customer_phone}) untuk pengisian data &amp; foto undangan.
                                    </p>
                                    <div className="flex flex-wrap gap-2 pt-1">
                                        <a
                                            href={`https://wa.me/${activeContact.whatsapp_number || '6285643848251'}?text=${encodeURIComponent(
                                                `Assalamu'alaikum ${activeContact.pic_name}, saya ${createdOrder.customer_name} baru saja melakukan pemesanan Undangan Digital (#${createdOrder.order_number} - ${createdOrder.package_name}). Mohon dibantu prosesnya.`
                                            )}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex-1 py-3 px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold inline-flex items-center justify-center gap-2 no-underline"
                                        >
                                            <WhatsAppIcon className="w-4 h-4 shrink-0" />
                                            <span>Konfirmasi via WhatsApp</span>
                                        </a>
                                        <button
                                            type="button"
                                            onClick={() => setCheckoutModalOpen(false)}
                                            className="px-4 py-3 rounded-xl border border-stone-300 font-bold text-stone-700"
                                        >
                                            Tutup
                                        </button>
                                    </div>
                                </div>
                            ) : createdOrder && orderPaymentInfo?.payment_method === 'manual' ? (
                                <form onSubmit={handleUploadManualProof} className="space-y-4">
                                    <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="font-bold text-amber-900">No. Order: {createdOrder.order_number}</span>
                                            <span className="font-extrabold text-emerald-800 text-sm">
                                                Rp {Number(createdOrder.final_amount || 0).toLocaleString('id-ID')}
                                            </span>
                                        </div>
                                        <p className="text-[11px] text-amber-900">
                                            Silakan transfer sesuai nominal di atas ke rekening / QRIS berikut:
                                        </p>
                                        <div className="p-3 rounded-xl bg-white border border-amber-200 space-y-1">
                                            <p className="font-bold text-stone-900">{orderPaymentInfo.bank_name}</p>
                                            <p className="font-mono text-sm font-extrabold text-emerald-700">{orderPaymentInfo.account_number}</p>
                                            <p className="text-[11px] text-stone-600">a.n. {orderPaymentInfo.account_name}</p>
                                        </div>
                                        {orderPaymentInfo.manual_qris_image_url && (
                                            <div className="flex justify-center pt-2">
                                                <img
                                                    src={getMediaUrl(orderPaymentInfo.manual_qris_image_url)}
                                                    alt="QRIS Pembayaran"
                                                    className="w-48 h-48 object-contain rounded-xl border border-stone-200 bg-white p-2"
                                                />
                                            </div>
                                        )}
                                    </div>
                                    <div>
                                        <label className="block font-bold text-stone-700 mb-1">Upload Bukti Transfer / QRIS *</label>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            required
                                            onChange={(e) => setManualProofFile(e.target.files?.[0] || null)}
                                            className="w-full p-2 border border-stone-300 rounded-xl bg-stone-50"
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={uploadingProof || !manualProofFile}
                                        className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold disabled:opacity-60"
                                    >
                                        {uploadingProof ? 'Mengunggah Bukti...' : 'Kirim Bukti Pembayaran'}
                                    </button>
                                </form>
                            ) : createdOrder ? (
                                <div className="space-y-4 text-center py-3">
                                    <p className="font-bold text-stone-900">
                                        Pesanan <span className="font-mono">{createdOrder.order_number}</span> menunggu pembayaran QRIS.
                                    </p>
                                    <p className="text-lg font-black text-emerald-700">
                                        Rp {Number(createdOrder.final_amount || 0).toLocaleString('id-ID')}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (qrisData) setQrisModalOpen(true);
                                            else triggerDynaQrisForOrder(createdOrder).catch((err) => setCheckoutError(err.message));
                                        }}
                                        className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold inline-flex items-center justify-center gap-2"
                                    >
                                        <span className="material-icons text-base">qr_code_2</span>
                                        <span>Buka QRIS Pembayaran</span>
                                    </button>
                                </div>
                            ) : (
                                <form onSubmit={handleSubmitCheckout} className="space-y-3.5">
                                    <div>
                                        <label className="block font-bold text-stone-700 mb-1">Nama Lengkap *</label>
                                        <input
                                            type="text"
                                            required
                                            value={checkoutForm.customer_name}
                                            onChange={(e) => setCheckoutForm((p) => ({ ...p, customer_name: e.target.value }))}
                                            placeholder="Nama pemesan / mempelai"
                                            className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl"
                                        />
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div>
                                            <label className="block font-bold text-stone-700 mb-1">No. HP / WhatsApp *</label>
                                            <input
                                                type="tel"
                                                required
                                                value={checkoutForm.customer_phone}
                                                onChange={(e) => setCheckoutForm((p) => ({ ...p, customer_phone: e.target.value }))}
                                                placeholder="0812xxxxxxxx"
                                                className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl font-mono"
                                            />
                                        </div>
                                        <div>
                                            <label className="block font-bold text-stone-700 mb-1">Email *</label>
                                            <input
                                                type="email"
                                                required
                                                value={checkoutForm.customer_email}
                                                onChange={(e) => setCheckoutForm((p) => ({ ...p, customer_email: e.target.value }))}
                                                placeholder="email@contoh.com"
                                                className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl"
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block font-bold text-stone-700 mb-1">Pilih Paket Undangan *</label>
                                        <select
                                            value={checkoutForm.package_name}
                                            onChange={(e) => setCheckoutForm((p) => ({ ...p, package_name: e.target.value }))}
                                            className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white font-semibold"
                                        >
                                            {(setting.pricing_packages || []).map((pkg, pIdx) => (
                                                <option key={pIdx} value={pkg.name}>
                                                    {pkg.name} — {pkg.price || `Rp ${parsePriceNumber(pkg.price_amount).toLocaleString('id-ID')}`}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block font-bold text-stone-700 mb-1">Contoh Desain Pilihan</label>
                                        <select
                                            value={checkoutForm.template_id}
                                            onChange={(e) => {
                                                const val = e.target.value;
                                                const idx = templates.findIndex((t) => String(t.id) === val);
                                                const chosen = idx >= 0 ? templates[idx] : null;
                                                setCheckoutForm((p) => ({
                                                    ...p,
                                                    template_id: val,
                                                    design_label: chosen ? `Contoh Desain #${idx + 1} (${chosen.category})` : '',
                                                }));
                                            }}
                                            className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white"
                                        >
                                            <option value="">-- Konsultasi / Pilihkan Admin --</option>
                                            {templates.map((t, idx) => (
                                                <option key={t.id} value={String(t.id)}>
                                                    Contoh Desain #{idx + 1} ({t.category})
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {paymentConfig?.active_mode === 'both' && (
                                        <div>
                                            <label className="block font-bold text-stone-700 mb-1">Metode Pembayaran</label>
                                            <div className="grid grid-cols-2 gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setCheckoutForm((p) => ({ ...p, payment_method: 'dynaqris' }))}
                                                    className={`p-2.5 rounded-xl border text-left font-bold ${
                                                        checkoutForm.payment_method === 'dynaqris'
                                                            ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                                                            : 'border-stone-200 text-stone-600'
                                                    }`}
                                                >
                                                    QRIS Otomatis (DynaQRIS)
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setCheckoutForm((p) => ({ ...p, payment_method: 'manual' }))}
                                                    className={`p-2.5 rounded-xl border text-left font-bold ${
                                                        checkoutForm.payment_method === 'manual'
                                                            ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                                                            : 'border-stone-200 text-stone-600'
                                                    }`}
                                                >
                                                    Transfer / QRIS Manual
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    <div>
                                        <label className="block font-bold text-stone-700 mb-1">Catatan Acara (Opsional)</label>
                                        <textarea
                                            rows={2}
                                            value={checkoutForm.customer_notes}
                                            onChange={(e) => setCheckoutForm((p) => ({ ...p, customer_notes: e.target.value }))}
                                            placeholder="Misal: Nama mempelai, tanggal acara, atau permintaan warna khusus"
                                            className="w-full px-3.5 py-2 border border-stone-300 rounded-xl"
                                        />
                                    </div>

                                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2 text-[11px]">
                                        <div className="flex items-center gap-2 text-emerald-900 font-semibold">
                                            <span className="material-icons text-base text-emerald-700">qr_code_2</span>
                                            <span>
                                                Pembayaran via:{' '}
                                                <strong>
                                                    {paymentConfig?.active_mode === 'manual'
                                                        ? 'Transfer / QRIS Web'
                                                        : 'QRIS Otomatis (DynaQRIS)'}
                                                </strong>
                                            </span>
                                        </div>
                                        {activeContact.source === 'referral' && (
                                            <span className="px-2 py-0.5 rounded-full bg-white text-emerald-800 border border-emerald-200 font-bold shrink-0">
                                                Ref: {activeContact.ref_code}
                                            </span>
                                        )}
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={submittingOrder}
                                        className="w-full py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-sm shadow-lg disabled:opacity-60 inline-flex items-center justify-center gap-2"
                                    >
                                        <span className="material-icons text-lg">payments</span>
                                        <span>
                                            {submittingOrder
                                                ? 'Membuat Pesanan & QRIS...'
                                                : paymentConfig?.active_mode === 'manual'
                                                ? 'Lanjut ke Pembayaran'
                                                : 'Buat Pesanan & Bayar QRIS'}
                                        </span>
                                    </button>
                                </form>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <DynaQRISModal
                isOpen={qrisModalOpen}
                onClose={() => setQrisModalOpen(false)}
                qrisData={qrisData}
                transactionType="invitation"
                referenceId={createdOrder?.order_number}
                amount={createdOrder?.final_amount || createdOrder?.base_amount}
                onPaymentSuccess={() => {
                    setQrisModalOpen(false);
                    setOrderPaidSuccess(true);
                    setCreatedOrder((prev) => (prev ? { ...prev, payment_status: 'paid' } : prev));
                }}
                onRefreshQRIS={() => {
                    if (createdOrder) {
                        triggerDynaQrisForOrder(createdOrder).catch((err) => setCheckoutError(err.message));
                    }
                }}
            />
        </div>
    );
};

export default InvitationLandingPage;
