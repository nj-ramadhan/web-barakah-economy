import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import GameTutorialOverlay from './GameTutorialOverlay';
import {
  getCurrentUser,
  isAdminUser,
  ONBOARDING_STEPS,
  getDashboardTourSteps,
  getTutorialForRoute,
} from '../../data/tutorialConfigs';

const IGNORED_PREFIXES = [
  '/login',
  '/register',
  '/lupa-password',
  '/reset-password',
  '/widget',
  '/undangan',
  '/kirim-undangan',
  '/security',
];

const BACK_BUTTON_EXCLUDED = [
  '/',
  '/login',
  '/register',
  '/lupa-password',
  '/reset-password',
  '/widget',
  '/undangan',
  '/kirim-undangan',
  '/security',
];

const PageTutorialManager = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [tourOpen, setTourOpen] = useState(false);
  const [tourSteps, setTourSteps] = useState([]);
  const [tourTitle, setTourTitle] = useState('Panduan Fitur');
  const [activeTourKey, setActiveTourKey] = useState(null);
  const [hasPageTutorial, setHasPageTutorial] = useState(false);

  const user = getCurrentUser();
  const userId = user?.id || user?.username || 'guest';

  const markTourDone = useCallback(
    (key) => {
      if (!key) return;
      if (key === 'onboarding') {
        localStorage.removeItem('bae_onboarding_pending');
        localStorage.setItem(`bae_onboarding_done_${userId}`, 'true');
      } else {
        localStorage.setItem(`bae_tour_done_${key}_${userId}`, 'true');
      }
    },
    [userId]
  );

  const startCurrentPageTutorial = useCallback(
    (force = false) => {
      const pathname = location.pathname;
      const currentUser = getCurrentUser();
      if (!currentUser) {
        setHasPageTutorial(false);
        return;
      }

      if (IGNORED_PREFIXES.some((p) => pathname.startsWith(p))) {
        setHasPageTutorial(false);
        setTourOpen(false);
        return;
      }

      // 1. Post-registration onboarding check (when not on /profile/edit or /dashboard)
      const onboardingPending =
        localStorage.getItem('bae_onboarding_pending') === 'true' ||
        sessionStorage.getItem('just_registered') === 'true';
      const onboardingDone =
        localStorage.getItem(`bae_onboarding_done_${userId}`) === 'true';

      if (
        !force &&
        onboardingPending &&
        !onboardingDone &&
        pathname !== '/profile/edit' &&
        !pathname.startsWith('/dashboard')
      ) {
        setHasPageTutorial(true);
        setTourTitle('Mulai Perjalanan');
        setTourSteps(ONBOARDING_STEPS);
        setActiveTourKey('onboarding');
        setTourOpen(true);
        return;
      }

      // 2. Dashboard main page
      if (pathname === '/dashboard') {
        setHasPageTutorial(true);
        const doneKey = `bae_tour_done_dashboard_${userId}`;
        if (force || !localStorage.getItem(doneKey)) {
          setTourTitle('Panduan Dashboard');
          setTourSteps(getDashboardTourSteps(currentUser));
          setActiveTourKey('dashboard');
          setTourOpen(true);
        }
        return;
      }

      // 3. Per-menu & per-feature tutorials (with strict role guard)
      const cfg = getTutorialForRoute(pathname, currentUser);
      if (!cfg) {
        setHasPageTutorial(false);
        if (force) setTourOpen(false);
        return;
      }

      if (cfg.adminOnly && !isAdminUser(currentUser)) {
        setHasPageTutorial(false);
        setTourOpen(false);
        return;
      }

      setHasPageTutorial(true);
      const doneKey = `bae_tour_done_${cfg.id}_${userId}`;
      if (force || !localStorage.getItem(doneKey)) {
        setTourTitle(cfg.title);
        setTourSteps(cfg.steps || []);
        setActiveTourKey(cfg.id);
        setTourOpen(true);
      }
    },
    [location.pathname, userId]
  );

  // Auto-trigger on route change
  useEffect(() => {
    setTourOpen(false);
    const timer = setTimeout(() => {
      startCurrentPageTutorial(false);
    }, 800);
    return () => clearTimeout(timer);
  }, [location.pathname, startCurrentPageTutorial]);

  // Listen to manual replay event
  useEffect(() => {
    const onStartTutorial = () => startCurrentPageTutorial(true);

    window.addEventListener('bae:start-tutorial', onStartTutorial);
    return () => {
      window.removeEventListener('bae:start-tutorial', onStartTutorial);
    };
  }, [startCurrentPageTutorial]);

  const handleCloseTour = () => {
    markTourDone(activeTourKey);
    setTourOpen(false);
  };

  // Show compact (? help) button on pages with a tutorial (Dashboard has its own inline button)
  const showFloatingReplay =
    user &&
    hasPageTutorial &&
    location.pathname !== '/dashboard' &&
    !tourOpen;

  const showBackButton =
    !tourOpen &&
    !BACK_BUTTON_EXCLUDED.some((p) =>
      p === '/' ? location.pathname === '/' : location.pathname.startsWith(p)
    );

  const showSubBar = showBackButton || showFloatingReplay;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.body.classList.toggle('bae-has-subbar', Boolean(showSubBar));
    document.body.classList.toggle('bae-has-back-button', Boolean(showBackButton));
    return () => {
      document.body.classList.remove('bae-has-subbar');
      document.body.classList.remove('bae-has-back-button');
    };
  }, [showSubBar, showBackButton]);

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else if (location.pathname.startsWith('/dashboard/')) {
      navigate('/dashboard');
    } else {
      navigate('/');
    }
  };

  return (
    <>
      <GameTutorialOverlay
        isOpen={tourOpen}
        steps={tourSteps}
        tutorialTitle={tourTitle}
        onComplete={handleCloseTour}
        onSkip={handleCloseTour}
      />

      {showSubBar && (
        <div
          className="fixed left-0 right-0 z-[950] pointer-events-none px-3 lg:px-6 top-[74px] lg:top-[82px]"
          style={{ marginTop: 'env(safe-area-inset-top, 0px)' }}
        >
          <div className="max-w-md lg:max-w-7xl mx-auto flex items-center justify-between gap-2">
            {/* Left: Back Button */}
            <div className="pointer-events-auto">
              {showBackButton && (
                <button
                  type="button"
                  onClick={handleBack}
                  title="Kembali ke halaman sebelumnya"
                  className="h-7 px-2.5 rounded-full bg-white/95 hover:bg-gray-100 text-gray-700 border border-gray-200/90 text-[11px] font-bold shadow-md backdrop-blur-sm flex items-center gap-1 transition active:scale-95"
                >
                  <span className="material-icons text-[14px]">arrow_back</span>
                  <span>Kembali</span>
                </button>
              )}
            </div>

            {/* Right: (? help) */}
            <div className="pointer-events-auto flex items-center gap-1.5">
              {showFloatingReplay && (
                <button
                  type="button"
                  onClick={() => startCurrentPageTutorial(true)}
                  title="Bantuan & Tutorial Halaman Ini"
                  className="h-7 px-2.5 rounded-full bg-emerald-700/95 hover:bg-emerald-800 text-white text-[11px] font-bold shadow-md backdrop-blur-sm flex items-center gap-1 transition active:scale-95"
                >
                  <span>(? help)</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default PageTutorialManager;
