import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import InvitationCanvasRenderer from '../components/invitations/InvitationCanvasRenderer';
import InvitationAudioPlayer from '../components/invitations/InvitationAudioPlayer';
import { parseInvitationSlugAndGuest } from '../components/invitations/invitationDefaults';
import { getPublicInvitation, submitPublicRsvp } from '../services/invitationApi';
import { getMediaUrl } from '../utils/mediaUtils';

const PublicInvitationPage = () => {
    const { uniqueCode, slug, guestSlug } = useParams();
    const location = useLocation();

    const { cleanSlug, guestName } = useMemo(
        () => parseInvitationSlugAndGuest(slug, guestSlug, location.search),
        [slug, guestSlug, location.search]
    );

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [invitation, setInvitation] = useState(null);
    const [rsvps, setRsvps] = useState([]);
    const [isOpened, setIsOpened] = useState(false);
    const [playTrigger, setPlayTrigger] = useState(0);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            setError('');
            try {
                const res = await getPublicInvitation(uniqueCode, cleanSlug);
                setInvitation(res.data);
                setRsvps(res.data.rsvps || []);
            } catch (err) {
                setError(err?.response?.data?.detail || 'Undangan tidak ditemukan atau sudah tidak aktif.');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [uniqueCode, cleanSlug]);

    const musicCfg = invitation?.effective_design?.music || {};
    const musicUrl =
        invitation?.client_data?.music_url ||
        (musicCfg.enabled !== false ? musicCfg.url : '') ||
        '';
    const musicTitle = invitation?.client_data?.music_title || musicCfg.title || 'Musik Latar';
    const musicAutoplay = musicCfg.autoplay !== false;

    const handleOpenInvitation = () => {
        setIsOpened(true);
        setPlayTrigger((n) => n + 1);
        setTimeout(() => {
            window.scrollTo({ top: 420, behavior: 'smooth' });
        }, 180);
    };

    const handleSubmitRsvp = async (form) => {
        const res = await submitPublicRsvp(uniqueCode, cleanSlug, form);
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

            {/* Background Music Player (Autoplay + Mute/Unmute + Play/Pause) */}
            <InvitationAudioPlayer
                src={musicUrl}
                title={musicTitle}
                autoplay={musicAutoplay}
                enabled={Boolean(musicUrl)}
                triggerPlayCount={playTrigger}
                positionClass="bottom-5 right-5"
                showTitle={false}
            />
        </div>
    );
};

export default PublicInvitationPage;
