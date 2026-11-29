import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { buildGuestInvitationUrl } from '../components/invitations/invitationDefaults';
import { getPublicInvitation } from '../services/invitationApi';

/**
 * Self-service portal for clients (/kirim-undangan/:uniqueCode/:slug)
 * so couples/clients can easily type or paste guest names (single or bulk)
 * and copy or send personalized WhatsApp invitations with proper & handling.
 */
const ClientInvitationSharePage = () => {
    const { uniqueCode, slug } = useParams();
    const [loading, setLoading] = useState(true);
    const [invitation, setInvitation] = useState(null);
    const [error, setError] = useState('');

    const [linkFormat, setLinkFormat] = useState('query'); // 'query' | 'amp' | 'path'
    const [guestListText, setGuestListText] = useState('Bapak Ahmad & Keluarga\nIbu Siti & Partner\nRizky Pratama');
    const [messageTemplate, setMessageTemplate] = useState(
        "Assalamu'alaikum {nama_tamu},\n\nTanpa mengurangi rasa hormat, perkenankan kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara *{judul}*.\n\nSilakan buka undangan digital kami melalui tautan berikut:\n{link}\n\nMerupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu."
    );
    const [copiedIdx, setCopiedIdx] = useState(null);

    useEffect(() => {
        const load = async () => {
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
        load();
    }, [uniqueCode, slug]);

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
                    <h1 className="font-bold text-slate-900">Portal Kirim Undangan Tidak Ditemukan</h1>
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

    return (
        <div className="min-h-screen bg-[#FAF7F2] py-8 px-4">
            <Helmet>
                <title>Kirim Undangan: {invitation.title}</title>
            </Helmet>

            <div className="max-w-3xl mx-auto space-y-5">
                <div className="bg-gradient-to-br from-emerald-800 to-teal-900 text-white rounded-3xl p-6 shadow-lg">
                    <span className="text-[10px] font-bold uppercase tracking-widest bg-white/15 px-2.5 py-1 rounded-full">
                        Portal Kirim Tamu Klien
                    </span>
                    <h1 className="text-xl sm:text-2xl font-extrabold mt-2">{invitation.title}</h1>
                    <p className="text-xs text-emerald-100 mt-1">
                        Ketik atau tempel daftar nama tamu di bawah ini (satu nama per baris) untuk membuat link khusus tiap tamu dan mengirimkannya lewat WhatsApp.
                    </p>
                </div>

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
                        <a
                            href={`/undangan/${invitation.unique_code}/${invitation.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-700 font-bold hover:underline"
                        >
                            Lihat Undangan Utama →
                        </a>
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
                                                className="px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-700 text-white"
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
            </div>
        </div>
    );
};

export default ClientInvitationSharePage;
