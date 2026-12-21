import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { buildGuestInvitationUrl } from '../components/invitations/invitationDefaults';
import { getPublicInvitation, getPublicRsvpExportUrl } from '../services/invitationApi';

/**
 * Self-service portal for clients (/kirim-undangan/:uniqueCode/:slug)
 * Tab 1: Generate & send personalized guest invitation links (single/bulk)
 * Tab 2: View, filter, copy, and download Excel (.xlsx) / CSV of guest RSVP & wishes
 */
const ClientInvitationSharePage = () => {
    const { uniqueCode, slug } = useParams();
    const [searchParams, setSearchParams] = useSearchParams();
    const initialTab = searchParams.get('tab') === 'rsvp' ? 'rsvp' : 'share';

    const [activeTab, setActiveTab] = useState(initialTab);
    const [loading, setLoading] = useState(true);
    const [invitation, setInvitation] = useState(null);
    const [error, setError] = useState('');

    // Share tab state
    const [linkFormat, setLinkFormat] = useState('query'); // 'query' | 'amp' | 'path'
    const [guestListText, setGuestListText] = useState('Bapak Ahmad & Keluarga\nIbu Siti & Partner\nRizky Pratama');
    const [messageTemplate, setMessageTemplate] = useState(
        "Assalamu'alaikum {nama_tamu},\n\nTanpa mengurangi rasa hormat, perkenankan kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara *{judul}*.\n\nSilakan buka undangan digital kami melalui tautan berikut:\n{link}\n\nMerupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu."
    );
    const [copiedIdx, setCopiedIdx] = useState(null);

    // RSVP tab state
    const [rsvpFilter, setRsvpFilter] = useState('all');
    const [rsvpSearch, setRsvpSearch] = useState('');
    const [copiedRecap, setCopiedRecap] = useState(false);

    const loadInvitation = async () => {
        setLoading(true);
        try {
            const res = await getPublicInvitation(uniqueCode, slug, true);
            setInvitation(res.data);
        } catch {
            setError('Undangan tidak ditemukan.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadInvitation();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [uniqueCode, slug]);

    const switchTab = (tab) => {
        setActiveTab(tab);
        const next = new URLSearchParams(searchParams);
        if (tab === 'rsvp') next.set('tab', 'rsvp');
        else next.delete('tab');
        setSearchParams(next, { replace: true });
    };

    const rsvps = useMemo(() => invitation?.rsvps || [], [invitation]);
    const rsvpStats = useMemo(() => {
        if (invitation?.rsvp_summary) return invitation.rsvp_summary;
        const hadir = rsvps.filter((r) => r.attendance === 'hadir');
        return {
            total: rsvps.length,
            hadir_count: hadir.length,
            hadir_guests: hadir.reduce((s, r) => s + (Number(r.guest_count) || 1), 0),
            tidak_hadir_count: rsvps.filter((r) => r.attendance === 'tidak_hadir').length,
            ragu_count: rsvps.filter((r) => r.attendance === 'ragu').length,
            wishes_count: rsvps.filter((r) => (r.message || '').trim()).length,
        };
    }, [invitation, rsvps]);

    const filteredRsvps = useMemo(() => {
        const q = rsvpSearch.trim().toLowerCase();
        return rsvps.filter((r) => {
            if (rsvpFilter !== 'all' && r.attendance !== rsvpFilter) return false;
            if (!q) return true;
            return (
                (r.guest_name || '').toLowerCase().includes(q) ||
                (r.guest_relation || '').toLowerCase().includes(q) ||
                (r.message || '').toLowerCase().includes(q)
            );
        });
    }, [rsvps, rsvpFilter, rsvpSearch]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (error || !invitation) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6 text-center">
                <div className="bg-white rounded-2xl p-6 border border-slate-200 max-w-md w-full">
                    <h1 className="font-bold text-slate-900">Portal Klien Undangan Tidak Ditemukan</h1>
                    <p className="text-xs text-slate-500 mt-2">{error}</p>
                </div>
            </div>
        );
    }

    const guests = guestListText
        .split('\n')
        .map((g) => g.trim())
        .filter(Boolean);

    const buildMessage = (guestName, link) =>
        messageTemplate
            .replaceAll('{nama_tamu}', guestName)
            .replaceAll('{judul}', invitation.title)
            .replaceAll('{link}', link);

    const handleCopyTextRecap = () => {
        const lines = [
            `REKAP KEHADIRAN & UCAPAN DOA - ${invitation.title}`,
            `Total Konfirmasi: ${rsvpStats.total} | Akan Hadir: ${rsvpStats.hadir_count} (${rsvpStats.hadir_guests} org) | Ragu: ${rsvpStats.ragu_count} | Tidak Hadir: ${rsvpStats.tidak_hadir_count}`,
            '----------------------------------------',
            ...filteredRsvps.map((r, i) => {
                const statusTxt =
                    r.attendance === 'hadir'
                        ? `Hadir (${r.guest_count || 1} org)`
                        : r.attendance === 'tidak_hadir'
                        ? 'Tidak Hadir'
                        : 'Masih Ragu';
                return `${i + 1}. ${r.guest_name}${r.guest_relation ? ` (${r.guest_relation})` : ''} — [${statusTxt}]${r.message ? `\n   "${r.message}"` : ''}`;
            }),
        ].join('\n');
        navigator.clipboard?.writeText(lines);
        setCopiedRecap(true);
        setTimeout(() => setCopiedRecap(false), 1800);
    };

    const excelDownloadUrl = getPublicRsvpExportUrl(invitation.unique_code, invitation.slug, 'xlsx', rsvpFilter);
    const csvDownloadUrl = getPublicRsvpExportUrl(invitation.unique_code, invitation.slug, 'csv', rsvpFilter);

    return (
        <div className="min-h-screen bg-[#FAF7F2] py-8 px-4">
            <Helmet>
                <title>Portal Klien: {invitation.title}</title>
            </Helmet>

            <div className="max-w-3xl mx-auto space-y-5">
                <div className="bg-gradient-to-br from-emerald-800 to-teal-900 text-white rounded-3xl p-6 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <span className="text-[10px] font-bold uppercase tracking-widest bg-white/15 px-2.5 py-1 rounded-full">
                            Portal Mandiri Klien Undangan
                        </span>
                        <h1 className="text-xl sm:text-2xl font-extrabold mt-2">{invitation.title}</h1>
                        <p className="text-xs text-emerald-100 mt-1">
                            Buat link khusus tiap tamu untuk dibagikan via WhatsApp, serta pantau &amp; unduh data kehadiran (RSVP) dan ucapan doa dalam format Excel (.xlsx) atau CSV.
                        </p>
                    </div>
                    <a
                        href={`/undangan/${invitation.unique_code}/${invitation.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs shrink-0 text-center no-underline"
                    >
                        Lihat Undangan →
                    </a>
                </div>

                {/* Portal Tabs */}
                <div className="bg-white rounded-2xl border border-stone-200 p-1.5 grid grid-cols-2 gap-1.5 shadow-sm text-xs font-bold">
                    <button
                        type="button"
                        onClick={() => switchTab('share')}
                        className={`py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition ${activeTab === 'share' ? 'bg-emerald-700 text-white shadow' : 'text-stone-600 hover:bg-stone-100'}`}
                    >
                        <span className="material-icons text-base">send</span>
                        <span>Kirim Link Tamu</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => switchTab('rsvp')}
                        className={`py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition ${activeTab === 'rsvp' ? 'bg-emerald-700 text-white shadow' : 'text-stone-600 hover:bg-stone-100'}`}
                    >
                        <span className="material-icons text-base">fact_check</span>
                        <span>Data Kehadiran &amp; Doa ({rsvpStats.total})</span>
                    </button>
                </div>

                {activeTab === 'share' ? (
                    <>
                        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-4 text-xs">
                            <div>
                                <label className="block font-bold text-stone-800 mb-1.5">Format Link Undangan</label>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                    {[
                                        { key: 'query', label: 'Format ?to= (Paling Aman WA)', sample: `?to=Bapak+Ahmad+%26+Ibu` },
                                        { key: 'amp', label: 'Format & Setelah Slug', sample: `&Bapak-Ahmad-&-Ibu` },
                                        { key: 'path', label: 'Format Garis Miring /', sample: `/Bapak-Ahmad-&-Ibu` },
                                    ].map((fmt) => (
                                        <button
                                            key={fmt.key}
                                            type="button"
                                            onClick={() => setLinkFormat(fmt.key)}
                                            className={`p-2.5 rounded-xl border text-left transition ${linkFormat === fmt.key ? 'border-emerald-600 bg-emerald-50 text-emerald-950' : 'border-stone-200 text-stone-600 hover:bg-stone-50'}`}
                                        >
                                            <div className="font-bold">{fmt.label}</div>
                                            <div className="font-mono text-[10px] opacity-75 truncate mt-0.5">{fmt.sample}</div>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label className="block font-bold text-stone-800 mb-1">
                                    Daftar Nama Tamu (1 Nama per Baris)
                                </label>
                                <textarea
                                    rows={5}
                                    value={guestListText}
                                    onChange={(e) => setGuestListText(e.target.value)}
                                    placeholder={'Bapak Ahmad & Keluarga\nIbu Siti Rahma\nTim Kantor Pusat'}
                                    className="w-full px-3 py-2 border border-stone-300 rounded-xl font-medium"
                                />
                            </div>

                            <div>
                                <label className="block font-bold text-stone-800 mb-1">
                                    Template Pesan WhatsApp
                                </label>
                                <textarea
                                    rows={5}
                                    value={messageTemplate}
                                    onChange={(e) => setMessageTemplate(e.target.value)}
                                    className="w-full px-3 py-2 border border-stone-300 rounded-xl"
                                />
                                <p className="text-[10px] text-stone-400 mt-1">
                                    Variabel: <code className="bg-stone-100 px-1 rounded">{'{nama_tamu}'}</code>,{' '}
                                    <code className="bg-stone-100 px-1 rounded">{'{judul}'}</code>,{' '}
                                    <code className="bg-stone-100 px-1 rounded">{'{link}'}</code>
                                </p>
                            </div>
                        </div>

                        {/* Generated Links List */}
                        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-3 text-xs">
                            <div className="flex items-center justify-between">
                                <h2 className="font-bold text-sm text-stone-900">
                                    Daftar Link Siap Kirim ({guests.length} Tamu)
                                </h2>
                            </div>

                            {guests.length === 0 ? (
                                <p className="text-stone-400 py-4 text-center">Masukkan minimal satu nama tamu di atas.</p>
                            ) : (
                                <div className="space-y-2.5">
                                    {guests.map((g, idx) => {
                                        const url = buildGuestInvitationUrl(
                                            window.location.origin,
                                            invitation.unique_code,
                                            invitation.slug,
                                            g,
                                            linkFormat
                                        );
                                        const msg = buildMessage(g, url);
                                        return (
                                            <div key={idx} className="p-3.5 rounded-xl border border-stone-200 bg-stone-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                                <div className="min-w-0">
                                                    <div className="font-bold text-sm text-stone-900">{g}</div>
                                                    <div className="font-mono text-[10px] text-emerald-800 break-all mt-0.5">{url}</div>
                                                </div>
                                                <div className="flex flex-wrap gap-1.5 shrink-0 font-bold">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            navigator.clipboard?.writeText(url);
                                                            setCopiedIdx(`link-${idx}`);
                                                            setTimeout(() => setCopiedIdx(null), 1500);
                                                        }}
                                                        className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
                                                    >
                                                        {copiedIdx === `link-${idx}` ? 'Tersalin!' : 'Salin Link'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            navigator.clipboard?.writeText(msg);
                                                            setCopiedIdx(`msg-${idx}`);
                                                            setTimeout(() => setCopiedIdx(null), 1500);
                                                        }}
                                                        className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800"
                                                    >
                                                        {copiedIdx === `msg-${idx}` ? 'Tersalin!' : 'Salin Pesan'}
                                                    </button>
                                                    <a
                                                        href={`https://wa.me/?text=${encodeURIComponent(msg)}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-700 text-white no-underline"
                                                    >
                                                        Kirim WA
                                                    </a>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </>
                ) : (
                    <div className="space-y-4">
                        {/* Stats Summary */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                            <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-sm">
                                <div className="text-2xl font-extrabold text-stone-900">{rsvpStats.total}</div>
                                <div className="text-[11px] font-bold text-stone-500 mt-0.5">Total Konfirmasi</div>
                            </div>
                            <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-200 shadow-sm">
                                <div className="text-2xl font-extrabold text-emerald-800">{rsvpStats.hadir_count}</div>
                                <div className="text-[11px] font-bold text-emerald-700 mt-0.5">
                                    Akan Hadir ({rsvpStats.hadir_guests} org)
                                </div>
                            </div>
                            <div className="bg-amber-50 rounded-2xl p-4 border border-amber-200 shadow-sm">
                                <div className="text-2xl font-extrabold text-amber-800">{rsvpStats.ragu_count}</div>
                                <div className="text-[11px] font-bold text-amber-700 mt-0.5">Masih Ragu</div>
                            </div>
                            <div className="bg-rose-50 rounded-2xl p-4 border border-rose-200 shadow-sm">
                                <div className="text-2xl font-extrabold text-rose-700">{rsvpStats.tidak_hadir_count}</div>
                                <div className="text-[11px] font-bold text-rose-700 mt-0.5">Tidak Hadir</div>
                            </div>
                        </div>

                        {/* Download & Filter Bar */}
                        <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm space-y-3 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap gap-2 font-bold">
                                    <a
                                        href={excelDownloadUrl}
                                        download
                                        className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white inline-flex items-center gap-1.5 shadow-sm no-underline"
                                    >
                                        <span className="material-icons text-base">table_view</span>
                                        <span>Download Excel (.xlsx)</span>
                                    </a>
                                    <a
                                        href={csvDownloadUrl}
                                        download
                                        className="px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white inline-flex items-center gap-1.5 no-underline"
                                    >
                                        <span className="material-icons text-base">download</span>
                                        <span>Download CSV</span>
                                    </a>
                                    <button
                                        type="button"
                                        onClick={handleCopyTextRecap}
                                        className="px-3.5 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 inline-flex items-center gap-1.5"
                                    >
                                        <span className="material-icons text-sm">content_copy</span>
                                        <span>{copiedRecap ? 'Rekap Tersalin!' : 'Salin Rekap Teks'}</span>
                                    </button>
                                </div>
                                <button
                                    type="button"
                                    onClick={loadInvitation}
                                    className="px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold inline-flex items-center gap-1"
                                >
                                    <span className="material-icons text-sm">refresh</span>
                                    <span>Refresh</span>
                                </button>
                            </div>

                            <div className="flex flex-col sm:flex-row gap-2 pt-1">
                                <input
                                    type="text"
                                    value={rsvpSearch}
                                    onChange={(e) => setRsvpSearch(e.target.value)}
                                    placeholder="Cari nama tamu, hubungan, atau isi doa..."
                                    className="flex-1 px-3 py-2 rounded-xl border border-stone-300"
                                />
                                <select
                                    value={rsvpFilter}
                                    onChange={(e) => setRsvpFilter(e.target.value)}
                                    className="px-3 py-2 rounded-xl border border-stone-300 bg-white font-semibold"
                                >
                                    <option value="all">Semua Status ({rsvpStats.total})</option>
                                    <option value="hadir">Akan Hadir ({rsvpStats.hadir_count})</option>
                                    <option value="ragu">Masih Ragu ({rsvpStats.ragu_count})</option>
                                    <option value="tidak_hadir">Tidak Hadir ({rsvpStats.tidak_hadir_count})</option>
                                </select>
                            </div>
                        </div>

                        {/* Wishes & Attendance List */}
                        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-3 text-xs">
                            <h2 className="font-bold text-sm text-stone-900">
                                Daftar Tamu &amp; Ucapan Doa ({filteredRsvps.length})
                            </h2>
                            {filteredRsvps.length === 0 ? (
                                <p className="text-stone-400 py-8 text-center">
                                    Belum ada data kehadiran atau ucapan doa yang masuk pada filter ini.
                                </p>
                            ) : (
                                <div className="space-y-2.5">
                                    {filteredRsvps.map((r) => (
                                        <div key={r.id} className="p-3.5 rounded-xl border border-stone-200 bg-stone-50/70 space-y-1.5">
                                            <div className="flex items-center justify-between gap-2 flex-wrap">
                                                <div>
                                                    <span className="font-extrabold text-sm text-stone-900">{r.guest_name}</span>
                                                    {r.guest_relation && (
                                                        <span className="ml-2 text-[11px] text-stone-500">• {r.guest_relation}</span>
                                                    )}
                                                </div>
                                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                                                    r.attendance === 'hadir'
                                                        ? 'bg-emerald-100 text-emerald-800'
                                                        : r.attendance === 'tidak_hadir'
                                                        ? 'bg-rose-100 text-rose-700'
                                                        : 'bg-amber-100 text-amber-800'
                                                }`}>
                                                    {r.attendance === 'hadir'
                                                        ? `Akan Hadir (${r.guest_count || 1} org)`
                                                        : r.attendance === 'tidak_hadir'
                                                        ? 'Tidak Hadir'
                                                        : `Masih Ragu (${r.guest_count || 1} org)`}
                                                </span>
                                            </div>
                                            {r.message && (
                                                <p className="text-stone-700 leading-relaxed whitespace-pre-line">{r.message}</p>
                                            )}
                                            {r.created_at && (
                                                <p className="text-[10px] text-stone-400">
                                                    {new Date(r.created_at).toLocaleString('id-ID')}
                                                </p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ClientInvitationSharePage;
