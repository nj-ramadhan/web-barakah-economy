import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import Header from '../../components/layout/Header';
import NavigationButton from '../../components/layout/Navigation';
import {
    getDigitalInvitations,
    deleteDigitalInvitation,
    duplicateDigitalInvitation,
    getInvitationTemplates,
    deleteInvitationTemplate,
    duplicateInvitationTemplate,
    getInvitationAssets,
    uploadInvitationAsset,
    deleteInvitationAsset,
    getInvitationRsvps,
    toggleInvitationRsvpVisibility,
    deleteInvitationRsvp,
    exportInvitationRsvp,
    getInvitationLandingSettings,
    updateInvitationLandingSettings,
    getInvitationReferrers,
    createInvitationReferrer,
    updateInvitationReferrer,
    deleteInvitationReferrer,
    getInvitationEligibleUsers,
    getInvitationAccessInfo,
    getInvitationOrders,
    getInvitationOrdersSummary,
    assignInvitationOrderPic,
    updateInvitationOrderStatus,
    deleteInvitationOrder,
    uploadInvitationMedia,
} from '../../services/invitationApi';
import { getMediaUrl } from '../../utils/mediaUtils';
import { buildGuestInvitationUrl } from '../../components/invitations/invitationDefaults';

const FULFILLMENT_LABELS = {
    new: { text: 'Baru / Perlu Follow Up', cls: 'bg-amber-100 text-amber-900' },
    followed_up: { text: 'Sudah Di-Follow Up', cls: 'bg-sky-100 text-sky-900' },
    in_progress: { text: 'Sedang Dikerjakan', cls: 'bg-indigo-100 text-indigo-900' },
    completed: { text: 'Selesai / Terbit', cls: 'bg-emerald-100 text-emerald-900' },
    cancelled: { text: 'Dibatalkan', cls: 'bg-slate-200 text-slate-600' },
};

const AdminInvitationsPage = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('orders'); // 'orders' | 'clients' | 'templates' | 'assets' | 'landing'
    const [loading, setLoading] = useState(true);
    const [accessInfo, setAccessInfo] = useState({ is_full_admin: false, my_referrers: [] });

    // Orders state
    const [orders, setOrders] = useState([]);
    const [orderSummary, setOrderSummary] = useState({ total: 0, paid: 0, pending_payment: 0, unclaimed: 0, need_followup: 0, completed: 0 });
    const [orderSearchQ, setOrderSearchQ] = useState('');
    const [orderPaymentFilter, setOrderPaymentFilter] = useState('all');
    const [orderFulfillmentFilter, setOrderFulfillmentFilter] = useState('all');
    const [orderClaimFilter, setOrderClaimFilter] = useState('all');
    const [assigningOrder, setAssigningOrder] = useState(null);
    const [assignPicId, setAssignPicId] = useState('');
    const [assignNote, setAssignNote] = useState('');
    const [savingAssign, setSavingAssign] = useState(false);
    const [proofPreviewUrl, setProofPreviewUrl] = useState('');

    // Clients state
    const [invitations, setInvitations] = useState([]);
    const [searchQ, setSearchQ] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    // Templates state
    const [templates, setTemplates] = useState([]);

    // Assets state
    const [assets, setAssets] = useState([]);
    const [uploadingAsset, setUploadingAsset] = useState(false);

    // Guest Link Generator modal
    const [shareModalInv, setShareModalInv] = useState(null);
    const [guestInput, setGuestInput] = useState('Bapak Ahmad & Ibu');
    const [guestLinkFormat, setGuestLinkFormat] = useState('query'); // 'query' | 'amp' | 'path'
    const [copiedLink, setCopiedLink] = useState(false);

    // RSVP modal
    const [rsvpModalInv, setRsvpModalInv] = useState(null);
    const [rsvps, setRsvps] = useState([]);
    const [rsvpFilterModal, setRsvpFilterModal] = useState('all');
    const [exportingRsvp, setExportingRsvp] = useState('');
    const [loadingRsvps, setLoadingRsvps] = useState(false);
    const [forbidden, setForbidden] = useState(false);

    // Landing Page & Referral WA state
    const [landingSetting, setLandingSetting] = useState({
        hero_badge: '',
        hero_title: '',
        hero_subtitle: '',
        default_whatsapp: '',
        default_pic_name: '',
        wa_message_template: '',
        pricing_packages: [],
        music_enabled: true,
        music_autoplay: true,
        music_url: '',
        music_title: 'Musik Latar Undangan',
    });
    const [uploadingLandingMusic, setUploadingLandingMusic] = useState(false);
    const [savingLanding, setSavingLanding] = useState(false);
    const [referrers, setReferrers] = useState([]);
    const [eligibleUsers, setEligibleUsers] = useState([]);
    const [userSearchQuery, setUserSearchQuery] = useState('');
    const [searchingUsers, setSearchingUsers] = useState(false);
    const [showUserPicker, setShowUserPicker] = useState(false);
    const [selectedUserObj, setSelectedUserObj] = useState(null);
    const [editingReferrerId, setEditingReferrerId] = useState(null);
    const [referrerForm, setReferrerForm] = useState({
        user: '',
        ref_code: '',
        display_name: '',
        whatsapp_number: '',
        role_title: 'Desainer & PIC Undangan',
        is_active: true,
    });
    const [savingReferrer, setSavingReferrer] = useState(false);

    const loadAll = useCallback(async () => {
        setLoading(true);
        setForbidden(false);
        try {
            const accessRes = await getInvitationAccessInfo();
            const acc = accessRes.data || { is_full_admin: false, my_referrers: [] };
            setAccessInfo(acc);

            const [invRes, tplRes, astRes, landRes, refRes, ordRes, sumRes, usrRes] = await Promise.all([
                getDigitalInvitations({ status: statusFilter, q: searchQ }),
                getInvitationTemplates(),
                getInvitationAssets('all'),
                getInvitationLandingSettings(),
                getInvitationReferrers(),
                getInvitationOrders({
                    payment_status: orderPaymentFilter,
                    fulfillment_status: orderFulfillmentFilter,
                    claim: orderClaimFilter,
                    q: orderSearchQ,
                }),
                getInvitationOrdersSummary(),
                acc.is_full_admin ? getInvitationEligibleUsers().catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
            ]);
            setInvitations(invRes.data?.results || invRes.data || []);
            setTemplates(tplRes.data?.results || tplRes.data || []);
            setAssets(astRes.data?.results || astRes.data || []);
            if (landRes.data) setLandingSetting(landRes.data);
            setReferrers(refRes.data?.results || refRes.data || []);
            setOrders(ordRes.data?.results || ordRes.data || []);
            if (sumRes.data) setOrderSummary(sumRes.data);
            setEligibleUsers(usrRes.data || []);
        } catch (err) {
            if (err?.response?.status === 403) {
                setForbidden(true);
            } else {
                console.error('Error loading invitations hub:', err);
            }
        } finally {
            setLoading(false);
        }
    }, [statusFilter, searchQ, orderPaymentFilter, orderFulfillmentFilter, orderClaimFilter, orderSearchQ]);

    const openAssignModal = (ord) => {
        setAssigningOrder(ord);
        setAssignPicId(ord.assigned_pic ? String(ord.assigned_pic) : '');
        setAssignNote(ord.claim_note || '');
    };

    const handleAssignOrderSubmit = async (e) => {
        e.preventDefault();
        if (!assigningOrder) return;
        setSavingAssign(true);
        try {
            await assignInvitationOrderPic(assigningOrder.id, assignPicId || null, assignNote);
            setAssigningOrder(null);
            loadAll();
        } catch (err) {
            alert(err?.response?.data?.detail || 'Gagal mengirim hak klaim / menugaskan PIC.');
        } finally {
            setSavingAssign(false);
        }
    };

    const handleOrderStatusChange = async (ord, updates) => {
        try {
            await updateInvitationOrderStatus(ord.id, updates);
            loadAll();
        } catch (err) {
            alert(err?.response?.data?.detail || 'Gagal memperbarui status pesanan.');
        }
    };

    const handleDeleteOrder = async (ord) => {
        if (!window.confirm(`Hapus pesanan ${ord.order_number} (${ord.customer_name})?`)) return;
        try {
            await deleteInvitationOrder(ord.id);
            loadAll();
        } catch {
            alert('Gagal menghapus pesanan.');
        }
    };

    useEffect(() => {
        const user = JSON.parse(localStorage.getItem('user'));
        if (!user) {
            navigate('/login');
            return;
        }
        loadAll();
    }, [navigate, loadAll]);

    const handleDeleteInvitation = async (inv) => {
        if (!window.confirm(`Hapus undangan "${inv.title}" (${inv.unique_code})?`)) return;
        try {
            await deleteDigitalInvitation(inv.id);
            loadAll();
        } catch {
            alert('Gagal menghapus undangan.');
        }
    };

    const handleDuplicateInvitation = async (inv) => {
        try {
            const res = await duplicateDigitalInvitation(inv.id);
            alert(`Berhasil diduplikasi dengan kode baru: ${res.data.unique_code}`);
            loadAll();
        } catch {
            alert('Gagal menduplikasi undangan.');
        }
    };

    const handleDeleteTemplate = async (tpl) => {
        if (!window.confirm(`Hapus master template "${tpl.name}"?`)) return;
        try {
            await deleteInvitationTemplate(tpl.id);
            loadAll();
        } catch {
            alert('Gagal menghapus template.');
        }
    };

    const handleDuplicateTemplate = async (tpl) => {
        try {
            await duplicateInvitationTemplate(tpl.id);
            loadAll();
        } catch {
            alert('Gagal menduplikasi template.');
        }
    };

    const openRsvpModal = async (inv) => {
        setRsvpModalInv(inv);
        setLoadingRsvps(true);
        try {
            const res = await getInvitationRsvps(inv.id);
            setRsvps(res.data || []);
        } catch {
            setRsvps([]);
        } finally {
            setLoadingRsvps(false);
        }
    };

    const handleToggleRsvp = async (rsvp) => {
        if (!rsvpModalInv) return;
        try {
            const res = await toggleInvitationRsvpVisibility(rsvpModalInv.id, rsvp.id, !rsvp.is_visible);
            setRsvps((prev) => prev.map((r) => (r.id === rsvp.id ? res.data : r)));
        } catch {
            alert('Gagal mengubah visibilitas ucapan.');
        }
    };

    const handleDeleteRsvp = async (rsvp) => {
        if (!rsvpModalInv || !window.confirm('Hapus ucapan ini?')) return;
        try {
            await deleteInvitationRsvp(rsvpModalInv.id, rsvp.id);
            setRsvps((prev) => prev.filter((r) => r.id !== rsvp.id));
            loadAll();
        } catch {
            alert('Gagal menghapus ucapan.');
        }
    };

    const handleDownloadRsvpExport = async (inv, exportFormat = 'xlsx', attendance = 'all') => {
        if (!inv) return;
        setExportingRsvp(exportFormat);
        try {
            const res = await exportInvitationRsvp(inv.id, exportFormat, attendance);
            const blob = new Blob([res.data], {
                type:
                    exportFormat === 'csv'
                        ? 'text/csv;charset=utf-8;'
                        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `rsvp_ucapan_${inv.slug || inv.unique_code}_${inv.unique_code}.${exportFormat}`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
        } catch {
            alert(`Gagal mengunduh file ${exportFormat.toUpperCase()}.`);
        } finally {
            setExportingRsvp('');
        }
    };

    const handleUploadGlobalAsset = async (e, category) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;
        setUploadingAsset(true);
        try {
            for (const file of files) {
                await uploadInvitationAsset(file, file.name.replace(/\.[^.]+$/, ''), category);
            }
            loadAll();
        } catch {
            alert('Sebagian atau seluruh aset gagal diunggah.');
        } finally {
            setUploadingAsset(false);
            e.target.value = '';
        }
    };

    const buildGuestLink = (inv, guest) => {
        return buildGuestInvitationUrl(
            window.location.origin,
            inv.unique_code,
            inv.slug,
            guest,
            guestLinkFormat
        );
    };

    const handleSaveLandingSetting = async (e) => {
        e.preventDefault();
        setSavingLanding(true);
        try {
            const res = await updateInvitationLandingSettings(landingSetting);
            setLandingSetting(res.data);
            alert('Pengaturan Landing Page & Nomor WA Default berhasil disimpan!');
        } catch {
            alert('Gagal menyimpan pengaturan landing page.');
        } finally {
            setSavingLanding(false);
        }
    };

    useEffect(() => {
        if (activeTab !== 'landing' || !accessInfo.is_full_admin) return;
        const timer = setTimeout(async () => {
            setSearchingUsers(true);
            try {
                const res = await getInvitationEligibleUsers(userSearchQuery.trim());
                setEligibleUsers(res.data || []);
            } catch {
                // ignore
            } finally {
                setSearchingUsers(false);
            }
        }, 260);
        return () => clearTimeout(timer);
    }, [userSearchQuery, activeTab, accessInfo.is_full_admin]);

    const applyUserToReferrer = (u, overwriteAll = true) => {
        if (!u) {
            setSelectedUserObj(null);
            setReferrerForm((p) => ({ ...p, user: '' }));
            return;
        }
        setSelectedUserObj(u);
        setShowUserPicker(false);
        setReferrerForm((p) => ({
            ...p,
            user: u.id,
            ref_code: editingReferrerId && !overwriteAll
                ? p.ref_code
                : (u.username || '').toLowerCase().replace(/[^a-z0-9-]/g, '-'),
            display_name: overwriteAll ? (u.name_full || u.username) : (p.display_name || u.name_full || u.username),
            whatsapp_number: overwriteAll ? (u.phone || u.whatsapp_normalized || '') : (p.whatsapp_number || u.phone || ''),
            role_title: overwriteAll && u.role_names?.length
                ? u.role_names[0]
                : (p.role_title || 'Desainer & PIC Undangan'),
        }));
    };

    const handleSaveReferrer = async (e) => {
        e.preventDefault();
        setSavingReferrer(true);
        try {
            const payload = {
                ...referrerForm,
                user: referrerForm.user || null,
            };
            if (editingReferrerId) {
                await updateInvitationReferrer(editingReferrerId, payload);
            } else {
                await createInvitationReferrer(payload);
            }
            setEditingReferrerId(null);
            setSelectedUserObj(null);
            setUserSearchQuery('');
            setReferrerForm({
                user: '',
                ref_code: '',
                display_name: '',
                whatsapp_number: '',
                role_title: 'Desainer & PIC Undangan',
                is_active: true,
            });
            loadAll();
        } catch (err) {
            const errMsg = err?.response?.data?.ref_code?.[0] || 'Gagal menyimpan data PIC / Referral.';
            alert(errMsg);
        } finally {
            setSavingReferrer(false);
        }
    };

    const handleEditReferrer = (refItem) => {
        setEditingReferrerId(refItem.id);
        const matched = eligibleUsers.find((u) => String(u.id) === String(refItem.user));
        setSelectedUserObj(
            matched || (refItem.user ? { id: refItem.user, username: refItem.user_username, email: refItem.user_email, name_full: refItem.display_name, phone: refItem.whatsapp_number } : null)
        );
        setReferrerForm({
            user: refItem.user || '',
            ref_code: refItem.ref_code || '',
            display_name: refItem.display_name || '',
            whatsapp_number: refItem.whatsapp_number || '',
            role_title: refItem.role_title || 'Desainer & PIC Undangan',
            is_active: refItem.is_active !== false,
        });
    };

    const handleDeleteReferrer = async (refItem) => {
        if (!window.confirm(`Hapus PIC / Referral "${refItem.display_name}" (?ref=${refItem.ref_code})?`)) return;
        try {
            await deleteInvitationReferrer(refItem.id);
            loadAll();
        } catch {
            alert('Gagal menghapus PIC / Referral.');
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 pb-24">
            <Helmet>
                <title>Undangan Digital &amp; Template Generator | Admin BAE</title>
            </Helmet>
            <Header />

            {forbidden ? (
                <div className="max-w-lg mx-auto mt-14 px-4">
                    <div className="bg-white rounded-2xl border border-red-200 p-6 text-center shadow-sm space-y-3">
                        <span className="material-icons text-4xl text-red-500">lock</span>
                        <h2 className="text-lg font-bold text-slate-900">Akses Tidak Diizinkan</h2>
                        <p className="text-xs text-slate-600 leading-relaxed">
                            Menu <strong>Undangan Digital &amp; Template Generator</strong> hanya dapat diakses oleh Admin atau User yang diberi izin menu{' '}
                            <code className="bg-slate-100 px-1.5 py-0.5 rounded">digital_invitations</code> melalui <strong>Manajemen Role</strong>.
                        </p>
                        <Link
                            to="/dashboard"
                            className="inline-block px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold"
                        >
                            Kembali ke Dashboard
                        </Link>
                    </div>
                </div>
            ) : (
            <div className="max-w-6xl mx-auto px-4 pt-5 space-y-5">
                {/* Hero Header */}
                <div className="bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-800 rounded-3xl p-6 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-bold uppercase tracking-wider mb-2">
                            <span className="material-icons text-xs">auto_awesome</span>
                            Digital Invitation Suite
                        </div>
                        <h1 className="text-2xl font-extrabold">Manajemen Undangan Digital &amp; Template Generator</h1>
                        <p className="text-xs text-emerald-100 mt-1 max-w-xl">
                            Buat template undangan bebas dengan Drag &amp; Drop Studio, lalu pasang data dan foto klien satu per satu dengan URL unik (<span className="font-mono">/undangan/KODE/slug-klien</span>).
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                        <a
                            href="/undangan"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-4 py-2.5 rounded-xl bg-emerald-950/40 hover:bg-emerald-950/60 border border-white/25 text-white text-xs font-extrabold shadow flex items-center gap-1.5 transition"
                        >
                            <span className="material-icons text-base">public</span>
                            <span>Buka Landing Page</span>
                        </a>
                        <Link
                            to="/dashboard/admin/invitations/template-studio"
                            className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-xs font-extrabold shadow flex items-center gap-1.5 transition"
                        >
                            <span className="material-icons text-base">design_services</span>
                            <span>Buat Template Baru</span>
                        </Link>
                        <Link
                            to="/dashboard/admin/invitations/client/new"
                            className="px-4 py-2.5 rounded-xl bg-white hover:bg-emerald-50 text-emerald-900 text-xs font-extrabold shadow flex items-center gap-1.5 transition"
                        >
                            <span className="material-icons text-base">person_add</span>
                            <span>Buat Undangan Klien</span>
                        </Link>
                    </div>
                </div>

                {/* Access Scope / Referral Info Banner */}
                <div className={`rounded-2xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                    accessInfo.is_full_admin
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                        : 'bg-amber-50 border-amber-200 text-amber-950'
                }`}>
                    <div className="flex items-start gap-2.5">
                        <span className="material-icons text-lg mt-0.5">
                            {accessInfo.is_full_admin ? 'verified_user' : 'badge'}
                        </span>
                        <div>
                            <div className="font-extrabold">
                                {accessInfo.is_full_admin
                                    ? 'Mode Admin Utama — Akses Penuh Semua Pesanan & Pembagian Hak Klaim Referral'
                                    : 'Mode PIC / Referral — Hanya Menampilkan Pesanan & Klien Hak Klaim Anda'}
                            </div>
                            <p className="text-[11px] opacity-80 mt-0.5">
                                {accessInfo.is_full_admin
                                    ? 'Anda dapat melihat seluruh pesanan masuk dari web, mem-follow up pemesan, dan mengirim hak klaim/tugas pengerjaan ke PIC referral.'
                                    : 'Anda dapat mem-follow up & memproses pesanan yang masuk lewat link referral Anda atau pesanan yang hak klaimnya dikirimkan oleh Admin.'}
                            </p>
                        </div>
                    </div>
                    {!accessInfo.is_full_admin && accessInfo.my_referrers?.[0] && (
                        <div className="flex items-center gap-2 shrink-0 bg-white px-3 py-2 rounded-xl border border-amber-200">
                            <span className="font-mono text-[11px] text-amber-900">
                                ?ref={accessInfo.my_referrers[0].ref_code}
                            </span>
                            <button
                                type="button"
                                onClick={() => {
                                    const link = `${window.location.origin}/undangan?ref=${accessInfo.my_referrers[0].ref_code}`;
                                    navigator.clipboard?.writeText(link);
                                    alert(`Link referral Anda disalin:\n${link}`);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[10px]"
                            >
                                Salin Link Referral Saya
                            </button>
                        </div>
                    )}
                </div>

                {/* Stats Summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
                        <p className="text-[11px] font-bold text-slate-500 uppercase">Pesanan Masuk</p>
                        <p className="text-2xl font-extrabold text-emerald-800 mt-1">{orderSummary.total || orders.length}</p>
                        <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">{orderSummary.paid || 0} Lunas • {orderSummary.pending_payment || 0} Pending</p>
                    </div>
                    <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
                        <p className="text-[11px] font-bold text-slate-500 uppercase">
                            {accessInfo.is_full_admin ? 'Belum Diklaim PIC' : 'Perlu Follow Up'}
                        </p>
                        <p className="text-2xl font-extrabold text-amber-700 mt-1">
                            {accessInfo.is_full_admin ? (orderSummary.unclaimed || 0) : (orderSummary.need_followup || 0)}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                            {accessInfo.is_full_admin ? `${orderSummary.need_followup || 0} Perlu Follow Up` : `${orderSummary.completed || 0} Selesai`}
                        </p>
                    </div>
                    <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
                        <p className="text-[11px] font-bold text-slate-500 uppercase">Undangan Klien</p>
                        <p className="text-2xl font-extrabold text-slate-900 mt-1">{invitations.length}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">Tersedia di workspace Anda</p>
                    </div>
                    <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
                        <p className="text-[11px] font-bold text-slate-500 uppercase">Master Template</p>
                        <p className="text-2xl font-extrabold text-indigo-700 mt-1">{templates.length}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">{assets.length} Aset &amp; Audio</p>
                    </div>
                </div>

                {/* Navigation Tabs */}
                <div className="bg-white rounded-2xl border border-slate-200 p-1.5 flex flex-wrap gap-1.5 shadow-sm">
                    {[
                        { key: 'orders', label: `Pesanan Masuk (${orders.length})`, icon: 'receipt_long' },
                        { key: 'clients', label: `Undangan Klien (${invitations.length})`, icon: 'people' },
                        { key: 'templates', label: `Template Generator (${templates.length})`, icon: 'dashboard_customize' },
                        { key: 'assets', label: `Aset & Audio (${assets.length})`, icon: 'perm_media' },
                        { key: 'landing', label: accessInfo.is_full_admin ? `Landing & Referral WA (${referrers.length})` : 'Link Referral Saya', icon: 'hub' },
                    ].map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setActiveTab(tab.key)}
                            className={`flex-1 min-w-[115px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${activeTab === tab.key ? 'bg-emerald-700 text-white shadow' : 'text-slate-600 hover:bg-slate-100'}`}
                        >
                            <span className="material-icons text-base">{tab.icon}</span>
                            <span className="hidden sm:inline">{tab.label}</span>
                            <span className="sm:hidden">{tab.label.split(' ')[0]}</span>
                        </button>
                    ))}
                </div>

                {/* TAB 0: INCOMING ORDERS & REFERRAL CLAIM ASSIGNMENT */}
                {activeTab === 'orders' && (
                    <div className="space-y-4">
                        <div className="bg-white rounded-2xl border border-slate-200 p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 shadow-sm text-xs">
                            <div className="relative lg:col-span-2">
                                <span className="material-icons text-slate-400 text-lg absolute left-3 top-2">search</span>
                                <input
                                    type="text"
                                    value={orderSearchQ}
                                    onChange={(e) => setOrderSearchQ(e.target.value)}
                                    placeholder="Cari no. order, nama pemesan, WA, email..."
                                    className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl"
                                />
                            </div>
                            <select
                                value={orderPaymentFilter}
                                onChange={(e) => setOrderPaymentFilter(e.target.value)}
                                className="px-3 py-2 border border-slate-200 rounded-xl font-semibold bg-white"
                            >
                                <option value="all">Semua Pembayaran</option>
                                <option value="paid">Sudah Dibayar (Lunas)</option>
                                <option value="pending">Menunggu Pembayaran</option>
                                <option value="cancelled">Dibatalkan</option>
                            </select>
                            <select
                                value={orderFulfillmentFilter}
                                onChange={(e) => setOrderFulfillmentFilter(e.target.value)}
                                className="px-3 py-2 border border-slate-200 rounded-xl font-semibold bg-white"
                            >
                                <option value="all">Semua Pengerjaan</option>
                                <option value="new">Baru / Perlu Follow Up</option>
                                <option value="followed_up">Sudah Di-Follow Up</option>
                                <option value="in_progress">Sedang Dikerjakan</option>
                                <option value="completed">Selesai / Terbit</option>
                            </select>
                            {accessInfo.is_full_admin && (
                                <select
                                    value={orderClaimFilter}
                                    onChange={(e) => setOrderClaimFilter(e.target.value)}
                                    className="px-3 py-2 border border-slate-200 rounded-xl font-semibold bg-white"
                                >
                                    <option value="all">Semua Hak Klaim</option>
                                    <option value="unclaimed">Belum Diklaim (Umum Web)</option>
                                    <option value="referral">Konsumen Referral (?ref)</option>
                                    <option value="admin_assigned">Tugas Dikirim Admin</option>
                                </select>
                            )}
                        </div>

                        {loading ? (
                            <div className="py-12 text-center text-sm text-slate-500">Memuat daftar pesanan...</div>
                        ) : orders.length === 0 ? (
                            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-2">
                                <span className="material-icons text-4xl text-slate-400">receipt_long</span>
                                <h3 className="font-bold text-slate-800">Belum Ada Pesanan Masuk</h3>
                                <p className="text-xs text-slate-500 max-w-md mx-auto">
                                    {accessInfo.is_full_admin
                                        ? 'Pesanan dari halaman /undangan (baik QRIS DynaQRIS maupun manual) akan otomatis muncul di sini untuk di-follow up dan dibagikan hak klaimnya.'
                                        : 'Pesanan dari link referral Anda (?ref=kode) atau pesanan yang hak klaimnya dikirimkan Admin akan tampil di sini.'}
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {orders.map((ord) => {
                                    const fulfillMeta = FULFILLMENT_LABELS[ord.fulfillment_status] || FULFILLMENT_LABELS.new;
                                    const waFollowUpMsg = `Assalamu'alaikum Kak ${ord.customer_name}, kami dari tim Barakah Undangan menindaklanjuti pesanan Undangan Digital #${ord.order_number} (${ord.package_name}). Mohon dibantu data & foto mempelai agar undangan segera kami proses ya.`;
                                    return (
                                        <div key={ord.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
                                            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                                                <div className="space-y-1.5 min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg bg-slate-900 text-white">
                                                            {ord.order_number}
                                                        </span>
                                                        <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full ${
                                                            ord.payment_status === 'paid'
                                                                ? 'bg-emerald-100 text-emerald-800'
                                                                : ord.payment_status === 'cancelled'
                                                                ? 'bg-red-100 text-red-700'
                                                                : 'bg-amber-100 text-amber-900'
                                                        }`}>
                                                            {ord.payment_status === 'paid' ? 'LUNAS' : ord.payment_status === 'cancelled' ? 'BATAL' : 'MENUNGGU BAYAR'} ({ord.payment_method === 'dynaqris' ? 'DynaQRIS' : 'Manual'})
                                                        </span>
                                                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${fulfillMeta.cls}`}>
                                                            {fulfillMeta.text}
                                                        </span>
                                                        {/* Tanda Konsumen Siapanya / Hak Klaim */}
                                                        <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full inline-flex items-center gap-1 ${
                                                            ord.assigned_pic
                                                                ? (ord.claim_source === 'admin_assigned' ? 'bg-purple-100 text-purple-900' : 'bg-teal-100 text-teal-900')
                                                                : 'bg-rose-100 text-rose-800'
                                                        }`}>
                                                            <span className="material-icons text-[12px]">
                                                                {ord.assigned_pic ? 'assignment_ind' : 'help_outline'}
                                                            </span>
                                                            {ord.claim_label}
                                                        </span>
                                                    </div>

                                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                                                        <span className="font-extrabold text-slate-900">{ord.customer_name}</span>
                                                        <span className="font-mono text-xs text-emerald-700 font-bold">+{ord.customer_phone}</span>
                                                        <span className="text-xs text-slate-500">{ord.customer_email}</span>
                                                    </div>

                                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                                                        <span className="font-bold text-slate-800">{ord.package_name}</span>
                                                        <span>•</span>
                                                        <span className="font-extrabold text-emerald-700">
                                                            Rp {Number(ord.final_amount || 0).toLocaleString('id-ID')}
                                                        </span>
                                                        {ord.design_label && (
                                                            <>
                                                                <span>•</span>
                                                                <span>{ord.design_label}</span>
                                                            </>
                                                        )}
                                                        {ord.referrer_ref_code && (
                                                            <>
                                                                <span>•</span>
                                                                <span className="font-mono text-[11px] text-amber-800">
                                                                    Asal ?ref={ord.referrer_ref_code}
                                                                </span>
                                                            </>
                                                        )}
                                                    </div>

                                                    {ord.customer_notes && (
                                                        <p className="text-[11px] text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                                                            <strong>Catatan Pemesan:</strong> {ord.customer_notes}
                                                        </p>
                                                    )}
                                                    {ord.claim_note && (
                                                        <p className="text-[11px] text-purple-900 bg-purple-50 px-3 py-1.5 rounded-lg border border-purple-100">
                                                            <strong>Catatan Tugas / Klaim:</strong> {ord.claim_note}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs font-bold">
                                                    <a
                                                        href={`https://wa.me/${ord.customer_phone}?text=${encodeURIComponent(waFollowUpMsg)}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="px-3 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white inline-flex items-center gap-1 no-underline"
                                                    >
                                                        <span className="material-icons text-sm">chat</span>
                                                        <span>Follow Up WA</span>
                                                    </a>

                                                    {ord.payment_proof_url && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setProofPreviewUrl(getMediaUrl(ord.payment_proof_url))}
                                                            className="px-3 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
                                                        >
                                                            Bukti Bayar
                                                        </button>
                                                    )}

                                                    {accessInfo.is_full_admin && ord.payment_status !== 'paid' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleOrderStatusChange(ord, { payment_status: 'paid' })}
                                                            className="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
                                                        >
                                                            Tandai Lunas
                                                        </button>
                                                    )}

                                                    {accessInfo.is_full_admin && (
                                                        <button
                                                            type="button"
                                                            onClick={() => openAssignModal(ord)}
                                                            className="px-3 py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white inline-flex items-center gap-1"
                                                        >
                                                            <span className="material-icons text-sm">send</span>
                                                            <span>{ord.assigned_pic ? 'Ubah / Kirim Hak Klaim' : 'Kirim Hak Klaim ke PIC'}</span>
                                                        </button>
                                                    )}

                                                    {ord.invitation ? (
                                                        <>
                                                            <Link
                                                                to={`/dashboard/admin/invitations/client/${ord.invitation}`}
                                                                className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white no-underline"
                                                            >
                                                                Edit Undangan Klien
                                                            </Link>
                                                            {ord.invitation_public_path && (
                                                                <a
                                                                    href={ord.invitation_public_path}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="px-3 py-2 rounded-xl bg-emerald-700 text-white no-underline"
                                                                >
                                                                    Buka
                                                                </a>
                                                            )}
                                                        </>
                                                    ) : (
                                                        <Link
                                                            to={`/dashboard/admin/invitations/client/new?order_id=${ord.id}`}
                                                            className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 no-underline inline-flex items-center gap-1"
                                                        >
                                                            <span className="material-icons text-sm">auto_fix_high</span>
                                                            <span>Proses Jadi Undangan Klien</span>
                                                        </Link>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-slate-500 font-semibold">Status Pengerjaan:</span>
                                                    <select
                                                        value={ord.fulfillment_status}
                                                        onChange={(e) => handleOrderStatusChange(ord, { fulfillment_status: e.target.value })}
                                                        className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 font-bold text-slate-800"
                                                    >
                                                        <option value="new">Baru / Perlu Follow Up</option>
                                                        <option value="followed_up">Sudah Di-Follow Up</option>
                                                        <option value="in_progress">Sedang Dikerjakan</option>
                                                        <option value="completed">Selesai / Terbit</option>
                                                        <option value="cancelled">Dibatalkan</option>
                                                    </select>
                                                </div>
                                                <div className="flex items-center gap-3 text-slate-400">
                                                    <span>Masuk: {new Date(ord.created_at).toLocaleString('id-ID')}</span>
                                                    {accessInfo.is_full_admin && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteOrder(ord)}
                                                            className="text-red-500 hover:text-red-700 font-bold"
                                                        >
                                                            Hapus
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}

                {/* TAB 1: CLIENT INVITATIONS */}
                {activeTab === 'clients' && (
                    <div className="space-y-4">
                        <div className="bg-white rounded-2xl border border-slate-200 p-3 flex flex-col sm:flex-row gap-2.5 shadow-sm">
                            <div className="relative flex-1">
                                <span className="material-icons text-slate-400 text-lg absolute left-3 top-2">search</span>
                                <input
                                    type="text"
                                    value={searchQ}
                                    onChange={(e) => setSearchQ(e.target.value)}
                                    placeholder="Cari nama klien, judul, kode unik, atau slug..."
                                    className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs"
                                />
                            </div>
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold"
                            >
                                <option value="all">Semua Status</option>
                                <option value="published">Aktif / Terbit</option>
                                <option value="draft">Draft</option>
                                <option value="archived">Arsip</option>
                            </select>
                        </div>

                        {loading ? (
                            <div className="py-12 text-center text-sm text-slate-500">Memuat undangan klien...</div>
                        ) : invitations.length === 0 ? (
                            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-3">
                                <span className="material-icons text-4xl text-slate-400">mark_email_unread</span>
                                <h3 className="font-bold text-slate-800">Belum Ada Undangan Klien</h3>
                                <p className="text-xs text-slate-500 max-w-md mx-auto">
                                    Pilih salah satu template dari Template Generator, lalu pasang data dan foto klien pertama Anda.
                                </p>
                                <Link
                                    to="/dashboard/admin/invitations/client/new"
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold"
                                >
                                    <span className="material-icons text-sm">add</span> Buat Undangan Pertama
                                </Link>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {invitations.map((inv) => {
                                    const cd = inv.client_data || {};
                                    const thumb = cd.cover_photo || cd.hero_photo;
                                    return (
                                        <div key={inv.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between gap-3">
                                            <div className="flex gap-3">
                                                <div className="w-20 h-24 rounded-xl bg-slate-100 border overflow-hidden shrink-0 flex items-center justify-center">
                                                    {thumb ? (
                                                        <img src={getMediaUrl(thumb)} alt={inv.title} className="w-full h-full object-cover" />
                                                    ) : (
                                                        <span className="material-icons text-slate-400 text-2xl">favorite</span>
                                                    )}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="font-mono text-[11px] font-extrabold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                                                            {inv.unique_code}
                                                        </span>
                                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${inv.status === 'published' ? 'bg-green-100 text-green-800' : inv.status === 'draft' ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-700'}`}>
                                                            {inv.status === 'published' ? 'AKTIF' : inv.status.toUpperCase()}
                                                        </span>
                                                    </div>
                                                    <h3 className="font-bold text-sm text-slate-900 mt-1.5 truncate">{inv.title}</h3>
                                                    <p className="text-[11px] text-slate-500 truncate">
                                                        Klien: {inv.client_name || '-'} • Template: {inv.template_name}
                                                        {inv.assigned_pic_name ? ` • PIC: ${inv.assigned_pic_name}` : ''}
                                                    </p>
                                                    <p className="text-[11px] font-mono text-emerald-700 truncate mt-1">
                                                        /undangan/{inv.unique_code}/{inv.slug}
                                                    </p>
                                                    <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-1.5">
                                                        <span className="flex items-center gap-0.5">
                                                            <span className="material-icons text-xs">visibility</span> {inv.views_count}
                                                        </span>
                                                        <span className="flex items-center gap-0.5">
                                                            <span className="material-icons text-xs">forum</span> {inv.rsvp_count} RSVP ({inv.rsvp_hadir_count} Hadir)
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap gap-1.5 pt-3 border-t border-slate-100 text-[11px] font-bold">
                                                <Link
                                                    to={`/dashboard/admin/invitations/client/${inv.id}`}
                                                    className="px-2.5 py-1.5 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 flex items-center gap-1"
                                                >
                                                    <span className="material-icons text-xs">edit</span> Edit Data
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setShareModalInv(inv);
                                                        setCopiedLink(false);
                                                    }}
                                                    className="px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 flex items-center gap-1"
                                                >
                                                    <span className="material-icons text-xs">share</span> Link Tamu
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => openRsvpModal(inv)}
                                                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 flex items-center gap-1"
                                                >
                                                    <span className="material-icons text-xs">fact_check</span> RSVP
                                                </button>
                                                <a
                                                    href={`/undangan/${inv.unique_code}/${inv.slug}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-800 hover:bg-blue-100 flex items-center gap-1"
                                                >
                                                    <span className="material-icons text-xs">open_in_new</span> Buka
                                                </a>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDuplicateInvitation(inv)}
                                                    className="px-2 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                                                    title="Duplikat"
                                                >
                                                    <span className="material-icons text-xs">content_copy</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteInvitation(inv)}
                                                    className="px-2 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 ml-auto"
                                                    title="Hapus"
                                                >
                                                    <span className="material-icons text-xs">delete</span>
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}

                {/* TAB 2: TEMPLATES */}
                {activeTab === 'templates' && (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                            <div>
                                <h2 className="font-bold text-sm text-slate-900">Koleksi Master Template Undangan</h2>
                                <p className="text-xs text-slate-500">
                                    Desain template bebas dengan Drag &amp; Drop, upload ornamen &amp; background, lalu gunakan berulang kali untuk banyak klien.
                                </p>
                            </div>
                            <Link
                                to="/dashboard/admin/invitations/template-studio"
                                className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold shadow hover:bg-emerald-800 shrink-0"
                            >
                                + Buka Template Generator
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {templates.map((tpl) => {
                                const th = tpl.design_config?.theme || {};
                                return (
                                    <div key={tpl.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col">
                                        <div
                                            className="h-32 p-4 flex flex-col justify-between relative"
                                            style={{ backgroundColor: th.bgColor || '#FAF6EE', color: th.textColor || '#2E251D' }}
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-white/80 text-slate-800">
                                                    {tpl.category}
                                                </span>
                                                <span className="text-[10px] font-bold bg-black/60 text-white px-2 py-0.5 rounded-full">
                                                    {tpl.usage_count || 0} Klien
                                                </span>
                                            </div>
                                            <div className="text-center">
                                                <div className="text-2xl font-bold leading-none" style={{ color: th.primaryColor || '#9E7B46' }}>
                                                    Andi &amp; Sari
                                                </div>
                                                <div className="text-[10px] opacity-75 mt-1">
                                                    {th.headingFont} • {th.scriptFont}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                                            <div>
                                                <h3 className="font-bold text-sm text-slate-900">{tpl.name}</h3>
                                                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{tpl.description || 'Template kustom studio.'}</p>
                                            </div>

                                            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 text-[11px] font-bold">
                                                <Link
                                                    to={`/dashboard/admin/invitations/client/new?template=${tpl.id}`}
                                                    className="flex-1 py-1.5 px-2.5 rounded-lg bg-emerald-700 text-white text-center hover:bg-emerald-800"
                                                >
                                                    Pakai untuk Klien
                                                </Link>
                                                <Link
                                                    to={`/dashboard/admin/invitations/template-studio/${tpl.id}`}
                                                    className="py-1.5 px-2.5 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100"
                                                >
                                                    Edit Desain
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDuplicateTemplate(tpl)}
                                                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                                                    title="Duplikat Template"
                                                >
                                                    <span className="material-icons text-sm">content_copy</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteTemplate(tpl)}
                                                    className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                                                    title="Hapus Template"
                                                >
                                                    <span className="material-icons text-sm">delete</span>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* TAB 3: ASSETS */}
                {activeTab === 'assets' && (
                    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <h2 className="font-bold text-sm text-slate-900">Pustaka Aset Ornamen, Background &amp; Musik</h2>
                                <p className="text-xs text-slate-500">Unggah aset sekali dan gunakan di dalam Template Generator.</p>
                            </div>
                            <div className="flex flex-wrap gap-2 text-xs font-bold">
                                <label className="px-3 py-2 rounded-xl bg-emerald-700 text-white cursor-pointer hover:bg-emerald-800">
                                    + Upload Ornamen (Banyak)
                                    <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleUploadGlobalAsset(e, 'ornament')} />
                                </label>
                                <label className="px-3 py-2 rounded-xl bg-indigo-700 text-white cursor-pointer hover:bg-indigo-800">
                                    + Upload Bingkai / Frame
                                    <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleUploadGlobalAsset(e, 'frame')} />
                                </label>
                                <label className="px-3 py-2 rounded-xl bg-slate-800 text-white cursor-pointer hover:bg-slate-900">
                                    + Upload Background
                                    <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleUploadGlobalAsset(e, 'background')} />
                                </label>
                                <label className="px-3 py-2 rounded-xl bg-amber-600 text-white cursor-pointer hover:bg-amber-700">
                                    + Upload Audio MP3
                                    <input type="file" multiple accept="audio/*" className="hidden" onChange={(e) => handleUploadGlobalAsset(e, 'music')} />
                                </label>
                            </div>
                        </div>

                        {uploadingAsset && <p className="text-xs font-bold text-emerald-700">Sedang mengunggah aset...</p>}

                        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                            {assets.map((ast) => (
                                <div key={ast.id} className="rounded-xl border border-slate-200 p-2 bg-slate-50 flex flex-col justify-between gap-2">
                                    {ast.category === 'music' ? (
                                        <div className="h-24 flex flex-col items-center justify-center text-amber-700">
                                            <span className="material-icons text-3xl">music_note</span>
                                            <span className="text-[10px] font-bold mt-1">Audio MP3</span>
                                        </div>
                                    ) : (
                                        <img src={getMediaUrl(ast.file_url)} alt={ast.name} className="h-24 w-full object-contain rounded-lg bg-white" />
                                    )}
                                    <div className="flex items-center justify-between gap-1 text-[11px]">
                                        <span className="font-semibold truncate">{ast.name}</span>
                                        <button
                                            type="button"
                                            onClick={async () => {
                                                await deleteInvitationAsset(ast.id);
                                                loadAll();
                                            }}
                                            className="text-red-500 hover:text-red-700 shrink-0"
                                        >
                                            <span className="material-icons text-sm">delete</span>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* TAB 4: LANDING PAGE & REFERRAL WA */}
                {activeTab === 'landing' && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                        {/* Left 5 cols: Default Landing Settings (Full Admin Only) */}
                        {accessInfo.is_full_admin && (
                        <form
                            onSubmit={handleSaveLandingSetting}
                            className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3.5 text-xs"
                        >
                            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                                <div>
                                    <h2 className="font-bold text-sm text-slate-900">Pengaturan Landing Page &amp; WA Default</h2>
                                    <p className="text-[11px] text-slate-500">
                                        Dipakai ketika pengunjung membuka <span className="font-mono">/undangan</span> tanpa <span className="font-mono">?ref=</span>.
                                    </p>
                                </div>
                                <a
                                    href="/undangan"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-emerald-700 font-bold hover:underline shrink-0"
                                >
                                    Preview →
                                </a>
                            </div>

                            <div>
                                <label className="block font-bold text-slate-700 mb-1">Nomor WhatsApp Default (Tanpa Referral)</label>
                                <input
                                    type="text"
                                    required
                                    value={landingSetting.default_whatsapp || ''}
                                    onChange={(e) => setLandingSetting((p) => ({ ...p, default_whatsapp: e.target.value }))}
                                    placeholder="0856... atau 62856..."
                                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
                                />
                                <p className="text-[10px] text-slate-400 mt-0.5">Otomatis diformat ke kode negara 62 untuk tautan wa.me.</p>
                            </div>

                            <div>
                                <label className="block font-bold text-slate-700 mb-1">Nama PIC / Admin Default</label>
                                <input
                                    type="text"
                                    value={landingSetting.default_pic_name || ''}
                                    onChange={(e) => setLandingSetting((p) => ({ ...p, default_pic_name: e.target.value }))}
                                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                                />
                            </div>

                            <div>
                                <label className="block font-bold text-slate-700 mb-1">Badge Hero</label>
                                <input
                                    type="text"
                                    value={landingSetting.hero_badge || ''}
                                    onChange={(e) => setLandingSetting((p) => ({ ...p, hero_badge: e.target.value }))}
                                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                                />
                            </div>

                            <div>
                                <label className="block font-bold text-slate-700 mb-1">Judul Utama Hero</label>
                                <input
                                    type="text"
                                    value={landingSetting.hero_title || ''}
                                    onChange={(e) => setLandingSetting((p) => ({ ...p, hero_title: e.target.value }))}
                                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                                />
                            </div>

                            <div>
                                <label className="block font-bold text-slate-700 mb-1">Subjudul Hero</label>
                                <textarea
                                    rows={3}
                                    value={landingSetting.hero_subtitle || ''}
                                    onChange={(e) => setLandingSetting((p) => ({ ...p, hero_subtitle: e.target.value }))}
                                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                                />
                            </div>

                            <div>
                                <label className="block font-bold text-slate-700 mb-1">Template Pesan WhatsApp</label>
                                <textarea
                                    rows={3}
                                    value={landingSetting.wa_message_template || ''}
                                    onChange={(e) => setLandingSetting((p) => ({ ...p, wa_message_template: e.target.value }))}
                                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                                />
                                <p className="text-[10px] text-slate-400 mt-0.5">
                                    Variabel tersedia: <code className="bg-slate-100 px-1 rounded">{'{pic_name}'}</code>,{' '}
                                    <code className="bg-slate-100 px-1 rounded">{'{template_part}'}</code>,{' '}
                                    <code className="bg-slate-100 px-1 rounded">{'{ref_code}'}</code>
                                </p>
                            </div>

                            {/* Musik Latar Landing Page */}
                            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2.5">
                                <div className="flex items-center justify-between">
                                    <span className="font-bold text-amber-950 flex items-center gap-1">
                                        <span className="material-icons text-sm">music_note</span> Musik Latar Landing Page
                                    </span>
                                    <label className="flex items-center gap-1.5 font-semibold text-amber-900">
                                        <input
                                            type="checkbox"
                                            checked={landingSetting.music_enabled !== false}
                                            onChange={(e) => setLandingSetting((p) => ({ ...p, music_enabled: e.target.checked }))}
                                        />
                                        <span>Aktif</span>
                                    </label>
                                </div>
                                <label className="flex items-center gap-2 font-semibold text-slate-700">
                                    <input
                                        type="checkbox"
                                        checked={landingSetting.music_autoplay !== false}
                                        onChange={(e) => setLandingSetting((p) => ({ ...p, music_autoplay: e.target.checked }))}
                                    />
                                    <span>Auto-Play saat landing page dibuka (dengan tombol Mute/Unmute)</span>
                                </label>
                                <input
                                    type="text"
                                    placeholder="Judul Lagu"
                                    value={landingSetting.music_title || ''}
                                    onChange={(e) => setLandingSetting((p) => ({ ...p, music_title: e.target.value }))}
                                    className="w-full px-3 py-1.5 bg-white border border-amber-200 rounded-lg"
                                />
                                <input
                                    type="text"
                                    placeholder="URL Audio MP3/OGG (atau upload di bawah)"
                                    value={landingSetting.music_url || ''}
                                    onChange={(e) => setLandingSetting((p) => ({ ...p, music_url: e.target.value }))}
                                    className="w-full px-3 py-1.5 bg-white border border-amber-200 rounded-lg font-mono"
                                />
                                <div className="flex flex-wrap gap-2 items-center">
                                    <label className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer">
                                        {uploadingLandingMusic ? 'Mengunggah...' : '+ Upload MP3 Custom'}
                                        <input
                                            type="file"
                                            accept="audio/*"
                                            className="hidden"
                                            onChange={async (e) => {
                                                const f = e.target.files?.[0];
                                                if (!f) return;
                                                setUploadingLandingMusic(true);
                                                try {
                                                    const res = await uploadInvitationMedia(f, 'music');
                                                    if (res.data?.url) {
                                                        setLandingSetting((p) => ({
                                                            ...p,
                                                            music_url: res.data.url,
                                                            music_title: f.name.replace(/\.[^.]+$/, ''),
                                                            music_enabled: true,
                                                        }));
                                                    }
                                                } catch {
                                                    alert('Gagal mengunggah audio.');
                                                } finally {
                                                    setUploadingLandingMusic(false);
                                                    e.target.value = '';
                                                }
                                            }}
                                        />
                                    </label>
                                    {assets.some((a) => a.category === 'music') && (
                                        <select
                                            value=""
                                            onChange={(e) => {
                                                const ast = assets.find((a) => String(a.id) === e.target.value);
                                                if (ast) {
                                                    setLandingSetting((p) => ({
                                                        ...p,
                                                        music_url: ast.file_url,
                                                        music_title: ast.name,
                                                        music_enabled: true,
                                                    }));
                                                }
                                            }}
                                            className="flex-1 px-2.5 py-1.5 bg-white border border-amber-200 rounded-lg"
                                        >
                                            <option value="">-- Pilih dari Galeri Audio --</option>
                                            {assets
                                                .filter((a) => a.category === 'music')
                                                .map((a) => (
                                                    <option key={a.id} value={a.id}>{a.name}</option>
                                                ))}
                                        </select>
                                    )}
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={savingLanding}
                                className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold shadow disabled:opacity-60"
                            >
                                {savingLanding ? 'Menyimpan...' : 'Simpan Pengaturan Landing & WA Default'}
                            </button>
                        </form>
                        )}

                        {/* Right cols: PIC / Referrer Management */}
                        <div className={`${accessInfo.is_full_admin ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-4`}>
                            {accessInfo.is_full_admin && (
                            <form
                                onSubmit={handleSaveReferrer}
                                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3 text-xs"
                            >
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h3 className="font-bold text-sm text-slate-900">
                                            {editingReferrerId ? 'Edit PIC / Kode Referral' : 'Tautkan User sebagai PIC / Referral'}
                                        </h3>
                                        <p className="text-[11px] text-slate-500">
                                            Setiap PIC memiliki link referral unik (<span className="font-mono">/undangan?ref=kode</span>) yang mengarahkan tombol pesan ke WhatsApp PIC tersebut, dan user PIC aktif otomatis mendapat akses menu <span className="font-semibold text-slate-700">Undangan Digital &amp; Template</span> di Dashboard-nya.
                                        </p>
                                    </div>
                                    {editingReferrerId && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setEditingReferrerId(null);
                                                setReferrerForm({
                                                    user: '',
                                                    ref_code: '',
                                                    display_name: '',
                                                    whatsapp_number: '',
                                                    role_title: 'Desainer & PIC Undangan',
                                                    is_active: true,
                                                });
                                            }}
                                            className="text-slate-500 hover:text-slate-800 font-bold"
                                        >
                                            Batal Edit
                                        </button>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="sm:col-span-2 space-y-2">
                                        <label className="block font-bold text-slate-700">Cari &amp; Pilih Akun User sebagai PIC (Otomatis Ambil Data User)</label>

                                        {selectedUserObj && (
                                            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
                                                <div className="min-w-0">
                                                    <div className="font-bold text-emerald-950 truncate">
                                                        {selectedUserObj.name_full || selectedUserObj.username}{' '}
                                                        <span className="font-mono text-[11px] text-emerald-700">@{selectedUserObj.username}</span>
                                                    </div>
                                                    <div className="text-[11px] text-emerald-800 truncate">
                                                        {selectedUserObj.phone || 'No. HP belum diisi'} {selectedUserObj.email ? `• ${selectedUserObj.email}` : ''}
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() => applyUserToReferrer(selectedUserObj, true)}
                                                        className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white text-[10px] font-bold hover:bg-emerald-800"
                                                    >
                                                        Tarik Ulang Data
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => applyUserToReferrer(null)}
                                                        className="px-2 py-1 rounded-lg border border-red-200 bg-white text-red-600 text-[10px] font-bold"
                                                    >
                                                        Lepas
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        <div className="relative">
                                            <span className="material-icons text-slate-400 text-base absolute left-3 top-2">search</span>
                                            <input
                                                type="text"
                                                value={userSearchQuery}
                                                onFocus={() => setShowUserPicker(true)}
                                                onChange={(e) => {
                                                    setUserSearchQuery(e.target.value);
                                                    setShowUserPicker(true);
                                                }}
                                                placeholder="Ketik nama, @username, email, atau no. HP user..."
                                                className="w-full pl-9 pr-16 py-2 border border-slate-300 rounded-xl"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowUserPicker((v) => !v)}
                                                className="absolute right-2 top-1.5 px-2 py-0.5 rounded-lg bg-slate-100 text-[10px] font-bold text-slate-600 hover:bg-slate-200"
                                            >
                                                {showUserPicker ? 'Tutup' : 'Pilih'}
                                            </button>

                                            {showUserPicker && (
                                                <div className="mt-1.5 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg divide-y divide-slate-100 z-20">
                                                    {searchingUsers ? (
                                                        <div className="p-3 text-center text-slate-400">Mencari user...</div>
                                                    ) : eligibleUsers.length === 0 ? (
                                                        <div className="p-3 text-center text-slate-400">User tidak ditemukan. Anda tetap bisa isi manual di bawah.</div>
                                                    ) : (
                                                        eligibleUsers.map((u) => (
                                                            <button
                                                                key={u.id}
                                                                type="button"
                                                                onClick={() => applyUserToReferrer(u, true)}
                                                                className="w-full p-2.5 text-left hover:bg-emerald-50 flex items-center justify-between gap-2 transition"
                                                            >
                                                                <div className="min-w-0">
                                                                    <div className="font-bold text-slate-900 truncate flex items-center gap-1.5 flex-wrap">
                                                                        <span>{u.name_full}</span>
                                                                        <span className="font-mono text-[11px] text-slate-500">@{u.username}</span>
                                                                        {u.has_invitation_access && (
                                                                            <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9px] font-extrabold">
                                                                                Akses Undangan
                                                                            </span>
                                                                        )}
                                                                        {u.role_names?.map((rn) => (
                                                                            <span key={rn} className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[9px] font-bold">
                                                                                {rn}
                                                                            </span>
                                                                        ))}
                                                                    </div>
                                                                    <div className="text-[11px] text-slate-500 truncate">
                                                                        {u.phone || 'Belum ada No. HP'} {u.email ? `• ${u.email}` : ''}
                                                                    </div>
                                                                </div>
                                                                <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[10px] font-bold shrink-0">
                                                                    Pilih &amp; Ambil Data
                                                                </span>
                                                            </button>
                                                        ))
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block font-bold text-slate-700 mb-1">Kode Referral (?ref=)</label>
                                        <input
                                            type="text"
                                            required
                                            value={referrerForm.ref_code}
                                            onChange={(e) => setReferrerForm((p) => ({ ...p, ref_code: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') }))}
                                            placeholder="misal: tim-galang"
                                            className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
                                        />
                                    </div>
                                    <div>
                                        <label className="block font-bold text-slate-700 mb-1">Nomor WhatsApp PIC (wa.me)</label>
                                        <input
                                            type="text"
                                            required
                                            value={referrerForm.whatsapp_number}
                                            onChange={(e) => setReferrerForm((p) => ({ ...p, whatsapp_number: e.target.value }))}
                                            placeholder="0812... atau 62812..."
                                            className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
                                        />
                                    </div>
                                    <div>
                                        <label className="block font-bold text-slate-700 mb-1">Nama Tampilan PIC</label>
                                        <input
                                            type="text"
                                            required
                                            value={referrerForm.display_name}
                                            onChange={(e) => setReferrerForm((p) => ({ ...p, display_name: e.target.value }))}
                                            placeholder="Nama Desainer / PIC"
                                            className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                                        />
                                    </div>
                                    <div>
                                        <label className="block font-bold text-slate-700 mb-1">Jabatan / Peran</label>
                                        <input
                                            type="text"
                                            value={referrerForm.role_title}
                                            onChange={(e) => setReferrerForm((p) => ({ ...p, role_title: e.target.value }))}
                                            className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                                        />
                                    </div>
                                </div>

                                <div className="flex items-center justify-between pt-1">
                                    <label className="flex items-center gap-2 font-semibold text-slate-700">
                                        <input
                                            type="checkbox"
                                            checked={referrerForm.is_active}
                                            onChange={(e) => setReferrerForm((p) => ({ ...p, is_active: e.target.checked }))}
                                        />
                                        <span>Aktifkan Referral Ini</span>
                                    </label>
                                    <button
                                        type="submit"
                                        disabled={savingReferrer}
                                        className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold disabled:opacity-60"
                                    >
                                        {savingReferrer ? 'Menyimpan...' : editingReferrerId ? 'Update PIC' : '+ Tambah PIC / Referral'}
                                    </button>
                                </div>
                            </form>
                            )}

                            {/* List of Referrers */}
                            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3 text-xs">
                                <h3 className="font-bold text-sm text-slate-900">Daftar PIC Pembuat &amp; Link Referral</h3>
                                {referrers.length === 0 ? (
                                    <p className="text-slate-500 py-4 text-center">
                                        Belum ada PIC / Referral terdaftar. Pengunjung landing page sementara akan memakai Nomor WA Default.
                                    </p>
                                ) : (
                                    <div className="space-y-2.5">
                                        {referrers.map((r) => {
                                            const refUrl = `${window.location.origin}/undangan?ref=${r.ref_code}`;
                                            return (
                                                <div key={r.id} className="p-3.5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <span className="font-bold text-sm text-slate-900">{r.display_name}</span>
                                                            <span className="px-2 py-0.5 rounded-full font-mono text-[10px] font-bold bg-amber-100 text-amber-900">
                                                                ?ref={r.ref_code}
                                                            </span>
                                                            {!r.is_active && (
                                                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-600">Nonaktif</span>
                                                            )}
                                                        </div>
                                                        <p className="text-[11px] text-slate-500 mt-0.5">
                                                            {r.role_title} • WA: <span className="font-mono font-semibold text-emerald-700">{r.whatsapp_number}</span>
                                                            {r.user_username ? ` • User: @${r.user_username}` : ''}
                                                            {` • ${r.handled_count || 0} Klien`}
                                                        </p>
                                                        <p className="text-[10px] font-mono text-slate-400 truncate mt-0.5">{refUrl}</p>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 shrink-0 font-bold">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                navigator.clipboard?.writeText(refUrl);
                                                                alert(`Link referral disalin:\n${refUrl}`);
                                                            }}
                                                            className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
                                                        >
                                                            Salin Link
                                                        </button>
                                                        {accessInfo.is_full_admin && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleEditReferrer(r)}
                                                                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200"
                                                                >
                                                                    Edit
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleDeleteReferrer(r)}
                                                                    className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                                                                >
                                                                    <span className="material-icons text-sm">delete</span>
                                                                </button>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
            )}

            {/* SHARE / GUEST LINK GENERATOR MODAL */}
            {shareModalInv && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl text-xs">
                        <div className="flex items-center justify-between">
                            <h3 className="font-bold text-base">Generator Link Tamu Undangan</h3>
                            <button type="button" onClick={() => setShareModalInv(null)} className="text-slate-400">
                                <span className="material-icons">close</span>
                            </button>
                        </div>
                        <div>
                            <p className="text-slate-500 mb-1">Undangan: <strong className="text-slate-800">{shareModalInv.title}</strong></p>

                            <label className="block font-bold mb-1 mt-3">Pilih Format Link Tamu</label>
                            <div className="grid grid-cols-3 gap-1.5 mb-3">
                                {[
                                    { key: 'query', label: 'Format ?to=' },
                                    { key: 'amp', label: 'Format & (Slug)' },
                                    { key: 'path', label: 'Format / (Path)' },
                                ].map((fmt) => (
                                    <button
                                        key={fmt.key}
                                        type="button"
                                        onClick={() => {
                                            setGuestLinkFormat(fmt.key);
                                            setCopiedLink(false);
                                        }}
                                        className={`py-1.5 px-2 rounded-lg border font-bold text-[11px] ${guestLinkFormat === fmt.key ? 'bg-emerald-50 border-emerald-600 text-emerald-800' : 'border-slate-200 text-slate-600'}`}
                                    >
                                        {fmt.label}
                                    </button>
                                ))}
                            </div>

                            <label className="block font-bold mb-1">Nama Tamu Undangan</label>
                            <input
                                type="text"
                                value={guestInput}
                                onChange={(e) => {
                                    setGuestInput(e.target.value);
                                    setCopiedLink(false);
                                }}
                                placeholder="Misal: Bapak H. Ahmad & Keluarga"
                                className="w-full px-3 py-2 border rounded-xl"
                            />
                        </div>
                        <div className="p-3 rounded-xl bg-slate-100 font-mono text-[11px] break-all text-slate-800">
                            {buildGuestLink(shareModalInv, guestInput)}
                        </div>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    navigator.clipboard?.writeText(buildGuestLink(shareModalInv, guestInput));
                                    setCopiedLink(true);
                                }}
                                className="flex-1 py-2.5 rounded-xl bg-emerald-700 text-white font-bold"
                            >
                                {copiedLink ? 'Link Tersalin!' : 'Salin Link Tamu'}
                            </button>
                            <a
                                href={`https://wa.me/?text=${encodeURIComponent(
                                    `Assalamu'alaikum ${guestInput},\n\nTanpa mengurangi rasa hormat, kami mengundang Anda untuk menghadiri acara *${shareModalInv.title}*.\n\nBuka undangan digital:\n${buildGuestLink(shareModalInv, guestInput)}`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-4 py-2.5 rounded-xl bg-green-600 text-white font-bold flex items-center gap-1"
                            >
                                <span className="material-icons text-sm">chat</span> Kirim WA
                            </a>
                        </div>

                        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                            <div className="font-bold text-amber-950">Portal Kirim Tamu Mandiri (untuk Klien)</div>
                            <p className="text-[11px] text-amber-900">
                                Bagikan link ini ke klien agar klien bisa mengetik/menempel banyak nama tamu sendiri sekaligus:
                            </p>
                            <div className="font-mono text-[10px] bg-white p-2 rounded-lg border border-amber-200 break-all">
                                {`${window.location.origin}/kirim-undangan/${shareModalInv.unique_code}/${shareModalInv.slug}`}
                            </div>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        const portalUrl = `${window.location.origin}/kirim-undangan/${shareModalInv.unique_code}/${shareModalInv.slug}`;
                                        navigator.clipboard?.writeText(portalUrl);
                                        alert(`Link portal kirim tamu disalin:\n${portalUrl}`);
                                    }}
                                    className="flex-1 py-1.5 rounded-lg bg-amber-600 text-white font-bold"
                                >
                                    Salin Link Portal Klien
                                </button>
                                <a
                                    href={`/kirim-undangan/${shareModalInv.unique_code}/${shareModalInv.slug}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 font-bold"
                                >
                                    Buka
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* RSVP INSPECTOR & EXCEL EXPORT MODAL */}
            {rsvpModalInv && (() => {
                const hadirRows = rsvps.filter((r) => r.attendance === 'hadir');
                const hadirGuests = hadirRows.reduce((s, r) => s + (Number(r.guest_count) || 1), 0);
                const tidakRows = rsvps.filter((r) => r.attendance === 'tidak_hadir');
                const raguRows = rsvps.filter((r) => r.attendance === 'ragu');
                const shownRsvps = rsvpFilterModal === 'all' ? rsvps : rsvps.filter((r) => r.attendance === rsvpFilterModal);
                const clientPortalRsvpUrl = `${window.location.origin}/kirim-undangan/${rsvpModalInv.unique_code}/${rsvpModalInv.slug}?tab=rsvp`;
                const waRecapMsg =
                    `Assalamu'alaikum ${rsvpModalInv.client_name || 'Kak'}, berikut rekap sementara Kehadiran & Ucapan Doa untuk *${rsvpModalInv.title}*:\n\n` +
                    `- Total Konfirmasi: ${rsvps.length} tamu\n` +
                    `- Akan Hadir: ${hadirRows.length} responden (${hadirGuests} orang)\n` +
                    `- Masih Ragu: ${raguRows.length}\n` +
                    `- Tidak Hadir: ${tidakRows.length}\n\n` +
                    `Data lengkap & unduh file Excel (.xlsx) / CSV bisa langsung diakses di Portal Klien:\n${clientPortalRsvpUrl}`;
                const clientWaDigits = String(rsvpModalInv.client_phone || '').replace(/\D+/g, '').replace(/^0/, '62');
                return (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl max-w-2xl w-full p-5 space-y-4 shadow-xl max-h-[88vh] flex flex-col">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <h3 className="font-bold text-base">Daftar Kehadiran (RSVP) &amp; Ucapan Doa</h3>
                                <p className="text-xs text-slate-500">{rsvpModalInv.title} ({rsvpModalInv.unique_code})</p>
                            </div>
                            <button type="button" onClick={() => setRsvpModalInv(null)} className="text-slate-400">
                                <span className="material-icons">close</span>
                            </button>
                        </div>

                        {/* Summary Strip */}
                        <div className="grid grid-cols-4 gap-2 text-center text-xs">
                            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                                <div className="text-lg font-extrabold text-slate-900">{rsvps.length}</div>
                                <div className="text-[10px] text-slate-500 font-bold">Total</div>
                            </div>
                            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                                <div className="text-lg font-extrabold text-emerald-800">{hadirRows.length}</div>
                                <div className="text-[10px] text-emerald-700 font-bold">Hadir ({hadirGuests} org)</div>
                            </div>
                            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                                <div className="text-lg font-extrabold text-amber-800">{raguRows.length}</div>
                                <div className="text-[10px] text-amber-700 font-bold">Masih Ragu</div>
                            </div>
                            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200">
                                <div className="text-lg font-extrabold text-rose-700">{tidakRows.length}</div>
                                <div className="text-[10px] text-rose-700 font-bold">Tidak Hadir</div>
                            </div>
                        </div>

                        {/* Export & Filter Toolbar */}
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="flex flex-wrap gap-1.5 font-bold">
                                <button
                                    type="button"
                                    disabled={exportingRsvp === 'xlsx'}
                                    onClick={() => handleDownloadRsvpExport(rsvpModalInv, 'xlsx', rsvpFilterModal)}
                                    className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white inline-flex items-center gap-1 disabled:opacity-60"
                                >
                                    <span className="material-icons text-sm">table_view</span>
                                    <span>{exportingRsvp === 'xlsx' ? 'Menyiapkan...' : 'Download Excel (.xlsx)'}</span>
                                </button>
                                <button
                                    type="button"
                                    disabled={exportingRsvp === 'csv'}
                                    onClick={() => handleDownloadRsvpExport(rsvpModalInv, 'csv', rsvpFilterModal)}
                                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white inline-flex items-center gap-1 disabled:opacity-60"
                                >
                                    <span className="material-icons text-sm">download</span>
                                    <span>CSV</span>
                                </button>
                                <a
                                    href={`https://wa.me/${clientWaDigits}?text=${encodeURIComponent(waRecapMsg)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-3 py-1.5 rounded-xl bg-green-600 hover:bg-green-700 text-white inline-flex items-center gap-1 no-underline"
                                >
                                    <span className="material-icons text-sm">chat</span>
                                    <span>Kirim Rekap ke WA Klien</span>
                                </a>
                            </div>

                            <select
                                value={rsvpFilterModal}
                                onChange={(e) => setRsvpFilterModal(e.target.value)}
                                className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white font-semibold"
                            >
                                <option value="all">Semua Status ({rsvps.length})</option>
                                <option value="hadir">Akan Hadir ({hadirRows.length})</option>
                                <option value="ragu">Masih Ragu ({raguRows.length})</option>
                                <option value="tidak_hadir">Tidak Hadir ({tidakRows.length})</option>
                            </select>
                        </div>

                        <div className="flex-1 overflow-y-auto space-y-2.5 text-xs">
                            {loadingRsvps ? (
                                <p className="text-center py-6 text-slate-500">Memuat RSVP...</p>
                            ) : shownRsvps.length === 0 ? (
                                <p className="text-center py-6 text-slate-500">Belum ada tamu di kategori ini.</p>
                            ) : (
                                shownRsvps.map((r) => (
                                    <div key={r.id} className={`p-3 rounded-xl border ${r.is_visible ? 'bg-white border-slate-200' : 'bg-slate-100 border-slate-300 opacity-65'}`}>
                                        <div className="flex items-center justify-between gap-2 flex-wrap">
                                            <div>
                                                <span className="font-bold text-slate-900">{r.guest_name}</span>
                                                {r.guest_relation && (
                                                    <span className="ml-1.5 text-[10px] text-slate-500">• {r.guest_relation}</span>
                                                )}
                                                <span className={`ml-2 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                    r.attendance === 'hadir'
                                                        ? 'bg-emerald-50 text-emerald-800'
                                                        : r.attendance === 'tidak_hadir'
                                                        ? 'bg-rose-50 text-rose-700'
                                                        : 'bg-amber-50 text-amber-800'
                                                }`}>
                                                    {r.attendance === 'hadir'
                                                        ? `Akan Hadir (${r.guest_count} org)`
                                                        : r.attendance === 'tidak_hadir'
                                                        ? 'Tidak Hadir'
                                                        : `Masih Ragu (${r.guest_count} org)`}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleRsvp(r)}
                                                    className="px-2 py-0.5 rounded border text-[10px] font-semibold"
                                                >
                                                    {r.is_visible ? 'Sembunyikan' : 'Tampilkan'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteRsvp(r)}
                                                    className="text-red-500"
                                                >
                                                    <span className="material-icons text-sm">delete</span>
                                                </button>
                                            </div>
                                        </div>
                                        {r.message && <p className="mt-1.5 text-slate-700 whitespace-pre-line">{r.message}</p>}
                                        {r.created_at && (
                                            <p className="mt-1 text-[10px] text-slate-400">
                                                {new Date(r.created_at).toLocaleString('id-ID')}
                                            </p>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
                );
            })()}

            {/* ASSIGN PIC / SEND CLAIM RIGHTS MODAL (FULL ADMIN ONLY) */}
            {assigningOrder && (
                <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
                    <form
                        onSubmit={handleAssignOrderSubmit}
                        className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl text-xs"
                    >
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <h3 className="font-extrabold text-base text-slate-900">
                                    Kirim Tugas &amp; Hak Klaim Pesanan
                                </h3>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                    Order <span className="font-mono font-bold text-slate-800">{assigningOrder.order_number}</span> • Pemesan: <strong>{assigningOrder.customer_name}</strong>
                                </p>
                            </div>
                            <button type="button" onClick={() => setAssigningOrder(null)} className="text-slate-400">
                                <span className="material-icons">close</span>
                            </button>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                            <p className="font-bold text-slate-700">Status Klaim Saat Ini:</p>
                            <p className="text-slate-600">{assigningOrder.claim_label}</p>
                            {assigningOrder.referrer_ref_code && (
                                <p className="text-[11px] text-amber-800">
                                    Asal Link Referral: <span className="font-mono">?ref={assigningOrder.referrer_ref_code}</span> ({assigningOrder.referrer_name})
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="block font-bold text-slate-700 mb-1">Pilih PIC / Referral Penerima Hak Klaim</label>
                            <select
                                value={assignPicId}
                                onChange={(e) => setAssignPicId(e.target.value)}
                                className="w-full px-3 py-2.5 border border-slate-300 rounded-xl bg-white font-semibold"
                            >
                                <option value="">-- Lepas Hak Klaim (Kembalikan ke Umum Web) --</option>
                                {referrers.map((r) => (
                                    <option key={r.id} value={String(r.id)}>
                                        {r.display_name} (?ref={r.ref_code}) {!r.is_active ? '[Nonaktif]' : ''}
                                    </option>
                                ))}
                            </select>
                            <p className="text-[10px] text-slate-500 mt-1">
                                PIC yang dipilih akan otomatis melihat pesanan ini di tab <strong>Pesanan Masuk</strong> &amp; bisa memprosesnya menjadi Undangan Klien.
                            </p>
                        </div>

                        <div>
                            <label className="block font-bold text-slate-700 mb-1">Catatan Tugas untuk PIC (Opsional)</label>
                            <textarea
                                rows={2}
                                value={assignNote}
                                onChange={(e) => setAssignNote(e.target.value)}
                                placeholder="Misal: Klien minta warna sage green, segera hubungi via WA"
                                className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                            />
                        </div>

                        <div className="flex justify-end gap-2 pt-1">
                            <button
                                type="button"
                                onClick={() => setAssigningOrder(null)}
                                className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600"
                            >
                                Batal
                            </button>
                            <button
                                type="submit"
                                disabled={savingAssign}
                                className="px-5 py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold disabled:opacity-60"
                            >
                                {savingAssign ? 'Menyimpan...' : 'Kirim Hak Klaim & Tugas'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* PAYMENT PROOF PREVIEW MODAL */}
            {proofPreviewUrl && (
                <div
                    onClick={() => setProofPreviewUrl('')}
                    className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-2xl max-w-md w-full p-4 space-y-3 shadow-2xl"
                    >
                        <div className="flex items-center justify-between">
                            <h3 className="font-bold text-sm">Bukti Pembayaran Pemesan</h3>
                            <button type="button" onClick={() => setProofPreviewUrl('')} className="text-slate-400">
                                <span className="material-icons">close</span>
                            </button>
                        </div>
                        <img src={proofPreviewUrl} alt="Bukti Bayar" className="w-full max-h-[70vh] object-contain rounded-xl border border-slate-200" />
                    </div>
                </div>
            )}

            <NavigationButton />
        </div>
    );
};

export default AdminInvitationsPage;
