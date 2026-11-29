import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import Header from '../../components/layout/Header';
import NavigationButton from '../../components/layout/Navigation';
import InvitationCanvasRenderer from '../../components/invitations/InvitationCanvasRenderer';
import InvitationVisualStudio from '../../components/invitations/InvitationVisualStudio';
import { DEFAULT_CLIENT_DATA } from '../../components/invitations/invitationDefaults';
import {
    getInvitationTemplates,
    getDigitalInvitation,
    createDigitalInvitation,
    updateDigitalInvitation,
    generateUniqueInvitationCode,
    uploadInvitationMedia,
    getInvitationReferrers,
    getInvitationOrder,
    getInvitationAccessInfo,
} from '../../services/invitationApi';
import { getMediaUrl } from '../../utils/mediaUtils';

const slugifyLocal = (text) =>
    String(text || '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');

const AdminInvitationClientEditorPage = () => {
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const isEdit = Boolean(id);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [templates, setTemplates] = useState([]);
    const [referrers, setReferrers] = useState([]);
    const [accessInfo, setAccessInfo] = useState({ is_full_admin: false, my_referrers: [] });
    const [sourceOrder, setSourceOrder] = useState(null);
    const sourceOrderId = searchParams.get('order_id') || '';
    const [activeFormTab, setActiveFormTab] = useState('template'); // 'template' | 'couple' | 'events' | 'gallery' | 'gift' | 'texts'
    const [showMobilePreview, setShowMobilePreview] = useState(false);
    const [showCustomStudio, setShowCustomStudio] = useState(false);

    const [meta, setMeta] = useState({
        template: null,
        assigned_pic: '',
        unique_code: '',
        slug: '',
        title: 'Pernikahan Andi & Sari',
        client_name: '',
        client_phone: '',
        event_category: 'wedding',
        status: 'published',
    });

    const [clientData, setClientData] = useState(() => ({ ...DEFAULT_CLIENT_DATA }));
    const [customDesign, setCustomDesign] = useState(null);
    const [uploadingKey, setUploadingKey] = useState('');

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            try {
                const [tplRes, refRes, accRes] = await Promise.all([
                    getInvitationTemplates(),
                    getInvitationReferrers().catch(() => ({ data: [] })),
                    getInvitationAccessInfo().catch(() => ({ data: { is_full_admin: false, my_referrers: [] } })),
                ]);
                const tplList = tplRes.data?.results || tplRes.data || [];
                const refList = refRes.data?.results || refRes.data || [];
                const acc = accRes.data || { is_full_admin: false, my_referrers: [] };
                setTemplates(tplList);
                setReferrers(refList);
                setAccessInfo(acc);

                if (isEdit) {
                    const invRes = await getDigitalInvitation(id);
                    const inv = invRes.data;
                    setMeta({
                        template: inv.template,
                        assigned_pic: inv.assigned_pic || '',
                        unique_code: inv.unique_code || '',
                        slug: inv.slug || '',
                        title: inv.title || '',
                        client_name: inv.client_name || '',
                        client_phone: inv.client_phone || '',
                        event_category: inv.event_category || 'wedding',
                        status: inv.status || 'published',
                    });
                    setClientData({ ...DEFAULT_CLIENT_DATA, ...(inv.client_data || {}) });
                    setCustomDesign(inv.custom_design || null);
                    setActiveFormTab('couple');
                } else {
                    const [codeRes, ordRes] = await Promise.all([
                        generateUniqueInvitationCode().catch(() => ({ data: { unique_code: '' } })),
                        sourceOrderId ? getInvitationOrder(sourceOrderId).catch(() => null) : Promise.resolve(null),
                    ]);
                    const ord = ordRes?.data || null;
                    if (ord) {
                        setSourceOrder(ord);
                        const tplId = ord.template || Number(searchParams.get('template')) || tplList[0]?.id || null;
                        const generatedTitle = `Undangan ${ord.customer_name}`;
                        setMeta((prev) => ({
                            ...prev,
                            template: tplId,
                            assigned_pic: ord.assigned_pic || (!acc.is_full_admin && refList[0]?.id ? refList[0].id : ''),
                            unique_code: codeRes.data?.unique_code || '',
                            slug: slugifyLocal(ord.customer_name) || 'undangan-klien',
                            title: generatedTitle,
                            client_name: ord.customer_name || '',
                            client_phone: ord.customer_phone || '',
                        }));
                        setActiveFormTab('couple');
                    } else {
                        const preselectedTpl = Number(searchParams.get('template')) || tplList[0]?.id || null;
                        setMeta((prev) => ({
                            ...prev,
                            template: preselectedTpl,
                            assigned_pic: !acc.is_full_admin && refList[0]?.id ? refList[0].id : '',
                            unique_code: codeRes.data?.unique_code || '',
                            slug: 'andi-dan-sari',
                        }));
                    }
                }
            } catch (err) {
                console.error(err);
                alert(err?.response?.status === 403 || err?.response?.status === 404
                    ? 'Anda tidak memiliki akses ke undangan/pesanan ini.'
                    : 'Gagal memuat data undangan.');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [id, isEdit, searchParams, sourceOrderId]);

    const selectedTemplateObj = templates.find((t) => t.id === Number(meta.template)) || templates[0] || null;
    const effectiveDesign = customDesign || selectedTemplateObj?.design_config || { theme: {}, sections: [] };

    const handleRegenerateCode = async () => {
        try {
            const res = await generateUniqueInvitationCode();
            if (res.data?.unique_code) {
                setMeta((p) => ({ ...p, unique_code: res.data.unique_code }));
            }
        } catch {
            // ignore
        }
    };

    const handleUploadPhoto = async (fieldKey, file, isCustomPhoto = false) => {
        if (!file) return;
        setUploadingKey(fieldKey);
        try {
            const res = await uploadInvitationMedia(file, 'clients');
            const url = res.data?.url;
            if (url) {
                if (isCustomPhoto) {
                    setClientData((prev) => ({
                        ...prev,
                        custom_photos: { ...(prev.custom_photos || {}), [fieldKey]: url },
                    }));
                } else {
                    setClientData((prev) => ({ ...prev, [fieldKey]: url }));
                }
            }
        } catch {
            alert('Gagal mengunggah foto.');
        } finally {
            setUploadingKey('');
        }
    };

    const handleUploadGallery = async (files) => {
        if (!files || files.length === 0) return;
        setUploadingKey('gallery');
        try {
            const uploadedUrls = [];
            for (const f of Array.from(files)) {
                const res = await uploadInvitationMedia(f, 'gallery');
                if (res.data?.url) uploadedUrls.push({ url: res.data.url, caption: '' });
            }
            setClientData((prev) => ({
                ...prev,
                gallery: [...(prev.gallery || []), ...uploadedUrls],
            }));
        } catch {
            alert('Sebagian atau semua foto galeri gagal diunggah.');
        } finally {
            setUploadingKey('');
        }
    };

    const handleSave = async (e) => {
        e?.preventDefault();
        if (!meta.title.trim()) {
            alert('Judul undangan wajib diisi.');
            return;
        }
        setSaving(true);
        try {
            const payload = {
                template: meta.template,
                assigned_pic: meta.assigned_pic || null,
                unique_code: meta.unique_code.trim().toUpperCase(),
                slug: slugifyLocal(meta.slug || meta.title),
                title: meta.title.trim(),
                client_name: meta.client_name.trim(),
                client_phone: meta.client_phone.trim(),
                event_category: meta.event_category,
                status: meta.status,
                client_data: clientData,
                custom_design: customDesign,
                ...(sourceOrderId && !isEdit ? { source_order_id: Number(sourceOrderId) } : {}),
            };

            if (isEdit) {
                const res = await updateDigitalInvitation(id, payload);
                setMeta((p) => ({
                    ...p,
                    unique_code: res.data.unique_code,
                    slug: res.data.slug,
                }));
                alert('Undangan klien berhasil diperbarui!');
            } else {
                const res = await createDigitalInvitation(payload);
                alert(`Undangan berhasil dibuat! URL: /undangan/${res.data.unique_code}/${res.data.slug}`);
                navigate(`/dashboard/admin/invitations/client/${res.data.id}`, { replace: true });
            }
        } catch (err) {
            const detail =
                err?.response?.data?.unique_code?.[0] ||
                err?.response?.data?.detail ||
                'Gagal menyimpan undangan klien.';
            alert(detail);
        } finally {
            setSaving(false);
        }
    };

    const handleCustomStudioChange = useCallback((nextDesign) => {
        setCustomDesign(nextDesign);
    }, []);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    const publicUrl = `${window.location.origin}/undangan/${meta.unique_code || 'KODE'}/${meta.slug || 'slug-klien'}`;

    return (
        <div className="min-h-screen bg-slate-50 pb-24">
            <Helmet>
                <title>{isEdit ? `Edit: ${meta.title}` : 'Buat Undangan Klien Baru'} | Admin BAE</title>
            </Helmet>
            <Header />

            <div className="max-w-7xl mx-auto px-4 pt-4">
                {/* Top Action Bar */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm">
                    <div className="flex items-center gap-3">
                        <Link
                            to="/dashboard/admin/invitations"
                            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
                        >
                            <span className="material-icons">arrow_back</span>
                        </Link>
                        <div>
                            <h1 className="text-lg font-bold text-slate-900">
                                {isEdit ? 'Edit Undangan Klien' : 'Buat Undangan Klien Baru'}
                            </h1>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5">
                                <span className="font-mono bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded font-bold">
                                    /undangan/{meta.unique_code || '...'}/{meta.slug || '...'}
                                </span>
                                {isEdit && (
                                    <>
                                        <a
                                            href={`/undangan/${meta.unique_code}/${meta.slug}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-emerald-700 font-semibold hover:underline flex items-center gap-0.5"
                                        >
                                            Buka Live <span className="material-icons text-xs">open_in_new</span>
                                        </a>
                                        <a
                                            href={`/kirim-undangan/${meta.unique_code}/${meta.slug}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-amber-700 font-semibold hover:underline flex items-center gap-0.5"
                                        >
                                            Portal Kirim Tamu <span className="material-icons text-xs">send</span>
                                        </a>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setShowMobilePreview((v) => !v)}
                            className="lg:hidden px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
                        >
                            {showMobilePreview ? 'Tutup Preview' : 'Lihat Preview'}
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowCustomStudio(true)}
                            className="px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold hover:bg-amber-100 flex items-center gap-1.5"
                        >
                            <span className="material-icons text-sm">brush</span>
                            <span>{customDesign ? 'Edit Desain Khusus Klien' : 'Kustomisasi Desain Klien'}</span>
                        </button>
                        {customDesign && (
                            <button
                                type="button"
                                onClick={() => {
                                    if (window.confirm('Reset desain khusus klien agar mengikuti Master Template lagi?')) {
                                        setCustomDesign(null);
                                    }
                                }}
                                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                            >
                                Reset Desain
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={saving}
                            className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow flex items-center gap-1.5 disabled:opacity-60"
                        >
                            <span className="material-icons text-sm">save</span>
                            <span>{saving ? 'Menyimpan...' : 'Simpan Undangan'}</span>
                        </button>
                    </div>
                </div>

                {/* Source Order Banner (if processing from Incoming Order) */}
                {sourceOrder && (
                    <div className="mb-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <div>
                            <span className="font-extrabold text-amber-950">
                                Memproses Pesanan #{sourceOrder.order_number}
                            </span>
                            <span className="text-amber-800 ml-2">
                                • {sourceOrder.customer_name} (+{sourceOrder.customer_phone} • {sourceOrder.customer_email}) • {sourceOrder.package_name}
                            </span>
                            {sourceOrder.customer_notes && (
                                <p className="text-[11px] text-amber-900 mt-0.5">
                                    Catatan Pemesan: {sourceOrder.customer_notes}
                                </p>
                            )}
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold shrink-0 ${
                            sourceOrder.payment_status === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-200 text-amber-950'
                        }`}>
                            {sourceOrder.payment_status === 'paid' ? 'LUNAS' : 'MENUNGGU BAYAR'}
                        </span>
                    </div>
                )}

                {/* Main Split: Form Editor + Live Mobile Preview */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Left 7 cols: Form */}
                    <div className={`lg:col-span-7 space-y-4 ${showMobilePreview ? 'hidden lg:block' : ''}`}>
                        {/* URL & Client Identity Card */}
                        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                <div className="sm:col-span-2">
                                    <label className="block font-bold text-slate-700 mb-1">Judul Undangan</label>
                                    <input
                                        type="text"
                                        value={meta.title}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            setMeta((p) => ({
                                                ...p,
                                                title: val,
                                                slug: !isEdit && (!p.slug || p.slug === slugifyLocal(p.title)) ? slugifyLocal(val) : p.slug,
                                            }));
                                        }}
                                        placeholder="Misal: Pernikahan Andi & Sari"
                                        className="w-full px-3 py-2 border border-slate-300 rounded-xl font-medium"
                                    />
                                </div>
                                <div>
                                    <label className="block font-bold text-slate-700 mb-1">Kode Unik (Sebelum /)</label>
                                    <div className="flex gap-1.5">
                                        <input
                                            type="text"
                                            value={meta.unique_code}
                                            onChange={(e) => setMeta((p) => ({ ...p, unique_code: e.target.value.toUpperCase() }))}
                                            className="flex-1 px-3 py-2 border border-slate-300 rounded-xl font-mono font-bold uppercase"
                                            placeholder="BRK8X2"
                                        />
                                        <button
                                            type="button"
                                            onClick={handleRegenerateCode}
                                            className="px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
                                            title="Acak Kode Unik"
                                        >
                                            <span className="material-icons text-base">casino</span>
                                        </button>
                                    </div>
                                </div>
                                <div>
                                    <label className="block font-bold text-slate-700 mb-1">Slug URL (Setelah /)</label>
                                    <input
                                        type="text"
                                        value={meta.slug}
                                        onChange={(e) => setMeta((p) => ({ ...p, slug: slugifyLocal(e.target.value) }))}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
                                        placeholder="andi-dan-sari"
                                    />
                                </div>
                                <div>
                                    <label className="block font-bold text-slate-700 mb-1">Nama Klien (Pemesan)</label>
                                    <input
                                        type="text"
                                        value={meta.client_name}
                                        onChange={(e) => setMeta((p) => ({ ...p, client_name: e.target.value }))}
                                        placeholder="Nama klien untuk catatan admin"
                                        className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                                    />
                                </div>
                                <div>
                                    <label className="block font-bold text-slate-700 mb-1">No. WhatsApp Klien</label>
                                    <input
                                        type="text"
                                        value={meta.client_phone}
                                        onChange={(e) => setMeta((p) => ({ ...p, client_phone: e.target.value }))}
                                        placeholder="0812..."
                                        className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                                    />
                                </div>
                                <div>
                                    <label className="block font-bold text-slate-700 mb-1">PIC / Pembuat Pengerjaan</label>
                                    <select
                                        value={meta.assigned_pic || ''}
                                        disabled={!accessInfo.is_full_admin}
                                        onChange={(e) => setMeta((p) => ({ ...p, assigned_pic: e.target.value }))}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-xl disabled:bg-slate-100"
                                    >
                                        {accessInfo.is_full_admin && <option value="">-- Tanpa PIC Khusus --</option>}
                                        {referrers.map((r) => (
                                            <option key={r.id} value={r.id}>
                                                {r.display_name} (?ref={r.ref_code})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block font-bold text-slate-700 mb-1">Status Publikasi</label>
                                    <select
                                        value={meta.status}
                                        onChange={(e) => setMeta((p) => ({ ...p, status: e.target.value }))}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                                    >
                                        <option value="published">Aktif / Terbit</option>
                                        <option value="draft">Draft (Belum Publik)</option>
                                        <option value="archived">Arsip</option>
                                    </select>
                                </div>
                                <div className="flex items-end">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            navigator.clipboard?.writeText(publicUrl);
                                            alert(`Link disalin: ${publicUrl}`);
                                        }}
                                        className="w-full py-2 px-3 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold hover:bg-emerald-100 flex items-center justify-center gap-1"
                                    >
                                        <span className="material-icons text-sm">content_copy</span> Salin URL Lengkap
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Section Form Tabs */}
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                            <div className="flex overflow-x-auto border-b border-slate-200 bg-slate-50">
                                {[
                                    { key: 'template', label: '1. Pilih Template', icon: 'style' },
                                    { key: 'couple', label: '2. Mempelai & Foto', icon: 'favorite' },
                                    { key: 'events', label: '3. Acara & Story', icon: 'event' },
                                    { key: 'gallery', label: '4. Galeri & Musik', icon: 'collections' },
                                    { key: 'gift', label: '5. Amplop Digital', icon: 'card_giftcard' },
                                    { key: 'texts', label: '6. Teks & Ayat', icon: 'article' },
                                ].map((tab) => (
                                    <button
                                        key={tab.key}
                                        type="button"
                                        onClick={() => setActiveFormTab(tab.key)}
                                        className={`px-3.5 py-3 text-xs font-bold whitespace-nowrap flex items-center gap-1.5 border-b-2 transition ${activeFormTab === tab.key ? 'border-emerald-600 text-emerald-700 bg-white' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                                    >
                                        <span className="material-icons text-sm">{tab.icon}</span>
                                        <span>{tab.label}</span>
                                    </button>
                                ))}
                            </div>

                            <div className="p-5 text-xs space-y-4">
                                {/* TAB 1: PICK TEMPLATE */}
                                {activeFormTab === 'template' && (
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between">
                                            <p className="font-bold text-slate-700">Pilih Master Template untuk Klien Ini</p>
                                            <Link
                                                to="/dashboard/admin/invitations/template-studio"
                                                className="text-emerald-700 font-bold hover:underline"
                                            >
                                                + Buat Template Baru di Studio
                                            </Link>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            {templates.map((tpl) => {
                                                const isSelected = Number(meta.template) === tpl.id;
                                                const th = tpl.design_config?.theme || {};
                                                return (
                                                    <div
                                                        key={tpl.id}
                                                        onClick={() => setMeta((p) => ({ ...p, template: tpl.id }))}
                                                        className={`p-3.5 rounded-2xl border-2 cursor-pointer transition ${isSelected ? 'border-emerald-600 bg-emerald-50/50 shadow-sm' : 'border-slate-200 hover:border-emerald-300'}`}
                                                    >
                                                        <div className="flex items-center justify-between gap-2 mb-2">
                                                            <div className="flex items-center gap-1.5">
                                                                <span className="w-4 h-4 rounded-full border" style={{ backgroundColor: th.bgColor || '#FAF6EE' }} />
                                                                <span className="w-4 h-4 rounded-full border" style={{ backgroundColor: th.primaryColor || '#9E7B46' }} />
                                                                <span className="w-4 h-4 rounded-full border" style={{ backgroundColor: th.secondaryColor || '#D4AF37' }} />
                                                            </div>
                                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 uppercase">
                                                                {tpl.category}
                                                            </span>
                                                        </div>
                                                        <h4 className="font-bold text-sm text-slate-900">{tpl.name}</h4>
                                                        <p className="text-[11px] text-slate-500 line-clamp-2 mt-1">{tpl.description || 'Template Studio Kustom'}</p>
                                                        <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100">
                                                            <span className={`text-[11px] font-bold ${isSelected ? 'text-emerald-700' : 'text-slate-400'}`}>
                                                                {isSelected ? 'Terpilih' : 'Klik untuk pilih'}
                                                            </span>
                                                            <Link
                                                                to={`/dashboard/admin/invitations/template-studio/${tpl.id}`}
                                                                onClick={(e) => e.stopPropagation()}
                                                                className="text-[11px] font-semibold text-slate-600 hover:text-emerald-700"
                                                            >
                                                                Edit Template →
                                                            </Link>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {/* TAB 2: COUPLE & MAIN PHOTOS */}
                                {activeFormTab === 'couple' && (
                                    <div className="space-y-5">
                                        {/* Cover & Hero Photos */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            {[
                                                { key: 'cover_photo', label: 'Foto Sampul (Cover)' },
                                                { key: 'hero_photo', label: 'Foto Utama (Hero)' },
                                            ].map((p) => (
                                                <div key={p.key} className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                                                    <div className="font-bold text-slate-700">{p.label}</div>
                                                    {clientData[p.key] && (
                                                        <img src={getMediaUrl(clientData[p.key])} alt={p.label} className="w-full h-32 object-cover rounded-lg border" />
                                                    )}
                                                    <label className="block py-1.5 px-3 rounded-lg bg-slate-900 text-white text-center font-semibold cursor-pointer hover:bg-slate-800">
                                                        {uploadingKey === p.key ? 'Mengunggah...' : 'Upload Foto'}
                                                        <input
                                                            type="file"
                                                            accept="image/*"
                                                            className="hidden"
                                                            onChange={(e) => handleUploadPhoto(p.key, e.target.files?.[0])}
                                                        />
                                                    </label>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Groom */}
                                        <div className="p-4 rounded-2xl border border-slate-200 space-y-3">
                                            <h4 className="font-bold text-sm text-emerald-800">Data Mempelai Pria</h4>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <div>
                                                    <label className="block font-semibold mb-1">Nama Panggilan Pria</label>
                                                    <input
                                                        type="text"
                                                        value={clientData.groom_nickname}
                                                        onChange={(e) => setClientData((p) => ({ ...p, groom_nickname: e.target.value }))}
                                                        className="w-full px-3 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block font-semibold mb-1">Nama Lengkap & Gelar</label>
                                                    <input
                                                        type="text"
                                                        value={clientData.groom_full_name}
                                                        onChange={(e) => setClientData((p) => ({ ...p, groom_full_name: e.target.value }))}
                                                        className="w-full px-3 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                                <div className="sm:col-span-2">
                                                    <label className="block font-semibold mb-1">Keterangan Orang Tua</label>
                                                    <input
                                                        type="text"
                                                        value={clientData.groom_parents}
                                                        onChange={(e) => setClientData((p) => ({ ...p, groom_parents: e.target.value }))}
                                                        className="w-full px-3 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block font-semibold mb-1">Instagram</label>
                                                    <input
                                                        type="text"
                                                        value={clientData.groom_instagram}
                                                        onChange={(e) => setClientData((p) => ({ ...p, groom_instagram: e.target.value }))}
                                                        className="w-full px-3 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block font-semibold mb-1">Foto Mempelai Pria</label>
                                                    <div className="flex items-center gap-2">
                                                        {clientData.groom_photo && (
                                                            <img src={getMediaUrl(clientData.groom_photo)} alt="Pria" className="w-10 h-10 rounded-lg object-cover border" />
                                                        )}
                                                        <label className="flex-1 py-1.5 px-3 rounded-lg bg-emerald-700 text-white text-center font-semibold cursor-pointer">
                                                            {uploadingKey === 'groom_photo' ? 'Uploading...' : 'Upload Foto Pria'}
                                                            <input
                                                                type="file"
                                                                accept="image/*"
                                                                className="hidden"
                                                                onChange={(e) => handleUploadPhoto('groom_photo', e.target.files?.[0])}
                                                            />
                                                        </label>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Bride */}
                                        <div className="p-4 rounded-2xl border border-slate-200 space-y-3">
                                            <h4 className="font-bold text-sm text-rose-800">Data Mempelai Wanita</h4>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <div>
                                                    <label className="block font-semibold mb-1">Nama Panggilan Wanita</label>
                                                    <input
                                                        type="text"
                                                        value={clientData.bride_nickname}
                                                        onChange={(e) => setClientData((p) => ({ ...p, bride_nickname: e.target.value }))}
                                                        className="w-full px-3 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block font-semibold mb-1">Nama Lengkap & Gelar</label>
                                                    <input
                                                        type="text"
                                                        value={clientData.bride_full_name}
                                                        onChange={(e) => setClientData((p) => ({ ...p, bride_full_name: e.target.value }))}
                                                        className="w-full px-3 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                                <div className="sm:col-span-2">
                                                    <label className="block font-semibold mb-1">Keterangan Orang Tua</label>
                                                    <input
                                                        type="text"
                                                        value={clientData.bride_parents}
                                                        onChange={(e) => setClientData((p) => ({ ...p, bride_parents: e.target.value }))}
                                                        className="w-full px-3 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block font-semibold mb-1">Instagram</label>
                                                    <input
                                                        type="text"
                                                        value={clientData.bride_instagram}
                                                        onChange={(e) => setClientData((p) => ({ ...p, bride_instagram: e.target.value }))}
                                                        className="w-full px-3 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block font-semibold mb-1">Foto Mempelai Wanita</label>
                                                    <div className="flex items-center gap-2">
                                                        {clientData.bride_photo && (
                                                            <img src={getMediaUrl(clientData.bride_photo)} alt="Wanita" className="w-10 h-10 rounded-lg object-cover border" />
                                                        )}
                                                        <label className="flex-1 py-1.5 px-3 rounded-lg bg-emerald-700 text-white text-center font-semibold cursor-pointer">
                                                            {uploadingKey === 'bride_photo' ? 'Uploading...' : 'Upload Foto Wanita'}
                                                            <input
                                                                type="file"
                                                                accept="image/*"
                                                                className="hidden"
                                                                onChange={(e) => handleUploadPhoto('bride_photo', e.target.files?.[0])}
                                                            />
                                                        </label>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Extra custom photo slots */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            {['custom_photo_1', 'custom_photo_2'].map((slot, idx) => (
                                                <div key={slot} className="p-3 rounded-xl border border-slate-200 space-y-2">
                                                    <div className="font-semibold">Slot Foto Tambahan {idx + 1}</div>
                                                    {clientData.custom_photos?.[slot] && (
                                                        <img src={getMediaUrl(clientData.custom_photos[slot])} alt={slot} className="w-full h-24 object-cover rounded-lg" />
                                                    )}
                                                    <label className="block py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-center font-semibold cursor-pointer">
                                                        Upload Slot {idx + 1}
                                                        <input
                                                            type="file"
                                                            accept="image/*"
                                                            className="hidden"
                                                            onChange={(e) => handleUploadPhoto(slot, e.target.files?.[0], true)}
                                                        />
                                                    </label>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* TAB 3: EVENTS & STORY */}
                                {activeFormTab === 'events' && (
                                    <div className="space-y-5">
                                        <div>
                                            <label className="block font-bold mb-1">Tanggal & Jam Hitung Mundur (Countdown)</label>
                                            <input
                                                type="datetime-local"
                                                value={clientData.main_event_datetime || ''}
                                                onChange={(e) => setClientData((p) => ({ ...p, main_event_datetime: e.target.value }))}
                                                className="w-full px-3 py-2 border rounded-xl"
                                            />
                                        </div>

                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between">
                                                <h4 className="font-bold text-sm">Daftar Acara (Akad, Resepsi, dll.)</h4>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setClientData((p) => ({
                                                            ...p,
                                                            events: [
                                                                ...(p.events || []),
                                                                { title: 'Acara Baru', date: '2026-12-20', time_start: '09:00 WIB', time_end: '12:00 WIB', venue: '', address: '', maps_url: '' },
                                                            ],
                                                        }))
                                                    }
                                                    className="px-3 py-1 rounded-lg bg-emerald-700 text-white font-bold"
                                                >
                                                    + Tambah Acara
                                                </button>
                                            </div>
                                            {(clientData.events || []).map((ev, idx) => (
                                                <div key={idx} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5">
                                                    <div className="flex justify-between items-center">
                                                        <span className="font-bold text-emerald-800">Acara #{idx + 1}</span>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setClientData((p) => ({
                                                                    ...p,
                                                                    events: p.events.filter((_, i) => i !== idx),
                                                                }))
                                                            }
                                                            className="text-red-500 font-semibold"
                                                        >
                                                            Hapus
                                                        </button>
                                                    </div>
                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                        <input
                                                            type="text"
                                                            placeholder="Nama Acara (misal: Akad Nikah)"
                                                            value={ev.title}
                                                            onChange={(e) => {
                                                                const next = [...clientData.events];
                                                                next[idx] = { ...ev, title: e.target.value };
                                                                setClientData((p) => ({ ...p, events: next }));
                                                            }}
                                                            className="px-2.5 py-1.5 border rounded-lg bg-white"
                                                        />
                                                        <input
                                                            type="date"
                                                            value={ev.date}
                                                            onChange={(e) => {
                                                                const next = [...clientData.events];
                                                                next[idx] = { ...ev, date: e.target.value };
                                                                setClientData((p) => ({ ...p, events: next }));
                                                            }}
                                                            className="px-2.5 py-1.5 border rounded-lg bg-white"
                                                        />
                                                        <input
                                                            type="text"
                                                            placeholder="Jam Mulai (08:00 WIB)"
                                                            value={ev.time_start}
                                                            onChange={(e) => {
                                                                const next = [...clientData.events];
                                                                next[idx] = { ...ev, time_start: e.target.value };
                                                                setClientData((p) => ({ ...p, events: next }));
                                                            }}
                                                            className="px-2.5 py-1.5 border rounded-lg bg-white"
                                                        />
                                                        <input
                                                            type="text"
                                                            placeholder="Jam Selesai (10:00 WIB)"
                                                            value={ev.time_end}
                                                            onChange={(e) => {
                                                                const next = [...clientData.events];
                                                                next[idx] = { ...ev, time_end: e.target.value };
                                                                setClientData((p) => ({ ...p, events: next }));
                                                            }}
                                                            className="px-2.5 py-1.5 border rounded-lg bg-white"
                                                        />
                                                        <input
                                                            type="text"
                                                            placeholder="Nama Gedung / Masjid"
                                                            value={ev.venue}
                                                            onChange={(e) => {
                                                                const next = [...clientData.events];
                                                                next[idx] = { ...ev, venue: e.target.value };
                                                                setClientData((p) => ({ ...p, events: next }));
                                                            }}
                                                            className="sm:col-span-2 px-2.5 py-1.5 border rounded-lg bg-white"
                                                        />
                                                        <textarea
                                                            rows={2}
                                                            placeholder="Alamat Lengkap"
                                                            value={ev.address}
                                                            onChange={(e) => {
                                                                const next = [...clientData.events];
                                                                next[idx] = { ...ev, address: e.target.value };
                                                                setClientData((p) => ({ ...p, events: next }));
                                                            }}
                                                            className="sm:col-span-2 px-2.5 py-1.5 border rounded-lg bg-white"
                                                        />
                                                        <input
                                                            type="url"
                                                            placeholder="Link Google Maps (https://maps.google.com/...)"
                                                            value={ev.maps_url}
                                                            onChange={(e) => {
                                                                const next = [...clientData.events];
                                                                next[idx] = { ...ev, maps_url: e.target.value };
                                                                setClientData((p) => ({ ...p, events: next }));
                                                            }}
                                                            className="sm:col-span-2 px-2.5 py-1.5 border rounded-lg bg-white"
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Stories */}
                                        <div className="space-y-3 pt-3 border-t">
                                            <div className="flex items-center justify-between">
                                                <h4 className="font-bold text-sm">Linimasa Kisah Cinta</h4>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setClientData((p) => ({
                                                            ...p,
                                                            stories: [...(p.stories || []), { year: '2026', title: 'Momen Spesial', description: '' }],
                                                        }))
                                                    }
                                                    className="px-3 py-1 rounded-lg bg-slate-800 text-white font-bold"
                                                >
                                                    + Tambah Cerita
                                                </button>
                                            </div>
                                            {(clientData.stories || []).map((st, idx) => (
                                                <div key={idx} className="p-3 rounded-xl border border-slate-200 space-y-2">
                                                    <div className="flex gap-2">
                                                        <input
                                                            type="text"
                                                            placeholder="Tahun"
                                                            value={st.year}
                                                            onChange={(e) => {
                                                                const next = [...clientData.stories];
                                                                next[idx] = { ...st, year: e.target.value };
                                                                setClientData((p) => ({ ...p, stories: next }));
                                                            }}
                                                            className="w-24 px-2 py-1 border rounded-lg"
                                                        />
                                                        <input
                                                            type="text"
                                                            placeholder="Judul Momen"
                                                            value={st.title}
                                                            onChange={(e) => {
                                                                const next = [...clientData.stories];
                                                                next[idx] = { ...st, title: e.target.value };
                                                                setClientData((p) => ({ ...p, stories: next }));
                                                            }}
                                                            className="flex-1 px-2 py-1 border rounded-lg"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setClientData((p) => ({
                                                                    ...p,
                                                                    stories: p.stories.filter((_, i) => i !== idx),
                                                                }))
                                                            }
                                                            className="text-red-500"
                                                        >
                                                            <span className="material-icons text-base">delete</span>
                                                        </button>
                                                    </div>
                                                    <textarea
                                                        rows={2}
                                                        placeholder="Cerita singkat..."
                                                        value={st.description}
                                                        onChange={(e) => {
                                                            const next = [...clientData.stories];
                                                            next[idx] = { ...st, description: e.target.value };
                                                            setClientData((p) => ({ ...p, stories: next }));
                                                        }}
                                                        className="w-full px-2 py-1 border rounded-lg"
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* TAB 4: GALLERY & MUSIC */}
                                {activeFormTab === 'gallery' && (
                                    <div className="space-y-5">
                                        <div>
                                            <div className="flex items-center justify-between mb-2">
                                                <h4 className="font-bold text-sm">Galeri Foto Prewedding Klien</h4>
                                                <label className="px-3 py-1.5 rounded-xl bg-emerald-700 text-white font-bold cursor-pointer">
                                                    {uploadingKey === 'gallery' ? 'Mengunggah...' : '+ Upload Banyak Foto'}
                                                    <input
                                                        type="file"
                                                        multiple
                                                        accept="image/*"
                                                        className="hidden"
                                                        onChange={(e) => handleUploadGallery(e.target.files)}
                                                    />
                                                </label>
                                            </div>
                                            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                                                {(clientData.gallery || []).map((img, idx) => (
                                                    <div key={idx} className="relative aspect-square rounded-xl overflow-hidden border group">
                                                        <img src={getMediaUrl(img.url || img)} alt={`Galeri ${idx}`} className="w-full h-full object-cover" />
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setClientData((p) => ({
                                                                    ...p,
                                                                    gallery: p.gallery.filter((_, i) => i !== idx),
                                                                }))
                                                            }
                                                            className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition"
                                                        >
                                                            <span className="material-icons text-xs">close</span>
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="pt-4 border-t space-y-2">
                                            <h4 className="font-bold text-sm">Musik Latar Khusus Klien (Opsional)</h4>
                                            <p className="text-[11px] text-slate-500">
                                                Jika kosong, undangan memakai musik bawaan template.
                                            </p>
                                            <input
                                                type="text"
                                                placeholder="URL MP3 / Audio"
                                                value={clientData.music_url || ''}
                                                onChange={(e) => setClientData((p) => ({ ...p, music_url: e.target.value }))}
                                                className="w-full px-3 py-2 border rounded-xl"
                                            />
                                            <label className="inline-block px-4 py-2 rounded-xl bg-amber-600 text-white font-bold cursor-pointer">
                                                {uploadingKey === 'music_url' ? 'Mengunggah...' : 'Upload File MP3 Klien'}
                                                <input
                                                    type="file"
                                                    accept="audio/*"
                                                    className="hidden"
                                                    onChange={async (e) => {
                                                        const f = e.target.files?.[0];
                                                        if (!f) return;
                                                        setUploadingKey('music_url');
                                                        try {
                                                            const res = await uploadInvitationMedia(f, 'music');
                                                            if (res.data?.url) {
                                                                setClientData((p) => ({
                                                                    ...p,
                                                                    music_url: res.data.url,
                                                                    music_title: f.name,
                                                                }));
                                                            }
                                                        } finally {
                                                            setUploadingKey('');
                                                        }
                                                    }}
                                                />
                                            </label>
                                        </div>
                                    </div>
                                )}

                                {/* TAB 5: DIGITAL GIFT */}
                                {activeFormTab === 'gift' && (
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <h4 className="font-bold text-sm">Rekening / E-Wallet Amplop Digital</h4>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setClientData((p) => ({
                                                        ...p,
                                                        gifts: [...(p.gifts || []), { bank_name: 'BCA', account_number: '', account_holder: '' }],
                                                    }))
                                                }
                                                className="px-3 py-1 rounded-lg bg-emerald-700 text-white font-bold"
                                            >
                                                + Tambah Rekening
                                            </button>
                                        </div>
                                        {(clientData.gifts || []).map((g, idx) => (
                                            <div key={idx} className="p-3 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-2 relative">
                                                <input
                                                    type="text"
                                                    placeholder="Nama Bank / E-Wallet"
                                                    value={g.bank_name}
                                                    onChange={(e) => {
                                                        const next = [...clientData.gifts];
                                                        next[idx] = { ...g, bank_name: e.target.value };
                                                        setClientData((p) => ({ ...p, gifts: next }));
                                                    }}
                                                    className="px-2.5 py-1.5 border rounded-lg"
                                                />
                                                <input
                                                    type="text"
                                                    placeholder="Nomor Rekening"
                                                    value={g.account_number}
                                                    onChange={(e) => {
                                                        const next = [...clientData.gifts];
                                                        next[idx] = { ...g, account_number: e.target.value };
                                                        setClientData((p) => ({ ...p, gifts: next }));
                                                    }}
                                                    className="px-2.5 py-1.5 border rounded-lg font-mono"
                                                />
                                                <div className="flex gap-1.5">
                                                    <input
                                                        type="text"
                                                        placeholder="Atas Nama"
                                                        value={g.account_holder}
                                                        onChange={(e) => {
                                                            const next = [...clientData.gifts];
                                                            next[idx] = { ...g, account_holder: e.target.value };
                                                            setClientData((p) => ({ ...p, gifts: next }));
                                                        }}
                                                        className="flex-1 px-2.5 py-1.5 border rounded-lg"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setClientData((p) => ({
                                                                ...p,
                                                                gifts: p.gifts.filter((_, i) => i !== idx),
                                                            }))
                                                        }
                                                        className="text-red-500 px-1"
                                                    >
                                                        <span className="material-icons text-base">delete</span>
                                                    </button>
                                                </div>
                                            </div>
                                        ))}

                                        <div>
                                            <label className="block font-bold mb-1">Alamat Pengiriman Kado Fisik (Opsional)</label>
                                            <textarea
                                                rows={2}
                                                value={clientData.gift_address || ''}
                                                onChange={(e) => setClientData((p) => ({ ...p, gift_address: e.target.value }))}
                                                className="w-full px-3 py-2 border rounded-xl"
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* TAB 6: TEXTS & QUOTES */}
                                {activeFormTab === 'texts' && (
                                    <div className="space-y-3">
                                        <div>
                                            <label className="block font-bold mb-1">Salam Pembuka</label>
                                            <input
                                                type="text"
                                                value={clientData.opening_greeting || ''}
                                                onChange={(e) => setClientData((p) => ({ ...p, opening_greeting: e.target.value }))}
                                                className="w-full px-3 py-2 border rounded-xl"
                                            />
                                        </div>
                                        <div>
                                            <label className="block font-bold mb-1">Kalimat Pengantar Undangan</label>
                                            <textarea
                                                rows={3}
                                                value={clientData.opening_text || ''}
                                                onChange={(e) => setClientData((p) => ({ ...p, opening_text: e.target.value }))}
                                                className="w-full px-3 py-2 border rounded-xl"
                                            />
                                        </div>
                                        <div>
                                            <label className="block font-bold mb-1">Kutipan Ayat / Doa</label>
                                            <textarea
                                                rows={3}
                                                value={clientData.quote_text || ''}
                                                onChange={(e) => setClientData((p) => ({ ...p, quote_text: e.target.value }))}
                                                className="w-full px-3 py-2 border rounded-xl"
                                            />
                                        </div>
                                        <div>
                                            <label className="block font-bold mb-1">Sumber Kutipan</label>
                                            <input
                                                type="text"
                                                value={clientData.quote_source || ''}
                                                onChange={(e) => setClientData((p) => ({ ...p, quote_source: e.target.value }))}
                                                className="w-full px-3 py-2 border rounded-xl"
                                            />
                                        </div>
                                        <div>
                                            <label className="block font-bold mb-1">Kalimat Penutup</label>
                                            <textarea
                                                rows={2}
                                                value={clientData.closing_text || ''}
                                                onChange={(e) => setClientData((p) => ({ ...p, closing_text: e.target.value }))}
                                                className="w-full px-3 py-2 border rounded-xl"
                                            />
                                        </div>
                                        <div>
                                            <label className="block font-bold mb-1">Turut Mengundang</label>
                                            <textarea
                                                rows={2}
                                                value={clientData.turut_mengundang || ''}
                                                onChange={(e) => setClientData((p) => ({ ...p, turut_mengundang: e.target.value }))}
                                                className="w-full px-3 py-2 border rounded-xl"
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right 5 cols: Live Preview Frame */}
                    <div className={`lg:col-span-5 ${showMobilePreview ? 'block' : 'hidden lg:block'} sticky top-4`}>
                        <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-sm">
                            <div className="flex items-center justify-between mb-2 px-1">
                                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                    Live Preview ({selectedTemplateObj?.name || 'Template'})
                                </span>
                                <span className="text-[11px] text-slate-400">
                                    {customDesign ? 'Desain Kustom Klien' : 'Ikut Master Template'}
                                </span>
                            </div>
                            <div className="max-h-[78vh] overflow-y-auto rounded-[24px] border-[5px] border-slate-900 shadow-inner">
                                <InvitationCanvasRenderer
                                    designConfig={effectiveDesign}
                                    clientData={clientData}
                                    guestName="Bapak Ahmad Fauzi"
                                    mode="preview"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Optional Per-Client Custom Design Studio Modal */}
            {showCustomStudio && (
                <div className="fixed inset-0 z-50 bg-slate-900">
                    <InvitationVisualStudio
                        initialDesign={effectiveDesign}
                        previewClientData={clientData}
                        onChangeDesign={handleCustomStudioChange}
                        headerLeft={
                            <div className="flex items-center gap-2">
                                <span className="material-icons text-amber-600">brush</span>
                                <div>
                                    <div className="text-sm font-bold">Kustomisasi Desain Khusus Klien</div>
                                    <div className="text-[11px] text-slate-500">{meta.title}</div>
                                </div>
                            </div>
                        }
                        headerRight={
                            <button
                                type="button"
                                onClick={() => setShowCustomStudio(false)}
                                className="px-4 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-bold"
                            >
                                Selesai &amp; Terapkan ke Klien
                            </button>
                        }
                    />
                </div>
            )}

            <NavigationButton />
        </div>
    );
};

export default AdminInvitationClientEditorPage;
