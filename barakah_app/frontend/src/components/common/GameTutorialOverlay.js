import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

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

  // Filter steps: skip optional steps whose target element does not exist in DOM
  const activeSteps = useMemo(() => {
    if (!isOpen) return [];
    return steps.filter((step) => {
      if (!step.target) return true;
      const el = document.querySelector(step.target);
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) return true;
      }
      return !step.optional;
    });
  }, [isOpen, steps]);

  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(0);
    }
  }, [isOpen, steps]);

  const currentStep = activeSteps[currentIndex] || null;

  const updateTargetRect = useCallback(() => {
    if (!isOpen || !currentStep || !currentStep.target) {
      setTargetRect(null);
      return;
    }

    const el = document.querySelector(currentStep.target);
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
      width: rect.width + padding * 2,
      height: rect.height + padding * 2,
      rawTop: rect.top,
      rawBottom: rect.bottom,
    });
  }, [isOpen, currentStep]);

  useEffect(() => {
    if (!isOpen || !currentStep) return;

    if (currentStep.target) {
      const el = document.querySelector(currentStep.target);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }
    }

    const timer = setTimeout(updateTargetRect, 260);
    window.addEventListener('resize', updateTargetRect);
    window.addEventListener('scroll', updateTargetRect, true);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updateTargetRect);
      window.removeEventListener('scroll', updateTargetRect, true);
    };
  }, [isOpen, currentStep, currentIndex, updateTargetRect]);

  if (!isOpen || activeSteps.length === 0 || !currentStep) return null;

  const isLast = currentIndex === activeSteps.length - 1;

  const handleNext = () => {
    if (isLast) {
      if (onComplete) onComplete();
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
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

  // Determine card position (above or below spotlight, or centered if no target)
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

    if (spaceBelow >= 240 || spaceBelow >= spaceAbove) {
      const top = Math.min(targetRect.top + targetRect.height + 16, vh - 250);
      return { top: `${Math.max(12, top)}px`, left: `${left}px`, width: `${cardWidth}px` };
    } else {
      const bottom = vh - targetRect.top + 16;
      return { bottom: `${Math.max(12, bottom)}px`, left: `${left}px`, width: `${cardWidth}px` };
    }
  };

  return (
    <div className="fixed inset-0 z-[10050] pointer-events-auto">
      {/* Dark backdrop when centered (no target) */}
      {!targetRect && (
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-[2px] transition-opacity"
          onClick={handleSkip}
        />
      )}

      {/* Spotlight cutout around target */}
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
              top: Math.max(8, targetRect.top - 32),
              left: Math.min(window.innerWidth - 110, Math.max(8, targetRect.left + 8)),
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
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
              <span className="material-icons text-xs">sports_esports</span>
              {tutorialTitle}
            </span>
          </div>
          <span className="text-[11px] font-bold text-gray-400">
            {currentIndex + 1} / {activeSteps.length}
          </span>
        </div>

        {/* Step Content */}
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

        {/* Progress dots */}
        <div className="flex items-center gap-1 mb-4">
          {activeSteps.map((s, idx) => (
            <div
              key={s.id || idx}
              className={`h-1.5 rounded-full transition-all ${
                idx === currentIndex
                  ? 'flex-1 bg-emerald-600'
                  : idx < currentIndex
                  ? 'w-3 bg-emerald-300'
                  : 'w-2 bg-gray-200'
              }`}
            />
          ))}
        </div>

        {/* Optional Video Button for Admin */}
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

        {/* Optional CTA Button */}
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

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-100">
          <button
            type="button"
            onClick={handleSkip}
            className="px-3 py-1.5 rounded-xl text-xs font-bold text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition"
          >
            Lewati
          </button>

          <div className="flex items-center gap-2">
            {currentIndex > 0 && (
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
