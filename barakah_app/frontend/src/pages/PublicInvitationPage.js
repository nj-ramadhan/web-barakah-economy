import React, { useState, useEffect, useRef } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import InvitationCanvasRenderer from '../components/invitations/InvitationCanvasRenderer';
import { getPublicInvitation, submitPublicRsvp } from '../services/invitationApi';
import { getMediaUrl } from '../utils/mediaUtils';

const PublicInvitationPage = () => {
    const { uniqueCode, slug } = useParams();
    const [searchParams] = useSearchParams();
    const guestName = searchParams.get('to') || searchParams.get('kepada') || 'Tamu Undangan';

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [invitation, setInvitation] = useState(null);
    const [rsvps, setRsvps] = useState([]);
    const [isOpened, setIsOpened] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);

    const audioRef = useRef(null);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            setError('');
            try {
                const res = await getPublicInvitation(uniqueCode, slug);
                setInvitation(res.data);
                setRsvps(res.data.rsvps || []);
            } catch (err) {
                setError(err?.response?.data?.detail || 'Undangan tidak ditemukan atau sudah tidak aktif.');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [uniqueCode, slug]);

    const musicUrl =
        invitation?.client_data?.music_url ||
        (invitation?.effective_design?.music?.enabled !== false ? invitation?.effective_design?.music?.url : '') ||
        '';
    const resolvedMusicUrl = musicUrl ? getMediaUrl(musicUrl) : '';

    const handleOpenInvitation = () => {
        setIsOpened(true);
        if (resolvedMusicUrl && audioRef.current) {
            audioRef.current
                .play()
                .then(() => setIsPlaying(true))
                .catch(() => setIsPlaying(false));
        }
        setTimeout(() => {
            window.scrollTo({ top: 420, behavior: 'smooth' });
        }, 180);
    };

    const toggleMusic = () => {
        if (!audioRef.current || !resolvedMusicUrl) return;
        if (isPlaying) {
            audioRef.current.pause();
            setIsPlaying(false);
        } else {
            audioRef.current
                .play()
                .then(() => setIsPlaying(true))
                .catch(() => setIsPlaying(false));
        }
    };

    const handleSubmitRsvp = async (form) => {
        const res = await submitPublicRsvp(uniqueCode, slug, form);
        setRsvps((prev) => [res.data, ...prev]);
        return res.data;
    };

    if (loading) {
        return (
            <div className="min-h-screen w-full flex flex-col items-center justify-center bg-stone-950 text-amber-100">
                <div className="w-10 h-10 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
                <p className="text-xs tracking-widest uppercase mt-4 opacity-80">Membuka Undangan...</p>
            </div>
        );
    }

    if (error || !invitation) {
        return (
            <div className="min-h-screen w-full flex flex-col items-center justify-center bg-stone-950 text-stone-100 px-6 text-center">
                <span className="material-icons text-5xl text-amber-400 mb-3">mail_lock</span>
                <h1 className="text-xl font-bold">Undangan Tidak Tersedia</h1>
                <p className="text-sm text-stone-400 mt-2 max-w-md">{error}</p>
            </div>
        );
    }

    const themeBg = invitation.effective_design?.theme?.bgColor || '#FAF6EE';
    const coverImg = invitation.client_data?.cover_photo || invitation.client_data?.hero_photo;

    return (
        <div
            className="min-h-screen w-full flex justify-center relative"
            style={{ backgroundColor: '#14110F' }}
        >
            <Helmet>
                <title>{invitation.title} | Undangan Digital</title>
                <meta property="og:title" content={invitation.title} />
                {coverImg && <meta property="og:image" content={getMediaUrl(coverImg)} />}
            </Helmet>

            {/* Desktop blurred ambient backdrop */}
            {coverImg && (
                <div
                    className="fixed inset-0 bg-cover bg-center opacity-25 blur-2xl scale-110 pointer-events-none hidden md:block"
                    style={{ backgroundImage: `url("${getMediaUrl(coverImg)}")` }}
                />
            )}

            {/* Mobile Portrait Frame */}
            <div
                className="w-full max-w-[440px] min-h-screen shadow-2xl relative z-10"
                style={{ backgroundColor: themeBg }}
            >
                <InvitationCanvasRenderer
                    designConfig={invitation.effective_design}
                    clientData={invitation.client_data}
                    guestName={guestName}
                    rsvps={rsvps}
                    mode="public"
                    isOpened={isOpened}
                    onOpenInvitation={handleOpenInvitation}
                    onSubmitRsvp={handleSubmitRsvp}
                />

                {/* Footer Brand */}
                {isOpened && (
                    <div className="py-4 text-center text-[10px] opacity-60 bg-black/5">
                        Digital Invitation • {invitation.unique_code}
                    </div>
                )}
            </div>

            {/* Background Music Audio & Floating Disc */}
            {resolvedMusicUrl && (
                <>
                    <audio ref={audioRef} src={resolvedMusicUrl} loop preload="auto" />
                    {isOpened && (
                        <button
                            type="button"
                            onClick={toggleMusic}
                            title={isPlaying ? 'Jeda Musik' : 'Putar Musik'}
                            className={`fixed bottom-6 right-5 z-40 w-11 h-11 rounded-full bg-black/75 text-amber-300 border border-amber-400/50 shadow-xl flex items-center justify-center backdrop-blur-md transition ${isPlaying ? 'animate-spin' : ''}`}
                            style={{ animationDuration: '5s' }}
                        >
                            <span className="material-icons text-xl">
                                {isPlaying ? 'music_note' : 'music_off'}
                            </span>
                        </button>
                    )}
                </>
            )}
        </div>
    );
};

export default PublicInvitationPage;
