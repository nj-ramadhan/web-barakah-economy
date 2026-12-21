import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Resolves a CSS selector or custom `:text("...")` selector (or array of fallback selectors)
 * to the first visible DOM element with non-zero dimensions.
 */
export const resolveTargetElement = (target) => {
  if (!target || typeof document === 'undefined') return null;

  const candidates = Array.isArray(target) ? target : [target];

  for (const rawSelector of candidates) {
    if (!rawSelector || typeof rawSelector !== 'string') continue;

    // Split comma-separated selectors carefully (respecting quotes)
    const parts = rawSelector.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map((s) => s.trim());

    for (const selector of parts) {
      try {
        const textMatch = selector.match(/^(.*?):text\("([^"]+)"\)(.*)$/i);
        if (textMatch) {
          const baseSel = (textMatch[1] || '*').trim() || '*';
          const needle = textMatch[2].toLowerCase();
          const nodes = document.querySelectorAll(baseSel);
          for (const node of nodes) {
            if (node.closest('[data-tutorial-overlay="true"]')) continue;
            const txt = (node.textContent || '').toLowerCase().trim();
            if (!txt.includes(needle)) continue;
            const rect = node.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              return node;
            }
          }
        } else {
          const nodes = document.querySelectorAll(selector);
          for (const node of nodes) {
            if (node.closest('[data-tutorial-overlay="true"]')) continue;
            const rect = node.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              return node;
            }
          }
        }
      } catch {
        // Ignore invalid selector and continue to next fallback
      }
    }
  }

  return null;
};

const GameTutorialOverlay = ({
  isOpen,
  steps = [],
  onComplete,
  onSkip,
  tutorialTitle = 'Panduan Fitur',
}) => {
  const navigate = useNavigate();
  const cardRef = useRef(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [targetRect, setTargetRect] = useState(null);
  const [activeSteps, setActiveSteps] = useState([]);
  const [cardSize, setCardSize] = useState({ width: 340, height: 220 });
  const [stepVisible, setStepVisible] = useState(true);

  // Compute active steps (re-runs when DOM settles after async data fetches)
  const computeActiveSteps = useCallback(() => {
    if (!isOpen) {
      setActiveSteps([]);
      return;
    }

    const filtered = steps.filter((step) => {
      if (!step.target) return true;
      const el = resolveTargetElement(step.target);
      if (el) return true;
      return !step.optional;
    });

    setActiveSteps(filtered);
  }, [isOpen, steps]);

  useEffect(() => {
    if (!isOpen) {
      setActiveSteps([]);
      return;
    }

    setCurrentIndex(0);
    computeActiveSteps();

    // Re-check a few times while async page data (API calls) finishes rendering
    const t1 = setTimeout(computeActiveSteps, 450);
    const t2 = setTimeout(computeActiveSteps, 1100);
    const t3 = setTimeout(computeActiveSteps, 2000);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [isOpen, steps, computeActiveSteps]);

  const safeIndex = activeSteps.length > 0 ? Math.min(currentIndex, activeSteps.length - 1) : 0;
  const currentStep = activeSteps[safeIndex] || null;

  // Measure actual card dimensions so it NEVER overflows or clips text
  useEffect(() => {
    if (!isOpen || !cardRef.current) return;
    const measure = () => {
      if (!cardRef.current) return;
      const r = cardRef.current.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setCardSize({ width: r.width, height: r.height });
      }
    };
    measure();
    const raf = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(raf);
  }, [isOpen, safeIndex, currentStep, activeSteps.length]);

  const updateTargetRect = useCallback(() => {
    if (!isOpen || !currentStep || !currentStep.target) {
      setTargetRect(null);
      return;
    }

    const el = resolveTargetElement(currentStep.target);
    if (!el) {
      setTargetRect(null);
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      setTargetRect(null);
      return;
    }

    const isFixedChrome = Boolean(el.closest('header, nav'));
    const padding = 6;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isMobile = vw < 1024;
    const safeTop = isFixedChrome ? 6 : isMobile ? 76 : 86;
    const safeBottom = isFixedChrome ? vh - 6 : isMobile ? vh - 80 : vh - 12;

    // Clamp spotlight inside the safe visible band so it never collides with fixed topbar / bottom navbar
    const clampedTop = Math.max(safeTop, Math.min(safeBottom - 24, rect.top - padding));
    const clampedLeft = Math.max(6, Math.min(vw - 24, rect.left - padding));
    const maxW = Math.max(24, vw - clampedLeft - 6);
    const maxH = Math.max(24, safeBottom - clampedTop);

    setTargetRect({
      top: clampedTop,
      left: clampedLeft,
      width: Math.min(maxW, rect.width + padding * 2),
      height: Math.min(maxH, rect.height + padding * 2),
      rawTop: rect.top,
      rawBottom: rect.bottom,
      rawCenterX: rect.left + rect.width / 2,
      isFixedChrome,
    });
  }, [isOpen, currentStep]);

  // Trigger smooth fade transition on step change & scroll target cleanly between topbar and navbar
  useEffect(() => {
    if (!isOpen || !currentStep) return;

    setStepVisible(false);
    const fadeTimer = requestAnimationFrame(() => {
      setStepVisible(true);
    });

    if (currentStep.target) {
      const el = resolveTargetElement(currentStep.target);
      if (el) {
        const isFixedChrome = Boolean(el.closest('header, nav'));
        if (!isFixedChrome) {
          const rect = el.getBoundingClientRect();
          const vh = window.innerHeight;
          const isMobile = window.innerWidth < 1024;
          const safeTop = isMobile ? 88 : 100;
          const safeBottom = isMobile ? vh - 92 : vh - 32;
          const safeCenter = safeTop + (safeBottom - safeTop) / 2;
          const targetCenter = rect.top + rect.height / 2;
          const scrollDelta = targetCenter - safeCenter;
          const desiredTop = Math.max(0, window.scrollY + scrollDelta);
          window.scrollTo({ top: desiredTop, behavior: 'smooth' });
        }
      }
    }

    // Track spotlight smoothly during & after smooth scrolling
    let rafId = null;
    const start = performance.now();
    const track = () => {
      updateTargetRect();
      if (performance.now() - start < 850) {
        rafId = requestAnimationFrame(track);
      }
    };
    track();

    window.addEventListener('resize', updateTargetRect);
    window.addEventListener('scroll', updateTargetRect, true);

    return () => {
      cancelAnimationFrame(fadeTimer);
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateTargetRect);
      window.removeEventListener('scroll', updateTargetRect, true);
    };
  }, [isOpen, currentStep, safeIndex, updateTargetRect]);

  if (!isOpen || activeSteps.length === 0 || !currentStep) return null;

  const isLast = safeIndex === activeSteps.length - 1;

  const handleNext = () => {
    if (isLast) {
      if (onComplete) onComplete();
    } else {
      setCurrentIndex((prev) => Math.min(activeSteps.length - 1, prev + 1));
    }
  };

  const handlePrev = () => {
    if (safeIndex > 0) {
      setCurrentIndex((prev) => Math.max(0, prev - 1));
    }
  };

  const handleSkip = () => {
    if (onSkip) onSkip();
    else if (onComplete) onComplete();
  };

  const handleCta = () => {
    if (currentStep.ctaRoute) {
      if (onComplete) onComplete();
      navigate(currentStep.ctaRoute);
    }
  };

  // Safe, never-clipped positioning using measured card height & clearing fixed topbar/navbar
  const getCardLayout = () => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 760;
    const isMobile = vw < 1024;
    const safeTopEdge = isMobile ? 76 : 86;
    const safeBottomEdge = isMobile ? 80 : 14;
    const margin = 12;
    const gap = 14;
    const cardWidth = Math.min(360, vw - margin * 2);
    const maxCardHeight = Math.max(180, vh - safeTopEdge - safeBottomEdge - margin);
    const estHeight = Math.min(cardSize.height || 220, maxCardHeight);

    if (!targetRect) {
      return {
        placement: 'center',
        style: {
          top: '50%',
          left: '50%',
          width: `${cardWidth}px`,
          maxHeight: `${maxCardHeight}px`,
          transform: 'translate(-50%, -50%)',
        },
        arrowLeft: null,
      };
    }

    const spaceBelow = vh - safeBottomEdge - (targetRect.top + targetRect.height) - gap;
    const spaceAbove = targetRect.top - safeTopEdge - gap;

    let left = targetRect.left + targetRect.width / 2 - cardWidth / 2;
    left = Math.max(margin, Math.min(left, vw - cardWidth - margin));

    const arrowLeft = Math.max(24, Math.min(cardWidth - 24, (targetRect.rawCenterX ?? targetRect.left + targetRect.width / 2) - left));

    let top;
    let placement;

    if (spaceBelow >= estHeight) {
      placement = 'below';
      top = targetRect.top + targetRect.height + gap;
    } else if (spaceAbove >= estHeight) {
      placement = 'above';
      top = targetRect.top - estHeight - gap;
    } else {
      if (spaceBelow >= spaceAbove) {
        placement = 'bottom-pinned';
        top = vh - safeBottomEdge - estHeight;
      } else {
        placement = 'top-pinned';
        top = safeTopEdge + 6;
      }
    }

    // Final hard clamp inside safe band so topbar & bottom navbar NEVER get covered
    top = Math.max(safeTopEdge, Math.min(top, Math.max(safeTopEdge, vh - safeBottomEdge - estHeight)));

    return {
      placement,
      style: {
        top: `${top}px`,
        left: `${left}px`,
        width: `${cardWidth}px`,
        maxHeight: `${maxCardHeight}px`,
        transform: 'translate(0, 0)',
      },
      arrowLeft,
    };
  };

  const { placement, style: cardStyle, arrowLeft } = getCardLayout();

  const isMobileScreen = typeof window !== 'undefined' ? window.innerWidth < 1024 : true;
  const badgeMinTop = targetRect?.isFixedChrome ? 8 : isMobileScreen ? 80 : 90;
  const badgeMaxTop = typeof window !== 'undefined' ? window.innerHeight - (isMobileScreen ? 112 : 44) : 640;

  const badgeTop = targetRect
    ? targetRect.top - 34 >= badgeMinTop
      ? targetRect.top - 34
      : Math.min(badgeMaxTop, targetRect.top + targetRect.height + 8)
    : 0;

  const badgeLeft = targetRect
    ? Math.min(window.innerWidth - 118, Math.max(10, targetRect.left + 8))
    : 0;

  const safeTitle = currentStep.title || tutorialTitle || 'Panduan Fitur';
  const safeDescription =
    currentStep.description || 'Ikuti sorotan ini untuk memahami fungsi tombol dan informasi di halaman ini.';

  return (
    <div data-tutorial-overlay="true" className="fixed inset-0 z-[10050] pointer-events-auto">
      {/* Dark backdrop when no target element */}
      {!targetRect && (
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-[2px] transition-opacity duration-300"
          onClick={handleSkip}
        />
      )}

      {/* Smooth Morphing Spotlight Cutout */}
      {targetRect && (
        <>
          <div
            className="fixed rounded-2xl pointer-events-none border-2 border-emerald-400"
            style={{
              top: targetRect.top,
              left: targetRect.left,
              width: targetRect.width,
              height: targetRect.height,
              boxShadow:
                '0 0 0 9999px rgba(0, 0, 0, 0.72), 0 0 28px 5px rgba(52, 211, 153, 0.65)',
              transition:
                'top 420ms cubic-bezier(0.22, 1, 0.36, 1), left 420ms cubic-bezier(0.22, 1, 0.36, 1), width 420ms cubic-bezier(0.22, 1, 0.36, 1), height 420ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />

          {/* Smooth Floating Pointer Badge */}
          <div
            className="fixed z-[10052] pointer-events-none flex items-center gap-1 bg-amber-400 text-gray-900 px-2.5 py-1 rounded-full text-[11px] font-black shadow-lg"
            style={{
              top: badgeTop,
              left: badgeLeft,
              transition:
                'top 420ms cubic-bezier(0.22, 1, 0.36, 1), left 420ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <span className="material-icons text-sm animate-bounce">touch_app</span>
            <span>Lihat sini</span>
          </div>
        </>
      )}

      {/* Game Dialog Card (Always Clamped & Scrollable if Needed) */}
      <div
        ref={cardRef}
        className="fixed z-[10053] bg-white rounded-3xl shadow-2xl border-2 border-emerald-500/35 p-4 sm:p-5 overflow-y-auto"
        style={{
          ...cardStyle,
          transition:
            'top 420ms cubic-bezier(0.22, 1, 0.36, 1), left 420ms cubic-bezier(0.22, 1, 0.36, 1), transform 350ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Directional Pointer Arrow */}
        {targetRect && placement === 'below' && arrowLeft !== null && (
          <div
            className="absolute -top-2 w-3.5 h-3.5 bg-white border-t-2 border-l-2 border-emerald-500/35 rotate-45 pointer-events-none"
            style={{ left: `${arrowLeft - 7}px` }}
          />
        )}
        {targetRect && placement === 'above' && arrowLeft !== null && (
          <div
            className="absolute -bottom-2 w-3.5 h-3.5 bg-white border-b-2 border-r-2 border-emerald-500/35 rotate-45 pointer-events-none"
            style={{ left: `${arrowLeft - 7}px` }}
          />
        )}

        {/* Top bar */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider truncate">
            <span className="material-icons text-xs shrink-0">sports_esports</span>
            <span className="truncate">{tutorialTitle}</span>
          </span>
          <span className="text-[11px] font-bold text-gray-400 shrink-0">
            {safeIndex + 1} / {activeSteps.length}
          </span>
        </div>

        {/* Step Content with Smooth Fade Transition */}
        <div
          className="flex items-start gap-3 mb-4 transition-all duration-300 ease-out"
          style={{
            opacity: stepVisible ? 1 : 0,
            transform: stepVisible ? 'translateY(0)' : 'translateY(6px)',
          }}
        >
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-green-700 text-white flex items-center justify-center shrink-0 shadow-md">
            <span className="material-icons text-xl">{currentStep.icon || 'lightbulb'}</span>
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-black text-gray-900 text-sm leading-snug mb-1 break-words">
              {safeTitle}
            </h4>
            <p className="text-xs text-gray-600 leading-relaxed break-words">
              {safeDescription}
            </p>
          </div>
        </div>

        {/* Progress Dots */}
        <div className="flex items-center gap-1 mb-4">
          {activeSteps.map((s, idx) => (
            <div
              key={s.id || idx}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === safeIndex
                  ? 'flex-1 bg-emerald-600'
                  : idx < safeIndex
                  ? 'w-3 bg-emerald-300'
                  : 'w-2 bg-gray-200'
              }`}
            />
          ))}
        </div>

        {currentStep.ctaLabel && (
          <button
            type="button"
            onClick={handleCta}
            className="w-full mb-3 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-green-700 hover:from-emerald-700 hover:to-green-800 text-white text-xs font-black shadow-md flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
          >
            <span>{currentStep.ctaLabel}</span>
            <span className="material-icons text-sm">arrow_forward</span>
          </button>
        )}

        {/* Controls */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-100">
          <button
            type="button"
            onClick={handleSkip}
            className="px-3 py-1.5 rounded-xl text-xs font-bold text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition active:scale-95"
          >
            Lewati
          </button>

          <div className="flex items-center gap-2">
            {safeIndex > 0 && (
              <button
                type="button"
                onClick={handlePrev}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-gray-100 text-gray-700 hover:bg-gray-200 transition active:scale-95"
              >
                Kembali
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="px-4 py-1.5 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition active:scale-95"
            >
              {isLast ? 'Selesai' : 'Lanjut'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GameTutorialOverlay;
