import React, { useState, useEffect, useCallback } from 'react';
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
  onOpenVideo,
  tutorialTitle = 'Panduan Fitur',
}) => {
  const navigate = useNavigate();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [targetRect, setTargetRect] = useState(null);
  const [activeSteps, setActiveSteps] = useState([]);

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
    const t1 = setTimeout(computeActiveSteps, 500);
    const t2 = setTimeout(computeActiveSteps, 1200);
    const t3 = setTimeout(computeActiveSteps, 2200);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [isOpen, steps, computeActiveSteps]);

  const currentStep = activeSteps[currentIndex] || activeSteps[0] || null;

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

    const padding = 6;
    setTargetRect({
      top: Math.max(4, rect.top - padding),
      left: Math.max(4, rect.left - padding),
      width: Math.min(window.innerWidth - 8, rect.width + padding * 2),
      height: rect.height + padding * 2,
      rawTop: rect.top,
      rawBottom: rect.bottom,
    });
  }, [isOpen, currentStep]);

  useEffect(() => {
    if (!isOpen || !currentStep) return;

    if (currentStep.target) {
      const el = resolveTargetElement(currentStep.target);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }
    }

    const timer = setTimeout(updateTargetRect, 280);
    const timer2 = setTimeout(updateTargetRect, 650);
    window.addEventListener('resize', updateTargetRect);
    window.addEventListener('scroll', updateTargetRect, true);

    return () => {
      clearTimeout(timer);
      clearTimeout(timer2);
      window.removeEventListener('resize', updateTargetRect);
      window.removeEventListener('scroll', updateTargetRect, true);
    };
  }, [isOpen, currentStep, currentIndex, updateTargetRect]);

  if (!isOpen || activeSteps.length === 0 || !currentStep) return null;

  const safeIndex = Math.min(currentIndex, activeSteps.length - 1);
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

  // Position card smartly above or below spotlight so it never hides the highlighted element
  const getCardStyle = () => {
    if (!targetRect) {
      return {
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
      };
    }

    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const spaceBelow = vh - (targetRect.top + targetRect.height);
    const spaceAbove = targetRect.top;
    const cardWidth = Math.min(360, vw - 24);

    let left = targetRect.left + targetRect.width / 2 - cardWidth / 2;
    left = Math.max(12, Math.min(left, vw - cardWidth - 12));

    if (spaceBelow >= 230 || spaceBelow >= spaceAbove) {
      const top = Math.min(targetRect.top + targetRect.height + 16, vh - 245);
      return { top: `${Math.max(12, top)}px`, left: `${left}px`, width: `${cardWidth}px` };
    } else {
      const bottom = vh - targetRect.top + 16;
      return { bottom: `${Math.max(12, bottom)}px`, left: `${left}px`, width: `${cardWidth}px` };
    }
  };

  const badgeTop = targetRect
    ? targetRect.top > 44
      ? targetRect.top - 34
      : Math.min(window.innerHeight - 40, targetRect.top + targetRect.height + 8)
    : 0;

  return (
    <div data-tutorial-overlay="true" className="fixed inset-0 z-[10050] pointer-events-auto">
      {/* Dark backdrop when no target element */}
      {!targetRect && (
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-[2px] transition-opacity"
          onClick={handleSkip}
        />
      )}

      {/* Spotlight cutout around real UI element */}
      {targetRect && (
        <>
          <div
            className="fixed rounded-2xl pointer-events-none transition-all duration-300 ease-out border-2 border-emerald-400"
            style={{
              top: targetRect.top,
              left: targetRect.left,
              width: targetRect.width,
              height: targetRect.height,
              boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.74), 0 0 24px 4px rgba(52, 211, 153, 0.65)',
            }}
          />
          {/* Animated Game Pointer Hand */}
          <div
            className="fixed z-[10052] pointer-events-none animate-bounce flex items-center gap-1 bg-amber-400 text-gray-900 px-2.5 py-1 rounded-full text-[11px] font-black shadow-lg"
            style={{
              top: badgeTop,
              left: Math.min(window.innerWidth - 115, Math.max(8, targetRect.left + 8)),
            }}
          >
            <span className="material-icons text-sm">touch_app</span>
            <span>Lihat sini</span>
          </div>
        </>
      )}

      {/* Game Dialog Card */}
      <div
        className="fixed z-[10053] w-[calc(100vw-24px)] max-w-[360px] bg-white rounded-3xl shadow-2xl border-2 border-emerald-500/30 p-5 animate-scale-up"
        style={getCardStyle()}
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
              <span className="material-icons text-xs">sports_esports</span>
              {tutorialTitle}
            </span>
          </div>
          <span className="text-[11px] font-bold text-gray-400">
            {safeIndex + 1} / {activeSteps.length}
          </span>
        </div>

        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-green-700 text-white flex items-center justify-center shrink-0 shadow-md">
            <span className="material-icons text-xl">{currentStep.icon || 'lightbulb'}</span>
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-black text-gray-900 text-sm leading-snug mb-1">
              {currentStep.title}
            </h4>
            <p className="text-xs text-gray-600 leading-relaxed">
              {currentStep.description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 mb-4">
          {activeSteps.map((s, idx) => (
            <div
              key={s.id || idx}
              className={`h-1.5 rounded-full transition-all ${
                idx === safeIndex
                  ? 'flex-1 bg-emerald-600'
                  : idx < safeIndex
                  ? 'w-3 bg-emerald-300'
                  : 'w-2 bg-gray-200'
              }`}
            />
          ))}
        </div>

        {onOpenVideo && (
          <button
            type="button"
            onClick={onOpenVideo}
            className="w-full mb-3 py-2 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center gap-1.5 transition"
          >
            <span className="material-icons text-sm">ondemand_video</span>
            Tonton Video Tutorial Fitur Ini
          </button>
        )}

        {currentStep.ctaLabel && (
          <button
            type="button"
            onClick={handleCta}
            className="w-full mb-3 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-green-700 hover:from-emerald-700 hover:to-green-800 text-white text-xs font-black shadow-md flex items-center justify-center gap-1.5 transition"
          >
            <span>{currentStep.ctaLabel}</span>
            <span className="material-icons text-sm">arrow_forward</span>
          </button>
        )}

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-100">
          <button
            type="button"
            onClick={handleSkip}
            className="px-3 py-1.5 rounded-xl text-xs font-bold text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition"
          >
            Lewati
          </button>

          <div className="flex items-center gap-2">
            {safeIndex > 0 && (
              <button
                type="button"
                onClick={handlePrev}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-gray-100 text-gray-700 hover:bg-gray-200 transition"
              >
                Kembali
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="px-4 py-1.5 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition"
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
