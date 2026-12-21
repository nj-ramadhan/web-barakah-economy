import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ADMIN_VIDEO_TUTORIALS } from '../../data/tutorialConfigs';

const AdminVideoTutorialModal = ({ isOpen, onClose, initialTutorialId = null }) => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [selectedTutorial, setSelectedTutorial] = useState(null);

  // Built-in interactive walkthrough player state
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(ADMIN_VIDEO_TUTORIALS.map((t) => t.category)));
    return ['Semua', ...cats];
  }, []);

  const filteredTutorials = useMemo(() => {
    return ADMIN_VIDEO_TUTORIALS.filter((item) => {
      const matchCat = selectedCategory === 'Semua' || item.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [selectedCategory, searchQuery]);

  useEffect(() => {
    if (!isOpen) return;
    if (initialTutorialId) {
      const found = ADMIN_VIDEO_TUTORIALS.find((t) => t.id === initialTutorialId);
      if (found) {
        setSelectedTutorial(found);
        setActiveStepIdx(0);
        setIsPlaying(true);
        return;
      }
    }
    if (!selectedTutorial && ADMIN_VIDEO_TUTORIALS.length > 0) {
      setSelectedTutorial(ADMIN_VIDEO_TUTORIALS[0]);
      setActiveStepIdx(0);
    }
  }, [isOpen, initialTutorialId, selectedTutorial]);

  useEffect(() => {
    if (!isOpen || !isPlaying || !selectedTutorial || selectedTutorial.videoUrl) return;
    const total = selectedTutorial.steps?.length || 1;
    const timer = setInterval(() => {
      setActiveStepIdx((prev) => {
        if (prev >= total - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 3500);
    return () => clearInterval(timer);
  }, [isOpen, isPlaying, selectedTutorial]);

  if (!isOpen) return null;

  const handleSelectTutorial = (item) => {
    setSelectedTutorial(item);
    setActiveStepIdx(0);
    setIsPlaying(true);
  };

  const handleOpenMenuAndTour = (item) => {
    onClose();
    navigate(item.route);
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('bae:start-tutorial'));
    }, 450);
  };

  return (
    <div className="fixed inset-0 z-[10060] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 md:p-6">
      <div className="bg-white w-full max-w-5xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-800 to-green-700 text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center">
              <span className="material-icons text-2xl">ondemand_video</span>
            </div>
            <div>
              <h2 className="font-black text-base md:text-lg leading-tight">
                Pusat Video Tutorial Admin
              </h2>
              <p className="text-[11px] text-emerald-100">
                Panduan lengkap per fitur &amp; per menu ({ADMIN_VIDEO_TUTORIALS.length} Modul)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition"
          >
            <span className="material-icons text-lg">close</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
          {/* Left Sidebar: Catalog */}
          <div className="w-full md:w-80 border-b md:border-b-0 md:border-r border-gray-100 flex flex-col bg-gray-50/70 max-h-[38vh] md:max-h-full">
            <div className="p-3 space-y-2 border-b border-gray-100 bg-white">
              <div className="relative">
                <span className="material-icons text-gray-400 text-base absolute left-3 top-1/2 -translate-y-1/2">
                  search
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari fitur atau menu admin..."
                  className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap transition ${
                      selectedCategory === cat
                        ? 'bg-emerald-700 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {cat.replace('Admin ', '')}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
              {filteredTutorials.length === 0 ? (
                <div className="text-center py-8 text-gray-400 text-xs">
                  Tutorial tidak ditemukan.
                </div>
              ) : (
                filteredTutorials.map((item) => {
                  const active = selectedTutorial?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectTutorial(item)}
                      className={`w-full text-left p-2.5 rounded-2xl border transition flex items-center gap-3 ${
                        active
                          ? 'bg-emerald-50 border-emerald-400 shadow-sm'
                          : 'bg-white border-gray-100 hover:border-gray-200'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          active
                            ? 'bg-emerald-600 text-white'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        <span className="material-icons text-lg">{item.icon}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-gray-800 truncate">
                          {item.title}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] text-gray-400 truncate">
                            {item.category}
                          </span>
                          <span className="text-[10px] font-bold text-emerald-700">
                            • {item.duration}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Panel: Video Player & Steps */}
          <div className="flex-1 overflow-y-auto p-4 md:p-6 bg-white">
            {selectedTutorial && (
              <div className="space-y-5">
                {/* Video / Interactive Walkthrough Stage */}
                <div className="rounded-2xl overflow-hidden bg-gray-900 text-white shadow-lg border border-gray-800">
                  {selectedTutorial.videoUrl ? (
                    <div className="aspect-video w-full">
                      {selectedTutorial.videoUrl.includes('youtube.com') ||
                      selectedTutorial.videoUrl.includes('youtu.be') ? (
                        <iframe
                          src={selectedTutorial.videoUrl}
                          title={selectedTutorial.title}
                          className="w-full h-full"
                          allowFullScreen
                        />
                      ) : (
                        <video
                          src={selectedTutorial.videoUrl}
                          controls
                          className="w-full h-full object-contain"
                        />
                      )}
                    </div>
                  ) : (
                    <div className="aspect-video w-full flex flex-col justify-between p-5 md:p-7 bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 relative">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                          <span className="material-icons text-xs">play_circle</span>
                          Video Panduan Interaktif
                        </span>
                        <span className="text-xs font-mono text-gray-300">
                          Step {activeStepIdx + 1} / {selectedTutorial.steps.length}
                        </span>
                      </div>

                      <div className="my-auto text-center max-w-lg mx-auto py-3">
                        <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center">
                          <span className="material-icons text-3xl text-emerald-300">
                            {selectedTutorial.icon}
                          </span>
                        </div>
                        <h3 className="text-sm md:text-base font-black text-white mb-2">
                          {selectedTutorial.title} — Langkah {activeStepIdx + 1}
                        </h3>
                        <p className="text-xs md:text-sm text-gray-200 leading-relaxed">
                          {selectedTutorial.steps[activeStepIdx]}
                        </p>
                      </div>

                      {/* Player Controls */}
                      <div className="space-y-2">
                        <div className="w-full bg-white/15 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-emerald-400 h-full transition-all duration-300"
                            style={{
                              width: `${
                                ((activeStepIdx + 1) / selectedTutorial.steps.length) * 100
                              }%`,
                            }}
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setIsPlaying((p) => !p)}
                              className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 transition"
                            >
                              <span className="material-icons text-sm">
                                {isPlaying ? 'pause' : 'play_arrow'}
                              </span>
                              {isPlaying ? 'Jeda' : 'Putar'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setActiveStepIdx((p) => Math.max(0, p - 1))
                              }
                              disabled={activeStepIdx === 0}
                              className="p-1 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40"
                            >
                              <span className="material-icons text-sm">skip_previous</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setActiveStepIdx((p) =>
                                  Math.min(selectedTutorial.steps.length - 1, p + 1)
                                )
                              }
                              disabled={
                                activeStepIdx === selectedTutorial.steps.length - 1
                              }
                              className="p-1 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40"
                            >
                              <span className="material-icons text-sm">skip_next</span>
                            </button>
                          </div>
                          <span className="text-[11px] text-gray-300">
                            Durasi: {selectedTutorial.duration}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Details & Action */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700">
                      {selectedTutorial.category}
                    </span>
                    <h3 className="text-lg font-black text-gray-900">
                      {selectedTutorial.title}
                    </h3>
                    <p className="text-xs text-gray-600 mt-0.5">
                      {selectedTutorial.summary}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenMenuAndTour(selectedTutorial)}
                    className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-md flex items-center gap-1.5 shrink-0 transition"
                  >
                    <span className="material-icons text-sm">sports_esports</span>
                    Buka Menu &amp; Tutorial
                  </button>
                </div>

                {/* Written Step-by-Step Guide */}
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-gray-500 mb-3">
                    Ringkasan Langkah Penggunaan
                  </h4>
                  <div className="space-y-2">
                    {selectedTutorial.steps.map((step, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setActiveStepIdx(i);
                          setIsPlaying(false);
                        }}
                        className={`w-full text-left p-3 rounded-xl border flex items-start gap-3 transition ${
                          activeStepIdx === i
                            ? 'bg-emerald-50 border-emerald-300'
                            : 'bg-gray-50 border-gray-100 hover:bg-gray-100'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-full text-xs font-black flex items-center justify-center shrink-0 ${
                            activeStepIdx === i
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white text-gray-600 border border-gray-200'
                          }`}
                        >
                          {i + 1}
                        </span>
                        <span className="text-xs text-gray-700 leading-relaxed pt-0.5">
                          {step}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminVideoTutorialModal;
