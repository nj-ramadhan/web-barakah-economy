import React, { useEffect, useRef, useState } from 'react';
import { getMediaUrl } from '../../utils/mediaUtils';

/**
 * Shared background music player for Digital Invitations & Landing Page.
 * Supports autoplay with first-gesture browser fallback, play/pause, and mute/unmute.
 */
const InvitationAudioPlayer = ({
    src,
    title = 'Musik Latar',
    autoplay = true,
    enabled = true,
    triggerPlayCount = 0,
    positionClass = 'bottom-5 right-5',
    showTitle = false,
}) => {
    const audioRef = useRef(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const userPausedRef = useRef(false);

    const resolvedSrc = enabled && src ? getMediaUrl(src) : '';

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio || !resolvedSrc || !autoplay) return;

        let cleanup = null;

        const attemptPlay = () => {
            if (userPausedRef.current) return;
            audio
                .play()
                .then(() => {
                    setIsPlaying(true);
                })
                .catch(() => {
                    // Browser blocked autoplay until first user gesture
                    const onFirstGesture = () => {
                        if (!userPausedRef.current) {
                            audio
                                .play()
                                .then(() => setIsPlaying(true))
                                .catch(() => {});
                        }
                        window.removeEventListener('pointerdown', onFirstGesture);
                        window.removeEventListener('touchstart', onFirstGesture);
                        window.removeEventListener('keydown', onFirstGesture);
                    };
                    window.addEventListener('pointerdown', onFirstGesture, { once: true, passive: true });
                    window.addEventListener('touchstart', onFirstGesture, { once: true, passive: true });
                    window.addEventListener('keydown', onFirstGesture, { once: true });
                    cleanup = () => {
                        window.removeEventListener('pointerdown', onFirstGesture);
                        window.removeEventListener('touchstart', onFirstGesture);
                        window.removeEventListener('keydown', onFirstGesture);
                    };
                });
        };

        attemptPlay();
        return () => {
            if (cleanup) cleanup();
        };
    }, [resolvedSrc, autoplay]);

    useEffect(() => {
        if (!triggerPlayCount || !audioRef.current || !resolvedSrc) return;
        userPausedRef.current = false;
        audioRef.current
            .play()
            .then(() => setIsPlaying(true))
            .catch(() => {});
    }, [triggerPlayCount, resolvedSrc]);

    const togglePlay = () => {
        const audio = audioRef.current;
        if (!audio) return;
        if (isPlaying) {
            userPausedRef.current = true;
            audio.pause();
            setIsPlaying(false);
        } else {
            userPausedRef.current = false;
            audio
                .play()
                .then(() => setIsPlaying(true))
                .catch(() => setIsPlaying(false));
        }
    };

    const toggleMute = () => {
        const audio = audioRef.current;
        if (!audio) return;
        const nextMuted = !isMuted;
        audio.muted = nextMuted;
        setIsMuted(nextMuted);
        if (!nextMuted && !isPlaying && !userPausedRef.current) {
            audio
                .play()
                .then(() => setIsPlaying(true))
                .catch(() => {});
        }
    };

    if (!resolvedSrc) return null;

    return (
        <>
            <audio
                ref={audioRef}
                src={resolvedSrc}
                loop
                preload="auto"
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
            />
            <div
                className={`fixed ${positionClass} z-40 flex items-center gap-1.5 bg-black/80 text-amber-200 border border-amber-400/40 rounded-full p-1.5 shadow-2xl backdrop-blur-md`}
            >
                <button
                    type="button"
                    onClick={togglePlay}
                    title={isPlaying ? 'Jeda Musik' : 'Putar Musik'}
                    className={`w-8 h-8 rounded-full bg-amber-400/20 hover:bg-amber-400/35 flex items-center justify-center transition ${isPlaying && !isMuted ? 'animate-spin' : ''}`}
                    style={{ animationDuration: '5s' }}
                >
                    <span className="material-icons text-base">
                        {isPlaying ? 'music_note' : 'play_arrow'}
                    </span>
                </button>

                {showTitle && title && (
                    <span className="hidden sm:inline text-[11px] font-semibold text-white/90 max-w-[130px] truncate px-1">
                        {title}
                    </span>
                )}

                <button
                    type="button"
                    onClick={toggleMute}
                    title={isMuted ? 'Aktifkan Suara (Unmute)' : 'Bisukan Suara (Mute)'}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition ${isMuted ? 'bg-red-500/80 text-white' : 'bg-white/10 hover:bg-white/20 text-amber-200'}`}
                >
                    <span className="material-icons text-base">
                        {isMuted ? 'volume_off' : 'volume_up'}
                    </span>
                </button>
            </div>
        </>
    );
};

export default InvitationAudioPlayer;
