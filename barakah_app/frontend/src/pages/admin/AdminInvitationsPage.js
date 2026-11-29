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
    getInvitationLandingSettings,
    updateInvitationLandingSettings,
    getInvitationReferrers,
    createInvitationReferrer,
    updateInvitationReferrer,
    deleteInvitationReferrer,
    getInvitationEligibleUsers,
    uploadInvitationMedia,
} from '../../services/invitationApi';
import { getMediaUrl } from '../../utils/mediaUtils';
import { buildGuestInvitationUrl } from '../../components/invitations/invitationDefaults';

const AdminInvitationsPage = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('clients'); // 'clients' | 'templates' | 'assets'
    const [loading, setLoading] = useState(true);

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
            const [invRes, tplRes, astRes, landRes, refRes, usrRes] = await Promise.all([
                getDigitalInvitations({ status: statusFilter, q: searchQ }),
                getInvitationTemplates(),
                getInvitationAssets('all'),
                getInvitationLandingSettings(),
                getInvitationReferrers(),
                getInvitationEligibleUsers(),
            ]);
            setInvitations(invRes.data?.results || invRes.data || []);
            setTemplates(tplRes.data?.results || tplRes.data || []);
            setAssets(astRes.data?.results || astRes.data || []);
            if (landRes.data) setLandingSetting(landRes.data);
            setReferrers(refRes.data?.results || refRes.data || []);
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
    }, [statusFilter, searchQ]);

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
        if (activeTab !== 'landing') return;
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
    }, [userSearchQuery, activeTab]);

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

                {/* Stats Summary */}
                <div className="grid grid-cols-3 gap-3">
                    <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
                        <p className="text-[11px] font-bold text-slate-500 uppercase">Total Undangan Klien</p>
                        <p className="text-2xl font-extrabold text-emerald-800 mt-1">{invitations.length}</p>
                    </div>
                    <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
                        <p className="text-[11px] font-bold text-slate-500 uppercase">Master Template</p>
                        <p className="text-2xl font-extrabold text-amber-700 mt-1">{templates.length}</p>
                    </div>
                    <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
                        <p className="text-[11px] font-bold text-slate-500 uppercase">Aset &amp; Musik Tersimpan</p>
                        <p className="text-2xl font-extrabold text-slate-800 mt-1">{assets.length}</p>
                    </div>
                </div>

                {/* Navigation Tabs */}
                <div className="bg-white rounded-2xl border border-slate-200 p-1.5 flex flex-wrap gap-1.5 shadow-sm">
                    {[
                        { key: 'clients', label: `Undangan Klien (${invitations.length})`, icon: 'people' },
                        { key: 'templates', label: `Template Generator (${templates.length})`, icon: 'dashboard_customize' },
                        { key: 'assets', label: `Aset & Audio (${assets.length})`, icon: 'perm_media' },
                        { key: 'landing', label: `Landing & Referral WA (${referrers.length})`, icon: 'hub' },
                    ].map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setActiveTab(tab.key)}
                            className={`flex-1 min-w-[120px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${activeTab === tab.key ? 'bg-emerald-700 text-white shadow' : 'text-slate-600 hover:bg-slate-100'}`}
                        >
                            <span className="material-icons text-base">{tab.icon}</span>
                            <span className="hidden sm:inline">{tab.label}</span>
                            <span className="sm:hidden">{tab.label.split(' ')[0]}</span>
                        </button>
                    ))}
                </div>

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
                        {/* Left 5 cols: Default Landing Settings */}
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

                        {/* Right 7 cols: PIC / Referrer Management */}
                        <div className="lg:col-span-7 space-y-4">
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

            {/* RSVP INSPECTOR MODAL */}
            {rsvpModalInv && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-xl max-h-[85vh] flex flex-col">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="font-bold text-base">Daftar RSVP &amp; Ucapan Tamu</h3>
                                <p className="text-xs text-slate-500">{rsvpModalInv.title} ({rsvpModalInv.unique_code})</p>
                            </div>
                            <button type="button" onClick={() => setRsvpModalInv(null)} className="text-slate-400">
                                <span className="material-icons">close</span>
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto space-y-2.5 text-xs">
                            {loadingRsvps ? (
                                <p className="text-center py-6 text-slate-500">Memuat RSVP...</p>
                            ) : rsvps.length === 0 ? (
                                <p className="text-center py-6 text-slate-500">Belum ada tamu yang mengisi RSVP.</p>
                            ) : (
                                rsvps.map((r) => (
                                    <div key={r.id} className={`p-3 rounded-xl border ${r.is_visible ? 'bg-white border-slate-200' : 'bg-slate-100 border-slate-300 opacity-65'}`}>
                                        <div className="flex items-center justify-between gap-2">
                                            <div>
                                                <span className="font-bold">{r.guest_name}</span>
                                                <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800">
                                                    {r.attendance} ({r.guest_count} org)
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
                                        {r.message && <p className="mt-1.5 text-slate-700">{r.message}</p>}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}

            <NavigationButton />
        </div>
    );
};

export default AdminInvitationsPage;
