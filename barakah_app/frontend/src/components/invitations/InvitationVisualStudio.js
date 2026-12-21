import React, { useState, useEffect, useCallback } from 'react';
import InvitationCanvasRenderer from './InvitationCanvasRenderer';
import {
    DEFAULT_CLIENT_DATA,
    DYNAMIC_TOKENS,
    GOOGLE_FONT_OPTIONS,
    LAYER_ANIMATION_OPTIONS,
    LAYER_FILTER_OPTIONS,
    PHOTO_SHAPE_OPTIONS,
    PHOTO_SLOT_OPTIONS,
    SECTION_LIBRARY,
    THEME_PALETTE_PRESETS,
    createDefaultLayer,
    createEmptySection,
} from './invitationDefaults';
import {
    STUDIO_ASSET_CATEGORIES,
    STUDIO_BUILTIN_ASSETS,
} from './invitationAssetsLibrary';
import {
    getInvitationAssets,
    uploadInvitationAsset,
    deleteInvitationAsset,
    uploadInvitationMedia,
} from '../../services/invitationApi';
import { getMediaUrl } from '../../utils/mediaUtils';

const InvitationVisualStudio = ({
    initialDesign,
    previewClientData,
    headerLeft,
    headerRight,
    onChangeDesign,
}) => {
    const [design, setDesign] = useState(() => ({
        theme: {
            primaryColor: '#9E7B46',
            secondaryColor: '#D6B882',
            bgColor: '#FAF6EE',
            surfaceColor: '#FFFFFF',
            textColor: '#2E251D',
            mutedColor: '#7B6C5D',
            headingFont: 'Cormorant Garamond',
            scriptFont: 'Great Vibes',
            bodyFont: 'Plus Jakarta Sans',
            globalBgImage: '',
            globalBgOpacity: 0.12,
            frameBorder: 'none',
            ...(initialDesign?.theme || {}),
        },
        music: {
            enabled: true,
            url: '',
            title: 'Instrumental Romantis',
            ...(initialDesign?.music || {}),
        },
        sections: initialDesign?.sections?.length
            ? initialDesign.sections
            : [createEmptySection('cover'), createEmptySection('hero'), createEmptySection('couple'), createEmptySection('events'), createEmptySection('rsvp')],
    }));

    const [history, setHistory] = useState([]);
    const [redoStack, setRedoStack] = useState([]);
    const [leftTab, setLeftTab] = useState('elements'); // 'elements' | 'structure' | 'assets'
    const [selectedSectionId, setSelectedSectionId] = useState(design.sections?.[0]?.id || null);
    const [selectedLayerId, setSelectedLayerId] = useState(null);
    const [inspectorMode, setInspectorMode] = useState('section'); // 'theme' | 'section' | 'layer'
    const [sectionInspectorTab, setSectionInspectorTab] = useState('content'); // 'content' | 'design'
    const [zoom, setZoom] = useState(0.95);
    const [snapEnabled, setSnapEnabled] = useState(true);
    const [dragSectionIdx, setDragSectionIdx] = useState(null);

    const [assets, setAssets] = useState([]);
    const [assetCategory, setAssetCategory] = useState('all');
    const [builtinCat, setBuiltinCat] = useState('all');
    const [builtinSearch, setBuiltinSearch] = useState('');
    const [uploadingAsset, setUploadingAsset] = useState(false);

    useEffect(() => {
        onChangeDesign?.(design);
    }, [design, onChangeDesign]);

    const loadAssets = useCallback(async () => {
        try {
            const res = await getInvitationAssets(assetCategory);
            setAssets(res.data?.results || res.data || []);
        } catch (err) {
            console.error('Failed to load invitation assets:', err);
        }
    }, [assetCategory]);

    useEffect(() => {
        loadAssets();
    }, [loadAssets]);

    const commitDesign = useCallback((updater, recordHistory = true) => {
        setDesign((prev) => {
            const next = typeof updater === 'function' ? updater(prev) : updater;
            if (recordHistory) {
                setHistory((h) => [...h.slice(-19), prev]);
                setRedoStack([]);
            }
            return next;
        });
    }, []);

    const handleUndo = () => {
        if (history.length === 0) return;
        const prev = history[history.length - 1];
        setHistory((h) => h.slice(0, -1));
        setRedoStack((r) => [...r, design]);
        setDesign(prev);
    };

    const handleRedo = () => {
        if (redoStack.length === 0) return;
        const next = redoStack[redoStack.length - 1];
        setRedoStack((r) => r.slice(0, -1));
        setHistory((h) => [...h, design]);
        setDesign(next);
    };

    const activeSection = design.sections.find((s) => s.id === selectedSectionId) || design.sections[0] || null;
    const activeLayer = activeSection?.layers?.find((l) => l.id === selectedLayerId) || null;

    const handleSelectSection = (secId) => {
        setSelectedSectionId(secId);
        setSelectedLayerId(null);
        setInspectorMode('section');
    };

    const handleSelectLayer = (secId, layerId) => {
        setSelectedSectionId(secId);
        setSelectedLayerId(layerId);
        setInspectorMode(layerId ? 'layer' : 'section');
    };

    const updateTheme = (patch) => {
        commitDesign((prev) => ({
            ...prev,
            theme: { ...prev.theme, ...patch },
        }));
    };

    const updateMusic = (patch) => {
        commitDesign((prev) => ({
            ...prev,
            music: { ...prev.music, ...patch },
        }));
    };

    const updateSection = (secId, patch) => {
        commitDesign((prev) => ({
            ...prev,
            sections: prev.sections.map((s) => (s.id === secId ? { ...s, ...patch } : s)),
        }));
    };

    const updateSectionConfig = (secId, cfgPatch) => {
        commitDesign((prev) => ({
            ...prev,
            sections: prev.sections.map((s) =>
                s.id === secId ? { ...s, config: { ...(s.config || {}), ...cfgPatch } } : s
            ),
        }));
    };

    const addSection = (type) => {
        const sec = createEmptySection(type);
        commitDesign((prev) => ({
            ...prev,
            sections: [...prev.sections, sec],
        }));
        setSelectedSectionId(sec.id);
        setSelectedLayerId(null);
        setInspectorMode('section');
    };

    const duplicateSection = (secId) => {
        const src = design.sections.find((s) => s.id === secId);
        if (!src) return;
        const clone = {
            ...JSON.parse(JSON.stringify(src)),
            id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            label: `${src.label} (Salinan)`,
        };
        const idx = design.sections.findIndex((s) => s.id === secId);
        const next = [...design.sections];
        next.splice(idx + 1, 0, clone);
        commitDesign((prev) => ({ ...prev, sections: next }));
        setSelectedSectionId(clone.id);
        setSelectedLayerId(null);
    };

    const deleteSection = (secId) => {
        if (design.sections.length <= 1) return;
        commitDesign((prev) => ({
            ...prev,
            sections: prev.sections.filter((s) => s.id !== secId),
        }));
        setSelectedLayerId(null);
        setInspectorMode('theme');
    };

    const moveSection = (fromIdx, toIdx) => {
        if (toIdx < 0 || toIdx >= design.sections.length || fromIdx === toIdx) return;
        const arr = [...design.sections];
        const [item] = arr.splice(fromIdx, 1);
        arr.splice(toIdx, 0, item);
        commitDesign((prev) => ({ ...prev, sections: arr }));
    };

    const addLayerToSection = (secId, type, extra = {}) => {
        const targetId = secId || activeSection?.id;
        if (!targetId) return;
        const layer = createDefaultLayer(type, extra);
        commitDesign((prev) => ({
            ...prev,
            sections: prev.sections.map((s) =>
                s.id === targetId ? { ...s, layers: [...(s.layers || []), layer] } : s
            ),
        }));
        setSelectedSectionId(targetId);
        setSelectedLayerId(layer.id);
        setInspectorMode('layer');
    };

    const handleDropNewLayer = (secId, payload, xPct, yPct) => {
        addLayerToSection(secId, payload.type, { ...(payload.extra || {}), x: xPct, y: yPct });
    };

    const handleUpdateLayer = useCallback((secId, layerId, patch, recordHistory = true) => {
        commitDesign((prev) => ({
            ...prev,
            sections: prev.sections.map((s) => {
                if (s.id !== secId) return s;
                return {
                    ...s,
                    layers: (s.layers || []).map((l) => (l.id === layerId ? { ...l, ...patch } : l)),
                };
            }),
        }), recordHistory);
    }, [commitDesign]);

    const handleUpdateLayerStyle = (secId, layerId, stylePatch) => {
        commitDesign((prev) => ({
            ...prev,
            sections: prev.sections.map((s) => {
                if (s.id !== secId) return s;
                return {
                    ...s,
                    layers: (s.layers || []).map((l) =>
                        l.id === layerId ? { ...l, style: { ...(l.style || {}), ...stylePatch } } : l
                    ),
                };
            }),
        }));
    };

    const deleteLayer = useCallback((secId, layerId) => {
        commitDesign((prev) => ({
            ...prev,
            sections: prev.sections.map((s) =>
                s.id === secId ? { ...s, layers: (s.layers || []).filter((l) => l.id !== layerId) } : s
            ),
        }));
        setSelectedLayerId(null);
        setInspectorMode('section');
    }, [commitDesign]);

    const duplicateLayer = useCallback((secId, layer) => {
        if (!secId || !layer) return;
        const clone = {
            ...JSON.parse(JSON.stringify(layer)),
            id: `lyr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: `${layer.name || 'Layer'} (Salinan)`,
            x: Math.min(85, Number(((layer.x ?? 10) + 4).toFixed(1))),
            y: Math.min(85, Number(((layer.y ?? 10) + 4).toFixed(1))),
            locked: false,
        };
        commitDesign((prev) => ({
            ...prev,
            sections: prev.sections.map((s) =>
                s.id === secId ? { ...s, layers: [...(s.layers || []), clone] } : s
            ),
        }));
        setSelectedSectionId(secId);
        setSelectedLayerId(clone.id);
        setInspectorMode('layer');
    }, [commitDesign]);

    const addCornerOrnamentSet = (secId, orn) => {
        const targetId = secId || activeSection?.id;
        if (!targetId || !orn) return;
        const w = orn.defaultW || 34;
        const h = orn.defaultH || 22;
        const corners = [
            { suffix: 'Kiri Atas', x: 1, y: 1, flipX: false, flipY: false },
            { suffix: 'Kanan Atas', x: Math.max(0, 99 - w), y: 1, flipX: true, flipY: false },
            { suffix: 'Kiri Bawah', x: 1, y: Math.max(0, 99 - h), flipX: false, flipY: true },
            { suffix: 'Kanan Bawah', x: Math.max(0, 99 - w), y: Math.max(0, 99 - h), flipX: true, flipY: true },
        ];
        const newLayers = corners.map((c, idx) => ({
            ...createDefaultLayer('image', {
                name: `${orn.name} (${c.suffix})`,
                src: orn.src,
                x: Number(c.x.toFixed(1)),
                y: Number(c.y.toFixed(1)),
                w,
                h,
            }),
            id: `lyr-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
            flipX: c.flipX,
            flipY: c.flipY,
            zIndex: 12,
        }));
        commitDesign((prev) => ({
            ...prev,
            sections: prev.sections.map((s) =>
                s.id === targetId ? { ...s, layers: [...(s.layers || []), ...newLayers] } : s
            ),
        }));
        setSelectedSectionId(targetId);
        setSelectedLayerId(newLayers[0].id);
        setInspectorMode('layer');
    };

    // Keyboard shortcuts: Arrow nudge, Delete, Ctrl+D duplicate, Ctrl+Z / Ctrl+Y
    useEffect(() => {
        const onKeyDown = (e) => {
            const tag = (e.target?.tagName || '').toLowerCase();
            if (['input', 'textarea', 'select'].includes(tag) || e.target?.isContentEditable) return;

            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
                e.preventDefault();
                if (e.shiftKey) {
                    if (redoStack.length > 0) {
                        const next = redoStack[redoStack.length - 1];
                        setRedoStack((r) => r.slice(0, -1));
                        setHistory((h) => [...h, design]);
                        setDesign(next);
                    }
                } else if (history.length > 0) {
                    const prev = history[history.length - 1];
                    setHistory((h) => h.slice(0, -1));
                    setRedoStack((r) => [...r, design]);
                    setDesign(prev);
                }
                return;
            }
            if (!activeSection || !activeLayer) return;

            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
                e.preventDefault();
                duplicateLayer(activeSection.id, activeLayer);
                return;
            }
            if ((e.key === 'Delete' || e.key === 'Backspace') && !activeLayer.locked) {
                e.preventDefault();
                deleteLayer(activeSection.id, activeLayer.id);
                return;
            }
            if (!activeLayer.locked && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
                e.preventDefault();
                const step = e.shiftKey ? 2 : 0.5;
                const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
                const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
                handleUpdateLayer(
                    activeSection.id,
                    activeLayer.id,
                    {
                        x: Number(((activeLayer.x ?? 10) + dx).toFixed(1)),
                        y: Number(((activeLayer.y ?? 10) + dy).toFixed(1)),
                    },
                    false
                );
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [activeSection, activeLayer, design, history, redoStack, deleteLayer, duplicateLayer, handleUpdateLayer]);

    const handleUploadImageForField = async (file, onUrl, folder = 'templates') => {
        if (!file) return;
        try {
            const res = await uploadInvitationMedia(file, folder);
            if (res.data?.url) onUrl(res.data.url);
        } catch (err) {
            alert('Gagal mengunggah file gambar.');
        }
    };

    const handleAssetUpload = async (e, category = 'ornament') => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;
        setUploadingAsset(true);
        try {
            let lastMusic = null;
            for (const file of files) {
                const res = await uploadInvitationAsset(file, file.name.replace(/\.[^.]+$/, ''), category);
                if (category === 'music' && res.data?.file_url) {
                    lastMusic = res.data;
                }
            }
            await loadAssets();
            if (lastMusic) {
                updateMusic({ url: lastMusic.file_url, title: lastMusic.name, enabled: true });
            }
        } catch (err) {
            alert('Sebagian atau seluruh aset template gagal diunggah.');
        } finally {
            setUploadingAsset(false);
            e.target.value = '';
        }
    };

    const handleDeleteAsset = async (assetId) => {
        if (!window.confirm('Hapus aset ini dari galeri template?')) return;
        try {
            await deleteInvitationAsset(assetId);
            loadAssets();
        } catch (err) {
            alert('Gagal menghapus aset.');
        }
    };

    return (
        <div className="flex flex-col h-screen bg-slate-100 text-slate-800 overflow-hidden">
            {/* Top Studio Bar */}
            <div className="h-14 bg-white border-b border-slate-200 px-4 flex items-center justify-between gap-3 shrink-0 z-30">
                <div className="flex items-center gap-3 min-w-0">{headerLeft}</div>

                {/* Center Canvas Controls */}
                <div className="hidden md:flex items-center gap-1.5 bg-slate-100 px-2 py-1 rounded-xl border border-slate-200">
                    <button
                        type="button"
                        onClick={handleUndo}
                        disabled={history.length === 0}
                        title="Undo"
                        className="p-1.5 rounded-lg hover:bg-white disabled:opacity-35 transition"
                    >
                        <span className="material-icons text-base">undo</span>
                    </button>
                    <button
                        type="button"
                        onClick={handleRedo}
                        disabled={redoStack.length === 0}
                        title="Redo"
                        className="p-1.5 rounded-lg hover:bg-white disabled:opacity-35 transition"
                    >
                        <span className="material-icons text-base">redo</span>
                    </button>
                    <div className="w-px h-4 bg-slate-300 mx-1" />
                    <button
                        type="button"
                        onClick={() => setSnapEnabled((v) => !v)}
                        className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 ${snapEnabled ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-white'}`}
                    >
                        <span className="material-icons text-xs">grid_on</span> Snap
                    </button>
                    <select
                        value={zoom}
                        onChange={(e) => setZoom(Number(e.target.value))}
                        className="text-xs font-semibold bg-white border border-slate-200 rounded-lg px-2 py-1"
                    >
                        <option value={0.75}>75%</option>
                        <option value={0.9}>90%</option>
                        <option value={0.95}>95%</option>
                        <option value={1}>100%</option>
                        <option value={1.1}>110%</option>
                    </select>
                    <button
                        type="button"
                        onClick={() => {
                            setSelectedLayerId(null);
                            setInspectorMode('theme');
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 ${inspectorMode === 'theme' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 border border-slate-200'}`}
                    >
                        <span className="material-icons text-xs">palette</span> Tema Global
                    </button>
                </div>

                <div className="flex items-center gap-2 shrink-0">{headerRight}</div>
            </div>

            {/* 3-Column Studio Workspace */}
            <div className="flex-1 flex overflow-hidden">
                {/* LEFT PANEL: Elements, Structure, Assets */}
                <aside className="w-72 bg-white border-r border-slate-200 flex flex-col shrink-0 overflow-hidden">
                    <div className="grid grid-cols-3 border-b border-slate-200 text-[11px] font-bold">
                        {[
                            { key: 'elements', label: 'Elemen', icon: 'widgets' },
                            { key: 'structure', label: 'Urutan', icon: 'layers' },
                            { key: 'assets', label: 'Aset/Upload', icon: 'perm_media' },
                        ].map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setLeftTab(tab.key)}
                                className={`py-2.5 flex flex-col items-center gap-0.5 border-b-2 transition ${leftTab === tab.key ? 'border-emerald-600 text-emerald-700 bg-emerald-50/50' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                            >
                                <span className="material-icons text-base">{tab.icon}</span>
                                <span>{tab.label}</span>
                            </button>
                        ))}
                    </div>

                    <div className="flex-1 overflow-y-auto p-3 space-y-5">
                        {leftTab === 'elements' && (
                            <>
                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                                        Layer Bebas (Drag ke Kanvas / Klik)
                                    </p>
                                    <div className="grid grid-cols-2 gap-2">
                                        {[
                                            { type: 'text', label: 'Teks / Token', icon: 'title' },
                                            { type: 'photo_slot', label: 'Slot Foto Klien', icon: 'portrait' },
                                            { type: 'image', label: 'Ornamen / Img', icon: 'add_photo_alternate' },
                                            { type: 'shape', label: 'Kotak / Kaca', icon: 'crop_square' },
                                            { type: 'divider', label: 'Garis Pemisah', icon: 'horizontal_rule' },
                                            { type: 'button', label: 'Tombol Aksi', icon: 'smart_button' },
                                        ].map((item) => (
                                            <div
                                                key={item.type}
                                                draggable
                                                onDragStart={(e) => {
                                                    e.dataTransfer.setData(
                                                        'application/x-invitation-layer',
                                                        JSON.stringify({ type: item.type, extra: {} })
                                                    );
                                                }}
                                                onClick={() => addLayerToSection(activeSection?.id, item.type)}
                                                className="p-2.5 rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 cursor-grab active:cursor-grabbing flex flex-col items-center text-center gap-1 transition"
                                            >
                                                <span className="material-icons text-emerald-700 text-xl">{item.icon}</span>
                                                <span className="text-[11px] font-semibold">{item.label}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                            Pustaka Aset Studio ({STUDIO_BUILTIN_ASSETS.length})
                                        </p>
                                    </div>
                                    <input
                                        type="text"
                                        value={builtinSearch}
                                        onChange={(e) => setBuiltinSearch(e.target.value)}
                                        placeholder="Cari bunga, kaligrafi, wayang, bingkai..."
                                        className="w-full px-2.5 py-1.5 mb-2 border border-slate-200 rounded-lg text-[11px]"
                                    />
                                    <div className="flex flex-wrap gap-1 mb-2">
                                        {STUDIO_ASSET_CATEGORIES.map((c) => (
                                            <button
                                                key={c.key}
                                                type="button"
                                                onClick={() => setBuiltinCat(c.key)}
                                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition ${builtinCat === c.key ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'}`}
                                            >
                                                {c.label}
                                            </button>
                                        ))}
                                    </div>
                                    <div className="grid grid-cols-3 gap-2">
                                        {STUDIO_BUILTIN_ASSETS.filter((a) => {
                                            const matchCat = builtinCat === 'all' || a.category === builtinCat;
                                            const q = builtinSearch.trim().toLowerCase();
                                            const matchQ = !q || a.name.toLowerCase().includes(q) || a.category.toLowerCase().includes(q);
                                            return matchCat && matchQ;
                                        }).map((orn) => (
                                            <div
                                                key={orn.id}
                                                draggable
                                                onDragStart={(e) => {
                                                    e.dataTransfer.setData(
                                                        'application/x-invitation-layer',
                                                        JSON.stringify({
                                                            type: 'image',
                                                            extra: {
                                                                name: orn.name,
                                                                src: orn.src,
                                                                w: orn.defaultW || 34,
                                                                h: orn.defaultH || 20,
                                                            },
                                                        })
                                                    );
                                                }}
                                                title={orn.name}
                                                className="group relative aspect-square p-1.5 rounded-xl border border-slate-200 hover:border-emerald-500 bg-slate-50 cursor-grab flex items-center justify-center overflow-hidden"
                                            >
                                                <img src={orn.src} alt={orn.name} className="w-full h-full object-contain pointer-events-none" />
                                                <div className="absolute inset-x-0 bottom-0 bg-black/80 text-white p-1 flex flex-col gap-0.5 opacity-0 group-hover:opacity-100 transition text-[9px] text-center">
                                                    {orn.category === 'background' && activeSection ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => updateSection(activeSection.id, { bgImage: orn.src, bgOverlay: 0.15 })}
                                                            className="font-bold text-amber-300 hover:underline"
                                                        >
                                                            Set BG Blok
                                                        </button>
                                                    ) : (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    addLayerToSection(activeSection?.id, 'image', {
                                                                        name: orn.name,
                                                                        src: orn.src,
                                                                        w: orn.defaultW || 34,
                                                                        h: orn.defaultH || 20,
                                                                    })
                                                                }
                                                                className="font-bold text-emerald-300 hover:underline"
                                                            >
                                                                + Tambah
                                                            </button>
                                                            {orn.isCorner && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => addCornerOrnamentSet(activeSection?.id, orn)}
                                                                    className="font-bold text-amber-300 hover:underline"
                                                                >
                                                                    + 4 Sudut
                                                                </button>
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                                        Tambah Blok Bagian Undangan
                                    </p>
                                    <div className="space-y-1.5">
                                        {SECTION_LIBRARY.map((sec) => (
                                            <button
                                                key={sec.type}
                                                type="button"
                                                onClick={() => addSection(sec.type)}
                                                className="w-full p-2 rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 flex items-center gap-2.5 text-left transition"
                                            >
                                                <span className="material-icons text-emerald-700 text-lg shrink-0">{sec.icon}</span>
                                                <div className="min-w-0">
                                                    <div className="text-xs font-bold truncate">{sec.label}</div>
                                                    <div className="text-[10px] text-slate-500 truncate">{sec.desc}</div>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </>
                        )}

                        {leftTab === 'structure' && (
                            <>
                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                                        Urutan Blok (Drag untuk Geser)
                                    </p>
                                    <div className="space-y-1.5">
                                        {design.sections.map((sec, idx) => (
                                            <div
                                                key={sec.id}
                                                draggable
                                                onDragStart={() => setDragSectionIdx(idx)}
                                                onDragOver={(e) => e.preventDefault()}
                                                onDrop={() => {
                                                    if (dragSectionIdx !== null) {
                                                        moveSection(dragSectionIdx, idx);
                                                        setDragSectionIdx(null);
                                                    }
                                                }}
                                                onClick={() => handleSelectSection(sec.id)}
                                                className={`p-2 rounded-xl border flex items-center justify-between gap-1.5 cursor-pointer transition ${selectedSectionId === sec.id ? 'border-emerald-600 bg-emerald-50' : 'border-slate-200 hover:bg-slate-50'}`}
                                            >
                                                <div className="flex items-center gap-1.5 min-w-0">
                                                    <span className="material-icons text-slate-400 text-sm cursor-grab">drag_indicator</span>
                                                    <span className={`text-xs font-semibold truncate ${sec.visible === false ? 'line-through opacity-50' : ''}`}>
                                                        {sec.label}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                                                    <button
                                                        type="button"
                                                        onClick={() => moveSection(idx, idx - 1)}
                                                        disabled={idx === 0}
                                                        className="p-0.5 text-slate-400 hover:text-slate-700 disabled:opacity-25"
                                                    >
                                                        <span className="material-icons text-sm">arrow_upward</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => moveSection(idx, idx + 1)}
                                                        disabled={idx === design.sections.length - 1}
                                                        className="p-0.5 text-slate-400 hover:text-slate-700 disabled:opacity-25"
                                                    >
                                                        <span className="material-icons text-sm">arrow_downward</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => updateSection(sec.id, { visible: sec.visible === false })}
                                                        className="p-0.5 text-slate-500 hover:text-emerald-700"
                                                    >
                                                        <span className="material-icons text-sm">
                                                            {sec.visible === false ? 'visibility_off' : 'visibility'}
                                                        </span>
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {activeSection && (
                                    <div>
                                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                                            Layer Bebas di "{activeSection.label}"
                                        </p>
                                        {(activeSection.layers || []).length === 0 ? (
                                            <p className="text-xs text-slate-400 italic">Belum ada layer bebas di blok ini.</p>
                                        ) : (
                                            <div className="space-y-1.5">
                                                {(activeSection.layers || []).map((lyr) => (
                                                    <div
                                                        key={lyr.id}
                                                        onClick={() => handleSelectLayer(activeSection.id, lyr.id)}
                                                        className={`p-2 rounded-lg border flex items-center justify-between text-xs cursor-pointer ${selectedLayerId === lyr.id ? 'border-emerald-600 bg-emerald-50' : 'border-slate-200'}`}
                                                    >
                                                        <span className="font-medium truncate">{lyr.name}</span>
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                deleteLayer(activeSection.id, lyr.id);
                                                            }}
                                                            className="text-red-500 hover:text-red-700"
                                                        >
                                                            <span className="material-icons text-sm">delete</span>
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </>
                        )}

                        {leftTab === 'assets' && (
                            <div className="space-y-3">
                                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                                    <p className="text-xs font-bold text-emerald-900">Upload Aset Sendiri (Multi-File)</p>
                                    <div className="grid grid-cols-2 gap-1.5">
                                        <label className="px-2 py-1.5 rounded-lg bg-emerald-700 text-white text-[11px] font-semibold text-center cursor-pointer hover:bg-emerald-800">
                                            + Ornamen/PNG
                                            <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleAssetUpload(e, 'ornament')} />
                                        </label>
                                        <label className="px-2 py-1.5 rounded-lg bg-indigo-700 text-white text-[11px] font-semibold text-center cursor-pointer hover:bg-indigo-800">
                                            + Bingkai/Frame
                                            <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleAssetUpload(e, 'frame')} />
                                        </label>
                                        <label className="px-2 py-1.5 rounded-lg bg-slate-800 text-white text-[11px] font-semibold text-center cursor-pointer hover:bg-slate-900">
                                            + Background
                                            <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleAssetUpload(e, 'background')} />
                                        </label>
                                        <label className="px-2 py-1.5 rounded-lg bg-amber-600 text-white text-[11px] font-semibold text-center cursor-pointer hover:bg-amber-700">
                                            + Musik MP3
                                            <input type="file" multiple accept="audio/*" className="hidden" onChange={(e) => handleAssetUpload(e, 'music')} />
                                        </label>
                                    </div>
                                    {uploadingAsset && <p className="text-[11px] text-emerald-700 font-medium">Mengunggah file...</p>}
                                </div>

                                <select
                                    value={assetCategory}
                                    onChange={(e) => setAssetCategory(e.target.value)}
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                                >
                                    <option value="all">Semua Kategori Aset</option>
                                    <option value="ornament">Ornamen & Bunga</option>
                                    <option value="background">Background & Tekstur</option>
                                    <option value="frame">Bingkai Foto</option>
                                    <option value="music">Musik Latar</option>
                                </select>

                                <div className="grid grid-cols-2 gap-2">
                                    {assets.map((asset) => {
                                        const url = getMediaUrl(asset.file_url);
                                        if (asset.category === 'music') {
                                            return (
                                                <div key={asset.id} className="col-span-2 p-2 rounded-xl border border-slate-200 flex items-center justify-between gap-2 text-xs">
                                                    <div className="min-w-0">
                                                        <p className="font-semibold truncate">{asset.name}</p>
                                                        <button
                                                            type="button"
                                                            onClick={() => updateMusic({ url: asset.file_url, title: asset.name, enabled: true })}
                                                            className="text-[11px] text-emerald-700 font-bold underline"
                                                        >
                                                            Pasang sebagai BGM
                                                        </button>
                                                    </div>
                                                    <button type="button" onClick={() => handleDeleteAsset(asset.id)} className="text-red-500">
                                                        <span className="material-icons text-sm">delete</span>
                                                    </button>
                                                </div>
                                            );
                                        }
                                        return (
                                            <div
                                                key={asset.id}
                                                draggable
                                                onDragStart={(e) => {
                                                    e.dataTransfer.setData(
                                                        'application/x-invitation-layer',
                                                        JSON.stringify({ type: 'image', extra: { name: asset.name, src: asset.file_url, w: 36, h: 24 } })
                                                    );
                                                }}
                                                className="group relative aspect-square rounded-xl border border-slate-200 bg-slate-50 overflow-hidden cursor-grab"
                                            >
                                                <img src={url} alt={asset.name} className="w-full h-full object-contain p-1" />
                                                <div className="absolute inset-x-0 bottom-0 bg-black/65 text-white p-1 flex items-center justify-between opacity-0 group-hover:opacity-100 transition text-[10px]">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            if (asset.category === 'background' && activeSection) {
                                                                updateSection(activeSection.id, { bgImage: asset.file_url });
                                                            } else {
                                                                addLayerToSection(activeSection?.id, 'image', {
                                                                    name: asset.name,
                                                                    src: asset.file_url,
                                                                    w: 36,
                                                                    h: 24,
                                                                });
                                                            }
                                                        }}
                                                        className="font-bold truncate"
                                                    >
                                                        {asset.category === 'background' ? 'Set BG' : '+ Kanvas'}
                                                    </button>
                                                    <button type="button" onClick={() => handleDeleteAsset(asset.id)} className="text-red-300">
                                                        <span className="material-icons text-xs">delete</span>
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                </aside>

                {/* CENTER: Live Drag & Drop Canvas */}
                <main className="flex-1 overflow-y-auto p-6 flex justify-center items-start bg-slate-200/70">
                    <div
                        className="origin-top transition-transform shadow-2xl rounded-[28px] overflow-hidden border-[6px] border-slate-900 bg-white"
                        style={{
                            width: '410px',
                            transform: `scale(${zoom})`,
                            marginBottom: '60px',
                        }}
                    >
                        <InvitationCanvasRenderer
                            designConfig={design}
                            clientData={previewClientData || DEFAULT_CLIENT_DATA}
                            guestName="Bapak Ahmad Fauzi"
                            mode="studio"
                            selectedSectionId={selectedSectionId}
                            selectedLayerId={selectedLayerId}
                            snapEnabled={snapEnabled}
                            onSelectSection={handleSelectSection}
                            onSelectLayer={handleSelectLayer}
                            onUpdateLayer={handleUpdateLayer}
                            onDropNewLayer={handleDropNewLayer}
                        />
                    </div>
                </main>

                {/* RIGHT PANEL: Inspector */}
                <aside className="w-80 bg-white border-l border-slate-200 flex flex-col shrink-0 overflow-hidden">
                    <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                            {inspectorMode === 'layer' && activeLayer
                                ? `Layer: ${activeLayer.name}`
                                : inspectorMode === 'section' && activeSection
                                ? `Blok: ${activeSection.label}`
                                : 'Tema Global & Musik'}
                        </span>
                        {inspectorMode !== 'theme' && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedLayerId(null);
                                    setInspectorMode('theme');
                                }}
                                className="text-[11px] font-semibold text-emerald-700 hover:underline"
                            >
                                Tema Global
                            </button>
                        )}
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
                        {/* LAYER INSPECTOR */}
                        {inspectorMode === 'layer' && activeSection && activeLayer && (
                            <>
                                <div>
                                    <label className="block font-semibold text-slate-600 mb-1">Nama Layer</label>
                                    <input
                                        type="text"
                                        value={activeLayer.name || ''}
                                        onChange={(e) => handleUpdateLayer(activeSection.id, activeLayer.id, { name: e.target.value })}
                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                    />
                                </div>

                                {/* Quick Layer Actions: Duplicate, Lock, Hide, Bring Front / Back */}
                                <div className="grid grid-cols-4 gap-1 text-[10px] font-bold">
                                    <button
                                        type="button"
                                        onClick={() => duplicateLayer(activeSection.id, activeLayer)}
                                        className="py-1.5 px-1 rounded-lg bg-slate-100 hover:bg-emerald-100 text-slate-700 flex flex-col items-center gap-0.5"
                                        title="Duplikat (Ctrl+D)"
                                    >
                                        <span className="material-icons text-sm">content_copy</span>
                                        <span>Duplikat</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleUpdateLayer(activeSection.id, activeLayer.id, { locked: !activeLayer.locked })}
                                        className={`py-1.5 px-1 rounded-lg flex flex-col items-center gap-0.5 ${activeLayer.locked ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}`}
                                        title="Kunci posisi layer"
                                    >
                                        <span className="material-icons text-sm">{activeLayer.locked ? 'lock' : 'lock_open'}</span>
                                        <span>{activeLayer.locked ? 'Terkunci' : 'Kunci'}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleUpdateLayer(activeSection.id, activeLayer.id, { hidden: !activeLayer.hidden })}
                                        className={`py-1.5 px-1 rounded-lg flex flex-col items-center gap-0.5 ${activeLayer.hidden ? 'bg-slate-800 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}`}
                                        title="Sembunyikan layer"
                                    >
                                        <span className="material-icons text-sm">{activeLayer.hidden ? 'visibility_off' : 'visibility'}</span>
                                        <span>{activeLayer.hidden ? 'Hidden' : 'Tampil'}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleUpdateLayer(activeSection.id, activeLayer.id, { zIndex: (activeLayer.zIndex ?? 10) + 5 })}
                                        className="py-1.5 px-1 rounded-lg bg-slate-100 hover:bg-emerald-100 text-slate-700 flex flex-col items-center gap-0.5"
                                        title="Bawa ke depan"
                                    >
                                        <span className="material-icons text-sm">flip_to_front</span>
                                        <span>Depan</span>
                                    </button>
                                </div>

                                {/* Quick Align to Section */}
                                <div>
                                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">Perataan Cepat ke Kanvas Blok</label>
                                    <div className="grid grid-cols-6 gap-1 text-[10px] font-bold">
                                        {[
                                            { icon: 'align_horizontal_left', title: 'Rata Kiri', patch: { x: 2 } },
                                            { icon: 'align_horizontal_center', title: 'Tengah Horizontal', patch: { x: Number(Math.max(0, 50 - (activeLayer.w || 30) / 2).toFixed(1)) } },
                                            { icon: 'align_horizontal_right', title: 'Rata Kanan', patch: { x: Number(Math.max(0, 98 - (activeLayer.w || 30)).toFixed(1)) } },
                                            { icon: 'align_vertical_top', title: 'Rata Atas', patch: { y: 2 } },
                                            { icon: 'align_vertical_center', title: 'Tengah Vertikal', patch: { y: Number(Math.max(0, 50 - (activeLayer.h || 20) / 2).toFixed(1)) } },
                                            { icon: 'align_vertical_bottom', title: 'Rata Bawah', patch: { y: Number(Math.max(0, 98 - (activeLayer.h || 20)).toFixed(1)) } },
                                        ].map((al) => (
                                            <button
                                                key={al.title}
                                                type="button"
                                                title={al.title}
                                                onClick={() => handleUpdateLayer(activeSection.id, activeLayer.id, al.patch)}
                                                className="py-1 rounded bg-slate-100 hover:bg-emerald-100 text-slate-700 flex items-center justify-center"
                                            >
                                                <span className="material-icons text-sm">{al.icon}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="block text-[11px] text-slate-500">Posisi X (%)</label>
                                        <input
                                            type="number"
                                            value={activeLayer.x ?? 0}
                                            onChange={(e) => handleUpdateLayer(activeSection.id, activeLayer.id, { x: Number(e.target.value) })}
                                            className="w-full px-2 py-1 border rounded-lg"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] text-slate-500">Posisi Y (%)</label>
                                        <input
                                            type="number"
                                            value={activeLayer.y ?? 0}
                                            onChange={(e) => handleUpdateLayer(activeSection.id, activeLayer.id, { y: Number(e.target.value) })}
                                            className="w-full px-2 py-1 border rounded-lg"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] text-slate-500">Lebar (%)</label>
                                        <input
                                            type="number"
                                            value={activeLayer.w ?? 30}
                                            onChange={(e) => handleUpdateLayer(activeSection.id, activeLayer.id, { w: Number(e.target.value) })}
                                            className="w-full px-2 py-1 border rounded-lg"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] text-slate-500">Tinggi (%)</label>
                                        <input
                                            type="number"
                                            value={activeLayer.h ?? 20}
                                            onChange={(e) => handleUpdateLayer(activeSection.id, activeLayer.id, { h: Number(e.target.value) })}
                                            className="w-full px-2 py-1 border rounded-lg"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-3 gap-2">
                                    <div>
                                        <label className="block text-[11px] text-slate-500">Rotasi (°)</label>
                                        <input
                                            type="number"
                                            value={activeLayer.rotation ?? 0}
                                            onChange={(e) => handleUpdateLayer(activeSection.id, activeLayer.id, { rotation: Number(e.target.value) })}
                                            className="w-full px-2 py-1 border rounded-lg"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] text-slate-500">Opasitas</label>
                                        <input
                                            type="number"
                                            step="0.1"
                                            min="0"
                                            max="1"
                                            value={activeLayer.opacity ?? 1}
                                            onChange={(e) => handleUpdateLayer(activeSection.id, activeLayer.id, { opacity: Number(e.target.value) })}
                                            className="w-full px-2 py-1 border rounded-lg"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] text-slate-500">Z-Index</label>
                                        <input
                                            type="number"
                                            value={activeLayer.zIndex ?? 10}
                                            onChange={(e) => handleUpdateLayer(activeSection.id, activeLayer.id, { zIndex: Number(e.target.value) })}
                                            className="w-full px-2 py-1 border rounded-lg"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Animasi Layer (Live Web)</label>
                                    <select
                                        value={activeLayer.animation || 'none'}
                                        onChange={(e) => handleUpdateLayer(activeSection.id, activeLayer.id, { animation: e.target.value })}
                                        className="w-full px-2 py-1.5 border rounded-lg"
                                    >
                                        {LAYER_ANIMATION_OPTIONS.map((a) => (
                                            <option key={a.key} value={a.key}>{a.label}</option>
                                        ))}
                                    </select>
                                </div>

                                {activeLayer.type === 'text' && (
                                    <div className="space-y-3 pt-2 border-t">
                                        <div>
                                            <label className="block font-semibold text-slate-600 mb-1">Isi Teks / Token</label>
                                            <textarea
                                                rows={3}
                                                value={activeLayer.text || ''}
                                                onChange={(e) => handleUpdateLayer(activeSection.id, activeLayer.id, { text: e.target.value })}
                                                className="w-full px-2.5 py-1.5 border rounded-lg"
                                            />
                                            <div className="flex flex-wrap gap-1 mt-1.5">
                                                {DYNAMIC_TOKENS.map((tk) => (
                                                    <button
                                                        key={tk.token}
                                                        type="button"
                                                        title={tk.label}
                                                        onClick={() =>
                                                            handleUpdateLayer(activeSection.id, activeLayer.id, {
                                                                text: `${activeLayer.text || ''}${tk.token}`,
                                                            })
                                                        }
                                                        className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-emerald-100 text-[10px] font-mono"
                                                    >
                                                        {tk.token}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Font Layer</label>
                                                <select
                                                    value={activeLayer.style?.fontFamily || 'script'}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { fontFamily: e.target.value })}
                                                    className="w-full px-2 py-1 border rounded-lg"
                                                >
                                                    <optgroup label="Ikuti Tema Global">
                                                        <option value="script">Kaligrafi Tema</option>
                                                        <option value="heading">Judul Tema</option>
                                                        <option value="body">Paragraf Tema</option>
                                                    </optgroup>
                                                    <optgroup label="Pilih Font Bebas (Google Fonts)">
                                                        {GOOGLE_FONT_OPTIONS.map((f) => (
                                                            <option key={f.key} value={f.key}>{f.key}</option>
                                                        ))}
                                                    </optgroup>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Ukuran (px)</label>
                                                <input
                                                    type="number"
                                                    value={activeLayer.style?.fontSize || 24}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { fontSize: Number(e.target.value) })}
                                                    className="w-full px-2 py-1 border rounded-lg"
                                                />
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-3 gap-2">
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Tebal</label>
                                                <select
                                                    value={activeLayer.style?.fontWeight || '600'}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { fontWeight: e.target.value })}
                                                    className="w-full px-1.5 py-1 border rounded-lg"
                                                >
                                                    <option value="400">Normal</option>
                                                    <option value="500">Medium</option>
                                                    <option value="600">SemiBold</option>
                                                    <option value="700">Bold</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Spasi Huruf</label>
                                                <input
                                                    type="number"
                                                    step="0.5"
                                                    value={activeLayer.style?.letterSpacing ?? 0}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { letterSpacing: Number(e.target.value) })}
                                                    className="w-full px-1.5 py-1 border rounded-lg"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Tinggi Baris</label>
                                                <input
                                                    type="number"
                                                    step="0.1"
                                                    min="0.8"
                                                    max="2.5"
                                                    value={activeLayer.style?.lineHeight ?? 1.25}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { lineHeight: Number(e.target.value) })}
                                                    className="w-full px-1.5 py-1 border rounded-lg"
                                                />
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Warna Teks</label>
                                                <input
                                                    type="color"
                                                    value={activeLayer.style?.color || design.theme.textColor}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { color: e.target.value })}
                                                    className="w-full h-8 rounded border"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Perataan</label>
                                                <select
                                                    value={activeLayer.style?.textAlign || 'center'}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { textAlign: e.target.value })}
                                                    className="w-full px-2 py-1 border rounded-lg"
                                                >
                                                    <option value="left">Kiri</option>
                                                    <option value="center">Tengah</option>
                                                    <option value="right">Kanan</option>
                                                </select>
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { italic: !activeLayer.style?.italic })}
                                                className={`px-2.5 py-1 rounded-lg border font-bold italic ${activeLayer.style?.italic ? 'bg-emerald-600 text-white border-emerald-600' : 'border-slate-200 text-slate-600'}`}
                                            >
                                                Italic
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { textTransform: activeLayer.style?.textTransform === 'uppercase' ? 'none' : 'uppercase' })}
                                                className={`px-2.5 py-1 rounded-lg border font-bold ${activeLayer.style?.textTransform === 'uppercase' ? 'bg-emerald-600 text-white border-emerald-600' : 'border-slate-200 text-slate-600'}`}
                                            >
                                                HURUF BESAR
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { textShadow: !activeLayer.style?.textShadow })}
                                                className={`px-2.5 py-1 rounded-lg border font-bold ${activeLayer.style?.textShadow ? 'bg-emerald-600 text-white border-emerald-600' : 'border-slate-200 text-slate-600'}`}
                                            >
                                                Shadow
                                            </button>
                                        </div>
                                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[10px] font-bold text-slate-600">Latar Belakang Teks (Badge/Box)</span>
                                                {activeLayer.style?.bgColor && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { bgColor: '', borderWidth: 0 })}
                                                        className="text-[10px] text-red-500 font-bold"
                                                    >
                                                        Hapus BG
                                                    </button>
                                                )}
                                            </div>
                                            <div className="grid grid-cols-3 gap-1.5">
                                                <input
                                                    type="color"
                                                    value={activeLayer.style?.bgColor?.startsWith('#') ? activeLayer.style.bgColor : '#ffffff'}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { bgColor: e.target.value, padding: activeLayer.style?.padding ?? 6, borderRadius: activeLayer.style?.borderRadius ?? 12 })}
                                                    className="w-full h-7 border rounded"
                                                    title="Warna BG Teks"
                                                />
                                                <input
                                                    type="number"
                                                    min="0"
                                                    max="60"
                                                    placeholder="Radius"
                                                    value={activeLayer.style?.borderRadius ?? 0}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { borderRadius: Number(e.target.value) })}
                                                    className="px-1.5 py-1 border rounded text-[11px]"
                                                />
                                                <input
                                                    type="number"
                                                    min="0"
                                                    max="32"
                                                    placeholder="Padding"
                                                    value={activeLayer.style?.padding ?? 4}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { padding: Number(e.target.value) })}
                                                    className="px-1.5 py-1 border rounded text-[11px]"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {activeLayer.type === 'photo_slot' && (
                                    <div className="space-y-3 pt-2 border-t">
                                        <div>
                                            <label className="block font-semibold text-slate-600 mb-1">Ambil Foto Dari Data Klien</label>
                                            <select
                                                value={activeLayer.slotKey || 'hero_photo'}
                                                onChange={(e) => handleUpdateLayer(activeSection.id, activeLayer.id, { slotKey: e.target.value })}
                                                className="w-full px-2.5 py-1.5 border rounded-lg"
                                            >
                                                {PHOTO_SLOT_OPTIONS.map((opt) => (
                                                    <option key={opt.key} value={opt.key}>{opt.label}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block font-semibold text-slate-600 mb-1">Bentuk Bingkai</label>
                                            <select
                                                value={activeLayer.photoShape || 'arch'}
                                                onChange={(e) => handleUpdateLayer(activeSection.id, activeLayer.id, { photoShape: e.target.value })}
                                                className="w-full px-2.5 py-1.5 border rounded-lg"
                                            >
                                                {PHOTO_SHAPE_OPTIONS.map((opt) => (
                                                    <option key={opt.key} value={opt.key}>{opt.label}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Warna Garis</label>
                                                <input
                                                    type="color"
                                                    value={activeLayer.style?.borderColor || '#D4AF37'}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { borderColor: e.target.value })}
                                                    className="w-full h-8 border rounded"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Tebal Garis (px)</label>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    max="16"
                                                    value={activeLayer.style?.borderWidth ?? 3}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { borderWidth: Number(e.target.value) })}
                                                    className="w-full px-2 py-1 border rounded-lg"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-[11px] text-slate-500">Filter Foto</label>
                                            <select
                                                value={activeLayer.style?.filterPreset || 'none'}
                                                onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { filterPreset: e.target.value })}
                                                className="w-full px-2 py-1 border rounded-lg"
                                            >
                                                {LAYER_FILTER_OPTIONS.map((f) => (
                                                    <option key={f.key} value={f.key}>{f.label}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                )}

                                {activeLayer.type === 'image' && (
                                    <div className="space-y-3 pt-2 border-t">
                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                type="button"
                                                onClick={() => handleUpdateLayer(activeSection.id, activeLayer.id, { flipX: !activeLayer.flipX })}
                                                className={`py-1.5 px-2 rounded-lg border font-semibold flex items-center justify-center gap-1 ${activeLayer.flipX ? 'bg-emerald-50 border-emerald-500 text-emerald-800' : 'border-slate-200 text-slate-600'}`}
                                            >
                                                <span className="material-icons text-sm">flip</span> Balik Horizontal
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleUpdateLayer(activeSection.id, activeLayer.id, { flipY: !activeLayer.flipY })}
                                                className={`py-1.5 px-2 rounded-lg border font-semibold flex items-center justify-center gap-1 ${activeLayer.flipY ? 'bg-emerald-50 border-emerald-500 text-emerald-800' : 'border-slate-200 text-slate-600'}`}
                                            >
                                                <span className="material-icons text-sm rotate-90">flip</span> Balik Vertikal
                                            </button>
                                        </div>

                                        <div>
                                            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Posisikan Cepat ke Sudut / Tengah</label>
                                            <div className="grid grid-cols-5 gap-1 text-[10px] font-bold">
                                                {[
                                                    { label: 'Kiri Atas', x: 2, y: 2 },
                                                    { label: 'Kanan Atas', x: Math.max(0, 98 - (activeLayer.w || 30)), y: 2 },
                                                    { label: 'Tengah', x: Math.max(0, 50 - (activeLayer.w || 30) / 2), y: Math.max(0, 50 - (activeLayer.h || 20) / 2) },
                                                    { label: 'Kiri Bwh', x: 2, y: Math.max(0, 98 - (activeLayer.h || 20)) },
                                                    { label: 'Knn Bwh', x: Math.max(0, 98 - (activeLayer.w || 30)), y: Math.max(0, 98 - (activeLayer.h || 20)) },
                                                ].map((pos) => (
                                                    <button
                                                        key={pos.label}
                                                        type="button"
                                                        onClick={() => handleUpdateLayer(activeSection.id, activeLayer.id, { x: Number(pos.x.toFixed(1)), y: Number(pos.y.toFixed(1)) })}
                                                        className="py-1 px-1 rounded bg-slate-100 hover:bg-emerald-100 text-slate-700"
                                                    >
                                                        {pos.label}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <label className="block px-3 py-2 rounded-xl bg-emerald-700 text-white text-center font-semibold cursor-pointer hover:bg-emerald-800">
                                            Upload Gambar / Ornamen Baru
                                            <input
                                                type="file"
                                                accept="image/*"
                                                className="hidden"
                                                onChange={(e) =>
                                                    handleUploadImageForField(e.target.files?.[0], (url) =>
                                                        handleUpdateLayer(activeSection.id, activeLayer.id, { src: url })
                                                    )
                                                }
                                            />
                                        </label>
                                        <div className="grid grid-cols-2 gap-2">
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Mode Fit Gambar</label>
                                                <select
                                                    value={activeLayer.style?.objectFit || 'contain'}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { objectFit: e.target.value })}
                                                    className="w-full px-2 py-1 border rounded-lg"
                                                >
                                                    <option value="contain">Contain (Ornamen Utuh)</option>
                                                    <option value="cover">Cover (Penuh)</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Radius Sudut (px)</label>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    max="120"
                                                    value={activeLayer.style?.borderRadius ?? 0}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { borderRadius: Number(e.target.value) })}
                                                    className="w-full px-2 py-1 border rounded-lg"
                                                />
                                            </div>
                                        </div>
                                        <label className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                                            <span>Efek Bayangan (Drop Shadow)</span>
                                            <input
                                                type="checkbox"
                                                checked={Boolean(activeLayer.style?.shadow)}
                                                onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { shadow: e.target.checked })}
                                            />
                                        </label>
                                        <div className="grid grid-cols-2 gap-2">
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Filter Warna</label>
                                                <select
                                                    value={activeLayer.style?.filterPreset || 'none'}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { filterPreset: e.target.value })}
                                                    className="w-full px-2 py-1 border rounded-lg"
                                                >
                                                    {LAYER_FILTER_OPTIONS.map((f) => (
                                                        <option key={f.key} value={f.key}>{f.label}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Blend Mode</label>
                                                <select
                                                    value={activeLayer.style?.blendMode || 'normal'}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { blendMode: e.target.value })}
                                                    className="w-full px-2 py-1 border rounded-lg"
                                                >
                                                    <option value="normal">Normal</option>
                                                    <option value="multiply">Multiply (Transparan Putih)</option>
                                                    <option value="screen">Screen (Transparan Hitam)</option>
                                                    <option value="overlay">Overlay</option>
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {activeLayer.type === 'shape' && (
                                    <div className="space-y-2.5 pt-2 border-t">
                                        <div className="grid grid-cols-2 gap-2">
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Bentuk</label>
                                                <select
                                                    value={activeLayer.style?.shapeType || 'rectangle'}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { shapeType: e.target.value })}
                                                    className="w-full px-2 py-1 border rounded-lg"
                                                >
                                                    <option value="rectangle">Kotak / Kartu</option>
                                                    <option value="arch">Kubah / Arch</option>
                                                    <option value="circle">Lingkaran / Oval</option>
                                                    <option value="pill">Kapsul / Pill</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Mode Isi</label>
                                                <select
                                                    value={activeLayer.style?.bgMode || 'solid'}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { bgMode: e.target.value })}
                                                    className="w-full px-2 py-1 border rounded-lg"
                                                >
                                                    <option value="solid">Warna Solid</option>
                                                    <option value="gradient">Gradasi 2 Warna</option>
                                                </select>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Warna Isi 1</label>
                                                <input
                                                    type="color"
                                                    value={activeLayer.style?.bgColor?.startsWith('#') ? activeLayer.style.bgColor : '#ffffff'}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { bgColor: e.target.value })}
                                                    className="w-full h-8 border rounded"
                                                />
                                            </div>
                                            {activeLayer.style?.bgMode === 'gradient' ? (
                                                <div>
                                                    <label className="block text-[11px] text-slate-500">Warna Isi 2</label>
                                                    <input
                                                        type="color"
                                                        value={activeLayer.style?.bgGradientTo || '#D4AF37'}
                                                        onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { bgGradientTo: e.target.value })}
                                                        className="w-full h-8 border rounded"
                                                    />
                                                </div>
                                            ) : (
                                                <div>
                                                    <label className="block text-[11px] text-slate-500">Warna Border</label>
                                                    <input
                                                        type="color"
                                                        value={activeLayer.style?.borderColor || '#D4AF37'}
                                                        onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { borderColor: e.target.value })}
                                                        className="w-full h-8 border rounded"
                                                    />
                                                </div>
                                            )}
                                        </div>
                                        <div className="grid grid-cols-3 gap-2">
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Radius</label>
                                                <input
                                                    type="number"
                                                    value={activeLayer.style?.borderRadius ?? 16}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { borderRadius: Number(e.target.value) })}
                                                    className="w-full px-1.5 py-1 border rounded-lg"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Tebal Garis</label>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    max="16"
                                                    value={activeLayer.style?.borderWidth ?? 1}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { borderWidth: Number(e.target.value) })}
                                                    className="w-full px-1.5 py-1 border rounded-lg"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Blur Kaca</label>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    max="24"
                                                    value={activeLayer.style?.backdropBlur ?? 0}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { backdropBlur: Number(e.target.value) })}
                                                    className="w-full px-1.5 py-1 border rounded-lg"
                                                />
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2 items-center">
                                            <select
                                                value={activeLayer.style?.borderStyle || 'solid'}
                                                onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { borderStyle: e.target.value })}
                                                className="px-2 py-1 border rounded-lg"
                                            >
                                                <option value="solid">Garis Solid</option>
                                                <option value="dashed">Garis Putus</option>
                                                <option value="double">Garis Ganda</option>
                                            </select>
                                            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                                                <input
                                                    type="checkbox"
                                                    checked={Boolean(activeLayer.style?.shadow)}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { shadow: e.target.checked })}
                                                />
                                                <span>Bayangan</span>
                                            </label>
                                        </div>
                                    </div>
                                )}

                                {activeLayer.type === 'divider' && (
                                    <div className="space-y-2.5 pt-2 border-t">
                                        <div className="grid grid-cols-2 gap-2">
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Warna Garis</label>
                                                <input
                                                    type="color"
                                                    value={activeLayer.style?.lineColor || '#D4AF37'}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { lineColor: e.target.value })}
                                                    className="w-full h-8 border rounded"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Tebal (px)</label>
                                                <input
                                                    type="number"
                                                    min="1"
                                                    max="10"
                                                    value={activeLayer.style?.lineWidth ?? 2}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { lineWidth: Number(e.target.value) })}
                                                    className="w-full px-2 py-1 border rounded-lg"
                                                />
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2 items-center">
                                            <select
                                                value={activeLayer.style?.lineStyle || 'solid'}
                                                onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { lineStyle: e.target.value })}
                                                className="px-2 py-1 border rounded-lg"
                                            >
                                                <option value="solid">Solid</option>
                                                <option value="dashed">Putus-putus</option>
                                                <option value="dotted">Titik-titik</option>
                                                <option value="double">Ganda</option>
                                            </select>
                                            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                                                <input
                                                    type="checkbox"
                                                    checked={activeLayer.style?.withDiamond !== false}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { withDiamond: e.target.checked })}
                                                />
                                                <span>Diamond Tengah</span>
                                            </label>
                                        </div>
                                    </div>
                                )}

                                {activeLayer.type === 'button' && (
                                    <div className="space-y-2 pt-2 border-t">
                                        <div>
                                            <label className="block text-[11px] text-slate-500">Label Tombol</label>
                                            <input
                                                type="text"
                                                value={activeLayer.text || ''}
                                                onChange={(e) => handleUpdateLayer(activeSection.id, activeLayer.id, { text: e.target.value })}
                                                className="w-full px-2 py-1 border rounded-lg"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] text-slate-500">Aksi Tombol</label>
                                            <select
                                                value={activeLayer.action || 'open_invitation'}
                                                onChange={(e) => handleUpdateLayer(activeSection.id, activeLayer.id, { action: e.target.value })}
                                                className="w-full px-2 py-1 border rounded-lg"
                                            >
                                                <option value="open_invitation">Buka Undangan</option>
                                                <option value="external_url">Buka Link Eksternal</option>
                                            </select>
                                        </div>
                                        {activeLayer.action === 'external_url' && (
                                            <input
                                                type="url"
                                                placeholder="https://..."
                                                value={activeLayer.url || ''}
                                                onChange={(e) => handleUpdateLayer(activeSection.id, activeLayer.id, { url: e.target.value })}
                                                className="w-full px-2 py-1 border rounded-lg"
                                            />
                                        )}
                                        <div className="grid grid-cols-2 gap-2">
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Warna Tombol</label>
                                                <input
                                                    type="color"
                                                    value={activeLayer.style?.bgColor || '#B08D57'}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { bgColor: e.target.value })}
                                                    className="w-full h-8 border rounded"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Warna Teks</label>
                                                <input
                                                    type="color"
                                                    value={activeLayer.style?.textColor || '#FFFFFF'}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { textColor: e.target.value })}
                                                    className="w-full h-8 border rounded"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <button
                                    type="button"
                                    onClick={() => deleteLayer(activeSection.id, activeLayer.id)}
                                    className="w-full py-2 rounded-xl bg-red-50 text-red-600 font-bold hover:bg-red-100 mt-4"
                                >
                                    Hapus Layer Ini
                                </button>
                            </>
                        )}

                        {/* SECTION INSPECTOR */}
                        {inspectorMode === 'section' && activeSection && (() => {
                            const cfg = activeSection.config || {};
                            const secId = activeSection.id;
                            return (
                            <>
                                {/* Sub-tabs: Konten & Daftar vs Desain & Background */}
                                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
                                    <button
                                        type="button"
                                        onClick={() => setSectionInspectorTab('content')}
                                        className={`py-1.5 rounded-lg text-[11px] font-bold transition ${sectionInspectorTab === 'content' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-500'}`}
                                    >
                                        Konten &amp; Daftar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setSectionInspectorTab('design')}
                                        className={`py-1.5 rounded-lg text-[11px] font-bold transition ${sectionInspectorTab === 'design' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-500'}`}
                                    >
                                        Desain &amp; Background
                                    </button>
                                </div>

                                {sectionInspectorTab === 'design' && (
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between">
                                            <span className="font-semibold text-slate-600">Tampilkan Blok Ini</span>
                                            <input
                                                type="checkbox"
                                                checked={activeSection.visible !== false}
                                                onChange={(e) => updateSection(secId, { visible: e.target.checked })}
                                            />
                                        </div>

                                        <div>
                                            <label className="block font-semibold text-slate-600 mb-1">Label Blok</label>
                                            <input
                                                type="text"
                                                value={activeSection.label || ''}
                                                onChange={(e) => updateSection(secId, { label: e.target.value })}
                                                className="w-full px-2.5 py-1.5 border rounded-lg"
                                            />
                                        </div>

                                        <div className="grid grid-cols-3 gap-1.5">
                                            {[
                                                { key: 'left', icon: 'format_align_left', label: 'Kiri' },
                                                { key: 'center', icon: 'format_align_center', label: 'Tengah' },
                                                { key: 'right', icon: 'format_align_right', label: 'Kanan' },
                                            ].map((al) => (
                                                <button
                                                    key={al.key}
                                                    type="button"
                                                    onClick={() => updateSection(secId, { align: al.key })}
                                                    className={`py-1.5 rounded-lg border flex items-center justify-center gap-1 text-[11px] font-semibold ${(activeSection.align || 'center') === al.key ? 'bg-emerald-50 border-emerald-500 text-emerald-800' : 'border-slate-200 text-slate-600'}`}
                                                >
                                                    <span className="material-icons text-xs">{al.icon}</span>
                                                    <span>{al.label}</span>
                                                </button>
                                            ))}
                                        </div>

                                        <div className="grid grid-cols-3 gap-2">
                                            <div>
                                                <label className="block text-[10px] text-slate-500">Min Height</label>
                                                <input
                                                    type="number"
                                                    value={activeSection.minHeight || 300}
                                                    onChange={(e) => updateSection(secId, { minHeight: Number(e.target.value) })}
                                                    className="w-full px-2 py-1 border rounded-lg"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[10px] text-slate-500">Pad Atas/Bwh</label>
                                                <input
                                                    type="number"
                                                    value={activeSection.paddingY ?? 44}
                                                    onChange={(e) => updateSection(secId, { paddingY: Number(e.target.value) })}
                                                    className="w-full px-2 py-1 border rounded-lg"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[10px] text-slate-500">Pad Kiri/Knn</label>
                                                <input
                                                    type="number"
                                                    value={activeSection.paddingX ?? 0}
                                                    onChange={(e) => updateSection(secId, { paddingX: Number(e.target.value) })}
                                                    className="w-full px-2 py-1 border rounded-lg"
                                                />
                                            </div>
                                        </div>

                                        {/* Background Mode & Colors */}
                                        <div className="space-y-2 pt-2 border-t">
                                            <div className="flex items-center justify-between">
                                                <span className="font-semibold text-slate-600">Mode Background</span>
                                                <select
                                                    value={activeSection.bgMode || 'solid'}
                                                    onChange={(e) => updateSection(secId, { bgMode: e.target.value })}
                                                    className="px-2 py-1 border rounded-lg text-[11px]"
                                                >
                                                    <option value="solid">Warna Solid</option>
                                                    <option value="gradient">Gradasi (Gradient)</option>
                                                </select>
                                            </div>

                                            <div className="grid grid-cols-2 gap-2">
                                                <div>
                                                    <label className="block text-[10px] text-slate-500">
                                                        {activeSection.bgMode === 'gradient' ? 'Warna Awal' : 'Background Blok'}
                                                    </label>
                                                    <div className="flex gap-1">
                                                        <input
                                                            type="color"
                                                            value={activeSection.bgColor || design.theme.bgColor}
                                                            onChange={(e) => updateSection(secId, { bgColor: e.target.value })}
                                                            className="w-full h-8 border rounded"
                                                        />
                                                        {activeSection.bgColor && (
                                                            <button type="button" onClick={() => updateSection(secId, { bgColor: '' })} className="px-1.5 text-[10px] border rounded">
                                                                Reset
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>

                                                {activeSection.bgMode === 'gradient' ? (
                                                    <div>
                                                        <label className="block text-[10px] text-slate-500">Warna Tujuan</label>
                                                        <input
                                                            type="color"
                                                            value={activeSection.bgGradientTo || design.theme.primaryColor}
                                                            onChange={(e) => updateSection(secId, { bgGradientTo: e.target.value })}
                                                            className="w-full h-8 border rounded"
                                                        />
                                                    </div>
                                                ) : (
                                                    <div>
                                                        <label className="block text-[10px] text-slate-500">Warna Teks</label>
                                                        <div className="flex gap-1">
                                                            <input
                                                                type="color"
                                                                value={activeSection.textColor || design.theme.textColor}
                                                                onChange={(e) => updateSection(secId, { textColor: e.target.value })}
                                                                className="w-full h-8 border rounded"
                                                            />
                                                            {activeSection.textColor && (
                                                                <button type="button" onClick={() => updateSection(secId, { textColor: '' })} className="px-1.5 text-[10px] border rounded">
                                                                    Reset
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}

                                                <div>
                                                    <label className="block text-[10px] text-slate-500">Aksen Blok</label>
                                                    <div className="flex gap-1">
                                                        <input
                                                            type="color"
                                                            value={activeSection.accentColor || design.theme.primaryColor}
                                                            onChange={(e) => updateSection(secId, { accentColor: e.target.value })}
                                                            className="w-full h-8 border rounded"
                                                        />
                                                        {activeSection.accentColor && (
                                                            <button type="button" onClick={() => updateSection(secId, { accentColor: '' })} className="px-1.5 text-[10px] border rounded">
                                                                Reset
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className="block text-[10px] text-slate-500">Warna Kartu/Box</label>
                                                    <div className="flex gap-1">
                                                        <input
                                                            type="color"
                                                            value={activeSection.cardBgColor || design.theme.surfaceColor}
                                                            onChange={(e) => updateSection(secId, { cardBgColor: e.target.value })}
                                                            className="w-full h-8 border rounded"
                                                        />
                                                        {activeSection.cardBgColor && (
                                                            <button type="button" onClick={() => updateSection(secId, { cardBgColor: '' })} className="px-1.5 text-[10px] border rounded">
                                                                Reset
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {activeSection.bgMode === 'gradient' && (
                                                <div className="grid grid-cols-2 gap-2">
                                                    <div>
                                                        <label className="block text-[10px] text-slate-500">Sudut Gradasi (°)</label>
                                                        <input
                                                            type="number"
                                                            value={activeSection.bgGradientAngle ?? 135}
                                                            onChange={(e) => updateSection(secId, { bgGradientAngle: Number(e.target.value) })}
                                                            className="w-full px-2 py-1 border rounded-lg"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-[10px] text-slate-500">Warna Teks</label>
                                                        <input
                                                            type="color"
                                                            value={activeSection.textColor || design.theme.textColor}
                                                            onChange={(e) => updateSection(secId, { textColor: e.target.value })}
                                                            className="w-full h-8 border rounded"
                                                        />
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {/* Background Image */}
                                        <div className="space-y-2 pt-2 border-t">
                                            <label className="block font-semibold text-slate-600">Gambar Background Blok</label>
                                            <div className="flex gap-2">
                                                <label className="flex-1 py-2 px-3 rounded-xl bg-slate-800 text-white text-center font-semibold cursor-pointer hover:bg-slate-900">
                                                    Upload BG Blok
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        className="hidden"
                                                        onChange={(e) =>
                                                            handleUploadImageForField(e.target.files?.[0], (url) =>
                                                                updateSection(secId, { bgImage: url })
                                                            )
                                                        }
                                                    />
                                                </label>
                                                {activeSection.bgImage && (
                                                    <button
                                                        type="button"
                                                        onClick={() => updateSection(secId, { bgImage: '' })}
                                                        className="px-3 rounded-xl border border-red-200 text-red-600 font-semibold"
                                                    >
                                                        Hapus
                                                    </button>
                                                )}
                                            </div>
                                            <input
                                                type="text"
                                                placeholder="Atau tempel URL gambar background..."
                                                value={activeSection.bgImage || ''}
                                                onChange={(e) => updateSection(secId, { bgImage: e.target.value })}
                                                className="w-full px-2.5 py-1.5 border rounded-lg text-[11px]"
                                            />
                                            {activeSection.bgImage && (
                                                <div className="space-y-2">
                                                    <div className="grid grid-cols-2 gap-2">
                                                        <div>
                                                            <label className="block text-[10px] text-slate-500">Ukuran BG</label>
                                                            <select
                                                                value={activeSection.bgSize || 'cover'}
                                                                onChange={(e) => updateSection(secId, { bgSize: e.target.value })}
                                                                className="w-full px-2 py-1 border rounded-lg"
                                                            >
                                                                <option value="cover">Cover (Penuh)</option>
                                                                <option value="contain">Contain (Utuh)</option>
                                                            </select>
                                                        </div>
                                                        <div>
                                                            <label className="block text-[10px] text-slate-500">Posisi BG</label>
                                                            <select
                                                                value={activeSection.bgPosition || 'center'}
                                                                onChange={(e) => updateSection(secId, { bgPosition: e.target.value })}
                                                                className="w-full px-2 py-1 border rounded-lg"
                                                            >
                                                                <option value="center">Tengah</option>
                                                                <option value="top">Atas</option>
                                                                <option value="bottom">Bawah</option>
                                                            </select>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <input
                                                            type="color"
                                                            value={activeSection.bgOverlayColor || '#000000'}
                                                            onChange={(e) => updateSection(secId, { bgOverlayColor: e.target.value })}
                                                            className="w-9 h-7 border rounded shrink-0"
                                                            title="Warna Overlay"
                                                        />
                                                        <div className="flex-1">
                                                            <label className="block text-[10px] text-slate-500">Overlay ({Math.round((activeSection.bgOverlay ?? 0.25) * 100)}%)</label>
                                                            <input
                                                                type="range"
                                                                min="0"
                                                                max="0.9"
                                                                step="0.05"
                                                                value={activeSection.bgOverlay ?? 0.25}
                                                                onChange={(e) => updateSection(secId, { bgOverlay: Number(e.target.value) })}
                                                                className="w-full"
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {/* Border Blok */}
                                        <div className="space-y-2 pt-2 border-t">
                                            <label className="block font-semibold text-slate-600">Garis Bingkai (Border Blok)</label>
                                            <div className="grid grid-cols-2 gap-2">
                                                <select
                                                    value={activeSection.borderStyle || 'none'}
                                                    onChange={(e) => updateSection(secId, { borderStyle: e.target.value })}
                                                    className="px-2 py-1 border rounded-lg"
                                                >
                                                    <option value="none">Tanpa Border</option>
                                                    <option value="solid">Garis Solid</option>
                                                    <option value="dashed">Garis Putus</option>
                                                    <option value="double">Garis Ganda</option>
                                                </select>
                                                <input
                                                    type="color"
                                                    value={activeSection.borderColor || design.theme.secondaryColor}
                                                    onChange={(e) => updateSection(secId, { borderColor: e.target.value })}
                                                    className="w-full h-8 border rounded"
                                                />
                                                <input
                                                    type="number"
                                                    min="0"
                                                    max="16"
                                                    placeholder="Tebal (px)"
                                                    value={activeSection.borderWidth ?? 2}
                                                    onChange={(e) => updateSection(secId, { borderWidth: Number(e.target.value) })}
                                                    className="px-2 py-1 border rounded-lg"
                                                />
                                                <input
                                                    type="number"
                                                    min="0"
                                                    max="60"
                                                    placeholder="Radius (px)"
                                                    value={activeSection.borderRadius ?? 0}
                                                    onChange={(e) => updateSection(secId, { borderRadius: Number(e.target.value) })}
                                                    className="px-2 py-1 border rounded-lg"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {sectionInspectorTab === 'content' && (
                                    <div className="space-y-3">
                                        {['cover', 'hero', 'couple'].includes(activeSection.type) && (
                                            <div>
                                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Bentuk Bingkai Foto</label>
                                                <select
                                                    value={cfg.photoShape || 'arch'}
                                                    onChange={(e) => updateSectionConfig(secId, { photoShape: e.target.value })}
                                                    className="w-full px-2.5 py-1.5 border rounded-lg"
                                                >
                                                    {PHOTO_SHAPE_OPTIONS.map((o) => (
                                                        <option key={o.key} value={o.key}>{o.label}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        )}

                                        {['cover', 'hero'].includes(activeSection.type) && (
                                            <>
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Teks Eyebrow Atas</label>
                                                    <input
                                                        type="text"
                                                        value={cfg.eyebrow || ''}
                                                        onChange={(e) => updateSectionConfig(secId, { eyebrow: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Override Judul (Opsional)</label>
                                                    <input
                                                        type="text"
                                                        placeholder="Kosongkan untuk {{couple_title}}"
                                                        value={cfg.titleOverride || ''}
                                                        onChange={(e) => updateSectionConfig(secId, { titleOverride: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                            </>
                                        )}

                                        {activeSection.type === 'cover' && (
                                            <>
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Label Tamu</label>
                                                    <input
                                                        type="text"
                                                        value={cfg.guestLabel ?? 'Kepada Yth. Bapak/Ibu/Saudara/i:'}
                                                        onChange={(e) => updateSectionConfig(secId, { guestLabel: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                                <label className="flex items-center justify-between font-semibold text-slate-600">
                                                    <span>Tampilkan Kotak Nama Tamu</span>
                                                    <input
                                                        type="checkbox"
                                                        checked={cfg.showGuestName !== false}
                                                        onChange={(e) => updateSectionConfig(secId, { showGuestName: e.target.checked })}
                                                    />
                                                </label>
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Teks Tombol Buka</label>
                                                    <input
                                                        type="text"
                                                        value={cfg.buttonText || 'Buka Undangan'}
                                                        onChange={(e) => updateSectionConfig(secId, { buttonText: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                                <div className="grid grid-cols-2 gap-2">
                                                    <div>
                                                        <label className="block text-[10px] text-slate-500">Warna Tombol</label>
                                                        <input
                                                            type="color"
                                                            value={cfg.buttonBgColor || design.theme.primaryColor}
                                                            onChange={(e) => updateSectionConfig(secId, { buttonBgColor: e.target.value })}
                                                            className="w-full h-8 border rounded"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-[10px] text-slate-500">Teks Tombol</label>
                                                        <input
                                                            type="color"
                                                            value={cfg.buttonTextColor || '#FFFFFF'}
                                                            onChange={(e) => updateSectionConfig(secId, { buttonTextColor: e.target.value })}
                                                            className="w-full h-8 border rounded"
                                                        />
                                                    </div>
                                                </div>
                                            </>
                                        )}

                                        {activeSection.type === 'hero' && (
                                            <>
                                                <label className="flex items-center justify-between font-semibold text-slate-600">
                                                    <span>Tampilkan Badge Tanggal</span>
                                                    <input
                                                        type="checkbox"
                                                        checked={cfg.showDateBadge !== false}
                                                        onChange={(e) => updateSectionConfig(secId, { showDateBadge: e.target.checked })}
                                                    />
                                                </label>
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Override Salam Pembuka</label>
                                                    <input
                                                        type="text"
                                                        placeholder="Kosongkan untuk ikut Data Klien"
                                                        value={cfg.greetingOverride || ''}
                                                        onChange={(e) => updateSectionConfig(secId, { greetingOverride: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Override Kalimat Pembuka</label>
                                                    <textarea
                                                        rows={2}
                                                        placeholder="Kosongkan untuk ikut Data Klien"
                                                        value={cfg.openingTextOverride || ''}
                                                        onChange={(e) => updateSectionConfig(secId, { openingTextOverride: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                            </>
                                        )}

                                        {activeSection.type === 'quote' && (
                                            <>
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Gaya Kutipan</label>
                                                    <select
                                                        value={cfg.quoteStyle || 'minimal'}
                                                        onChange={(e) => updateSectionConfig(secId, { quoteStyle: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                                    >
                                                        <option value="minimal">Minimalis Tanpa Kotak</option>
                                                        <option value="card">Di Dalam Kartu</option>
                                                    </select>
                                                </div>
                                                <label className="flex items-center justify-between font-semibold text-slate-600">
                                                    <span>Tampilkan Ikon Kutipan</span>
                                                    <input
                                                        type="checkbox"
                                                        checked={cfg.showOrnament !== false}
                                                        onChange={(e) => updateSectionConfig(secId, { showOrnament: e.target.checked })}
                                                    />
                                                </label>
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Isi Kutipan / Ayat (Opsional)</label>
                                                    <textarea
                                                        rows={3}
                                                        placeholder="Kosongkan untuk ikut Data Klien"
                                                        value={cfg.quoteText || ''}
                                                        onChange={(e) => updateSectionConfig(secId, { quoteText: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Sumber Kutipan</label>
                                                    <input
                                                        type="text"
                                                        placeholder="Misal: QS. Ar-Rum : 21"
                                                        value={cfg.quoteSource || ''}
                                                        onChange={(e) => updateSectionConfig(secId, { quoteSource: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                            </>
                                        )}

                                        {['couple', 'countdown', 'events', 'story', 'gallery', 'gift', 'rsvp'].includes(activeSection.type) && (
                                            <div>
                                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Judul Bagian</label>
                                                <input
                                                    type="text"
                                                    value={cfg.sectionTitle || ''}
                                                    onChange={(e) => updateSectionConfig(secId, { sectionTitle: e.target.value })}
                                                    className="w-full px-2.5 py-1.5 border rounded-lg"
                                                />
                                            </div>
                                        )}

                                        {activeSection.type === 'couple' && (
                                            <>
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Subjudul (Opsional)</label>
                                                    <input
                                                        type="text"
                                                        value={cfg.subtitle || ''}
                                                        onChange={(e) => updateSectionConfig(secId, { subtitle: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Tata Letak Mempelai</label>
                                                    <select
                                                        value={cfg.layout || 'stacked'}
                                                        onChange={(e) => updateSectionConfig(secId, { layout: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                                    >
                                                        <option value="stacked">Vertikal (Atas - Bawah)</option>
                                                        <option value="grid">Sejajar 2 Kolom (Kiri - Kanan)</option>
                                                    </select>
                                                </div>
                                            </>
                                        )}

                                        {/* COUNTDOWN COMPLETE EDITOR */}
                                        {activeSection.type === 'countdown' && (
                                            <div className="space-y-2.5 pt-2 border-t">
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Subjudul Atas</label>
                                                    <input
                                                        type="text"
                                                        value={cfg.subtitle ?? 'Save The Date'}
                                                        onChange={(e) => updateSectionConfig(secId, { subtitle: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-[11px] font-bold text-emerald-800 mb-1">Tanggal &amp; Waktu Target Hitung Mundur</label>
                                                    <input
                                                        type="datetime-local"
                                                        value={cfg.targetDatetime || ''}
                                                        onChange={(e) => updateSectionConfig(secId, { targetDatetime: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border border-emerald-300 rounded-lg bg-emerald-50/40"
                                                    />
                                                    <p className="text-[10px] text-slate-400 mt-0.5">Kosongkan bila ingin mengikuti Tanggal Acara Utama klien.</p>
                                                </div>
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Gaya Kotak Countdown</label>
                                                    <select
                                                        value={cfg.boxStyle || 'glass'}
                                                        onChange={(e) => updateSectionConfig(secId, { boxStyle: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                                    >
                                                        <option value="glass">Transparan (Glass)</option>
                                                        <option value="solid">Warna Penuh (Solid)</option>
                                                        <option value="outline">Garis Tepi (Outline)</option>
                                                    </select>
                                                </div>
                                                <label className="flex items-center justify-between font-semibold text-slate-600">
                                                    <span>Tampilkan Kotak Detik</span>
                                                    <input
                                                        type="checkbox"
                                                        checked={cfg.showSeconds !== false}
                                                        onChange={(e) => updateSectionConfig(secId, { showSeconds: e.target.checked })}
                                                    />
                                                </label>
                                                <div className="grid grid-cols-2 gap-1.5">
                                                    <input
                                                        type="text"
                                                        placeholder="Label Hari"
                                                        value={cfg.daysLabel ?? 'Hari'}
                                                        onChange={(e) => updateSectionConfig(secId, { daysLabel: e.target.value })}
                                                        className="px-2 py-1 border rounded-lg"
                                                    />
                                                    <input
                                                        type="text"
                                                        placeholder="Label Jam"
                                                        value={cfg.hoursLabel ?? 'Jam'}
                                                        onChange={(e) => updateSectionConfig(secId, { hoursLabel: e.target.value })}
                                                        className="px-2 py-1 border rounded-lg"
                                                    />
                                                    <input
                                                        type="text"
                                                        placeholder="Label Menit"
                                                        value={cfg.minutesLabel ?? 'Menit'}
                                                        onChange={(e) => updateSectionConfig(secId, { minutesLabel: e.target.value })}
                                                        className="px-2 py-1 border rounded-lg"
                                                    />
                                                    <input
                                                        type="text"
                                                        placeholder="Label Detik"
                                                        value={cfg.secondsLabel ?? 'Detik'}
                                                        onChange={(e) => updateSectionConfig(secId, { secondsLabel: e.target.value })}
                                                        className="px-2 py-1 border rounded-lg"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Pesan Saat Waktu Tiba (Opsional)</label>
                                                    <input
                                                        type="text"
                                                        placeholder="Misal: Acara Sedang Berlangsung"
                                                        value={cfg.expiredText || ''}
                                                        onChange={(e) => updateSectionConfig(secId, { expiredText: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                            </div>
                                        )}

                                        {/* EVENTS LIST EDITOR */}
                                        {activeSection.type === 'events' && (
                                            <div className="space-y-2.5 pt-2 border-t">
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Teks Tombol Maps</label>
                                                    <input
                                                        type="text"
                                                        value={cfg.buttonText || 'Buka Google Maps'}
                                                        onChange={(e) => updateSectionConfig(secId, { buttonText: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                                <label className="flex items-center justify-between font-bold text-emerald-800 bg-emerald-50 p-2 rounded-lg">
                                                    <span>Pakai Daftar Acara Khusus Blok Ini</span>
                                                    <input
                                                        type="checkbox"
                                                        checked={Boolean(cfg.useBlockItems)}
                                                        onChange={(e) => {
                                                            const checked = e.target.checked;
                                                            updateSectionConfig(secId, {
                                                                useBlockItems: checked,
                                                                items: cfg.items?.length ? cfg.items : DEFAULT_CLIENT_DATA.events,
                                                            });
                                                        }}
                                                    />
                                                </label>
                                                {cfg.useBlockItems && (
                                                    <div className="space-y-2">
                                                        {(cfg.items || []).map((ev, idx) => (
                                                            <div key={idx} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5">
                                                                <div className="flex justify-between items-center font-bold">
                                                                    <span>Acara #{idx + 1}</span>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => updateSectionConfig(secId, { items: cfg.items.filter((_, i) => i !== idx) })}
                                                                        className="text-red-500 text-[10px]"
                                                                    >
                                                                        Hapus
                                                                    </button>
                                                                </div>
                                                                <input
                                                                    type="text"
                                                                    placeholder="Judul Acara"
                                                                    value={ev.title || ''}
                                                                    onChange={(e) => {
                                                                        const next = [...cfg.items];
                                                                        next[idx] = { ...ev, title: e.target.value };
                                                                        updateSectionConfig(secId, { items: next });
                                                                    }}
                                                                    className="w-full px-2 py-1 bg-white border rounded"
                                                                />
                                                                <input
                                                                    type="date"
                                                                    value={ev.date || ''}
                                                                    onChange={(e) => {
                                                                        const next = [...cfg.items];
                                                                        next[idx] = { ...ev, date: e.target.value };
                                                                        updateSectionConfig(secId, { items: next });
                                                                    }}
                                                                    className="w-full px-2 py-1 bg-white border rounded"
                                                                />
                                                                <div className="grid grid-cols-2 gap-1">
                                                                    <input
                                                                        type="text"
                                                                        placeholder="Jam Mulai"
                                                                        value={ev.time_start || ''}
                                                                        onChange={(e) => {
                                                                            const next = [...cfg.items];
                                                                            next[idx] = { ...ev, time_start: e.target.value };
                                                                            updateSectionConfig(secId, { items: next });
                                                                        }}
                                                                        className="px-2 py-1 bg-white border rounded"
                                                                    />
                                                                    <input
                                                                        type="text"
                                                                        placeholder="Jam Selesai"
                                                                        value={ev.time_end || ''}
                                                                        onChange={(e) => {
                                                                            const next = [...cfg.items];
                                                                            next[idx] = { ...ev, time_end: e.target.value };
                                                                            updateSectionConfig(secId, { items: next });
                                                                        }}
                                                                        className="px-2 py-1 bg-white border rounded"
                                                                    />
                                                                </div>
                                                                <input
                                                                    type="text"
                                                                    placeholder="Tempat / Gedung"
                                                                    value={ev.venue || ''}
                                                                    onChange={(e) => {
                                                                        const next = [...cfg.items];
                                                                        next[idx] = { ...ev, venue: e.target.value };
                                                                        updateSectionConfig(secId, { items: next });
                                                                    }}
                                                                    className="w-full px-2 py-1 bg-white border rounded"
                                                                />
                                                                <input
                                                                    type="text"
                                                                    placeholder="Alamat"
                                                                    value={ev.address || ''}
                                                                    onChange={(e) => {
                                                                        const next = [...cfg.items];
                                                                        next[idx] = { ...ev, address: e.target.value };
                                                                        updateSectionConfig(secId, { items: next });
                                                                    }}
                                                                    className="w-full px-2 py-1 bg-white border rounded"
                                                                />
                                                                <input
                                                                    type="url"
                                                                    placeholder="Link Google Maps"
                                                                    value={ev.maps_url || ''}
                                                                    onChange={(e) => {
                                                                        const next = [...cfg.items];
                                                                        next[idx] = { ...ev, maps_url: e.target.value };
                                                                        updateSectionConfig(secId, { items: next });
                                                                    }}
                                                                    className="w-full px-2 py-1 bg-white border rounded"
                                                                />
                                                            </div>
                                                        ))}
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                updateSectionConfig(secId, {
                                                                    items: [
                                                                        ...(cfg.items || []),
                                                                        { title: 'Acara Baru', date: '2026-12-20', time_start: '09:00 WIB', time_end: '11:00 WIB', venue: 'Lokasi Acara', address: '', maps_url: '' },
                                                                    ],
                                                                })
                                                            }
                                                            className="w-full py-1.5 rounded-lg bg-emerald-700 text-white font-bold"
                                                        >
                                                            + Tambah Acara ke Daftar
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* STORY LIST EDITOR */}
                                        {activeSection.type === 'story' && (
                                            <div className="space-y-2.5 pt-2 border-t">
                                                <label className="flex items-center justify-between font-bold text-emerald-800 bg-emerald-50 p-2 rounded-lg">
                                                    <span>Pakai Daftar Cerita Khusus Blok Ini</span>
                                                    <input
                                                        type="checkbox"
                                                        checked={Boolean(cfg.useBlockItems)}
                                                        onChange={(e) =>
                                                            updateSectionConfig(secId, {
                                                                useBlockItems: e.target.checked,
                                                                items: cfg.items?.length ? cfg.items : DEFAULT_CLIENT_DATA.stories,
                                                            })
                                                        }
                                                    />
                                                </label>
                                                {cfg.useBlockItems && (
                                                    <div className="space-y-2">
                                                        {(cfg.items || []).map((st, idx) => (
                                                            <div key={idx} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5">
                                                                <div className="flex gap-1.5">
                                                                    <input
                                                                        type="text"
                                                                        placeholder="Tahun"
                                                                        value={st.year || ''}
                                                                        onChange={(e) => {
                                                                            const next = [...cfg.items];
                                                                            next[idx] = { ...st, year: e.target.value };
                                                                            updateSectionConfig(secId, { items: next });
                                                                        }}
                                                                        className="w-16 px-2 py-1 bg-white border rounded"
                                                                    />
                                                                    <input
                                                                        type="text"
                                                                        placeholder="Judul"
                                                                        value={st.title || ''}
                                                                        onChange={(e) => {
                                                                            const next = [...cfg.items];
                                                                            next[idx] = { ...st, title: e.target.value };
                                                                            updateSectionConfig(secId, { items: next });
                                                                        }}
                                                                        className="flex-1 px-2 py-1 bg-white border rounded"
                                                                    />
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => updateSectionConfig(secId, { items: cfg.items.filter((_, i) => i !== idx) })}
                                                                        className="text-red-500"
                                                                    >
                                                                        <span className="material-icons text-sm">delete</span>
                                                                    </button>
                                                                </div>
                                                                <textarea
                                                                    rows={2}
                                                                    placeholder="Deskripsi momen..."
                                                                    value={st.description || ''}
                                                                    onChange={(e) => {
                                                                        const next = [...cfg.items];
                                                                        next[idx] = { ...st, description: e.target.value };
                                                                        updateSectionConfig(secId, { items: next });
                                                                    }}
                                                                    className="w-full px-2 py-1 bg-white border rounded"
                                                                />
                                                            </div>
                                                        ))}
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                updateSectionConfig(secId, {
                                                                    items: [...(cfg.items || []), { year: '2026', title: 'Momen Baru', description: '' }],
                                                                })
                                                            }
                                                            className="w-full py-1.5 rounded-lg bg-emerald-700 text-white font-bold"
                                                        >
                                                            + Tambah Cerita
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* GALLERY EDITOR */}
                                        {activeSection.type === 'gallery' && (
                                            <div className="space-y-2.5 pt-2 border-t">
                                                <div className="grid grid-cols-2 gap-2">
                                                    <div>
                                                        <label className="block text-[10px] text-slate-500">Jumlah Kolom</label>
                                                        <select
                                                            value={cfg.columns || 2}
                                                            onChange={(e) => updateSectionConfig(secId, { columns: Number(e.target.value) })}
                                                            className="w-full px-2 py-1 border rounded-lg"
                                                        >
                                                            <option value={2}>2 Kolom</option>
                                                            <option value={3}>3 Kolom</option>
                                                        </select>
                                                    </div>
                                                    <div>
                                                        <label className="block text-[10px] text-slate-500">Rasio Foto</label>
                                                        <select
                                                            value={cfg.aspectRatio || '4/5'}
                                                            onChange={(e) => updateSectionConfig(secId, { aspectRatio: e.target.value })}
                                                            className="w-full px-2 py-1 border rounded-lg"
                                                        >
                                                            <option value="4/5">Portrait (4:5)</option>
                                                            <option value="1/1">Kotak (1:1)</option>
                                                            <option value="16/9">Landscape (16:9)</option>
                                                        </select>
                                                    </div>
                                                </div>
                                                <label className="flex items-center justify-between font-bold text-emerald-800 bg-emerald-50 p-2 rounded-lg">
                                                    <span>Pakai Galeri Khusus Blok Ini</span>
                                                    <input
                                                        type="checkbox"
                                                        checked={Boolean(cfg.useBlockItems)}
                                                        onChange={(e) => updateSectionConfig(secId, { useBlockItems: e.target.checked, items: cfg.items || [] })}
                                                    />
                                                </label>
                                                {cfg.useBlockItems && (
                                                    <div className="space-y-2">
                                                        <label className="block py-1.5 rounded-lg bg-emerald-700 text-white text-center font-bold cursor-pointer">
                                                            + Upload Foto ke Galeri Blok
                                                            <input
                                                                type="file"
                                                                accept="image/*"
                                                                className="hidden"
                                                                onChange={(e) =>
                                                                    handleUploadImageForField(
                                                                        e.target.files?.[0],
                                                                        (url) => updateSectionConfig(secId, { items: [...(cfg.items || []), { url, caption: '' }] }),
                                                                        'gallery'
                                                                    )
                                                                }
                                                            />
                                                        </label>
                                                        <div className="grid grid-cols-3 gap-1.5">
                                                            {(cfg.items || []).map((img, idx) => (
                                                                <div key={idx} className="relative aspect-square rounded border overflow-hidden group">
                                                                    <img src={getMediaUrl(img.url || img)} alt="" className="w-full h-full object-cover" />
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => updateSectionConfig(secId, { items: cfg.items.filter((_, i) => i !== idx) })}
                                                                        className="absolute top-0.5 right-0.5 bg-red-600 text-white rounded-full p-0.5"
                                                                    >
                                                                        <span className="material-icons text-[10px]">close</span>
                                                                    </button>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* GIFT LIST EDITOR */}
                                        {activeSection.type === 'gift' && (
                                            <div className="space-y-2.5 pt-2 border-t">
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Subjudul Amplop</label>
                                                    <textarea
                                                        rows={2}
                                                        value={cfg.subtitle || ''}
                                                        onChange={(e) => updateSectionConfig(secId, { subtitle: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Override Alamat Kado (Opsional)</label>
                                                    <input
                                                        type="text"
                                                        value={cfg.giftAddress || ''}
                                                        onChange={(e) => updateSectionConfig(secId, { giftAddress: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                                <label className="flex items-center justify-between font-bold text-emerald-800 bg-emerald-50 p-2 rounded-lg">
                                                    <span>Pakai Daftar Rekening Blok Ini</span>
                                                    <input
                                                        type="checkbox"
                                                        checked={Boolean(cfg.useBlockItems)}
                                                        onChange={(e) =>
                                                            updateSectionConfig(secId, {
                                                                useBlockItems: e.target.checked,
                                                                items: cfg.items?.length ? cfg.items : DEFAULT_CLIENT_DATA.gifts,
                                                            })
                                                        }
                                                    />
                                                </label>
                                                {cfg.useBlockItems && (
                                                    <div className="space-y-2">
                                                        {(cfg.items || []).map((g, idx) => (
                                                            <div key={idx} className="p-2 rounded-xl border bg-slate-50 space-y-1">
                                                                <div className="flex justify-between">
                                                                    <span className="font-bold">Rekening #{idx + 1}</span>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => updateSectionConfig(secId, { items: cfg.items.filter((_, i) => i !== idx) })}
                                                                        className="text-red-500 text-[10px]"
                                                                    >
                                                                        Hapus
                                                                    </button>
                                                                </div>
                                                                <input
                                                                    type="text"
                                                                    placeholder="Bank / E-Wallet"
                                                                    value={g.bank_name || ''}
                                                                    onChange={(e) => {
                                                                        const next = [...cfg.items];
                                                                        next[idx] = { ...g, bank_name: e.target.value };
                                                                        updateSectionConfig(secId, { items: next });
                                                                    }}
                                                                    className="w-full px-2 py-1 bg-white border rounded"
                                                                />
                                                                <input
                                                                    type="text"
                                                                    placeholder="No. Rekening"
                                                                    value={g.account_number || ''}
                                                                    onChange={(e) => {
                                                                        const next = [...cfg.items];
                                                                        next[idx] = { ...g, account_number: e.target.value };
                                                                        updateSectionConfig(secId, { items: next });
                                                                    }}
                                                                    className="w-full px-2 py-1 bg-white border rounded font-mono"
                                                                />
                                                                <input
                                                                    type="text"
                                                                    placeholder="Atas Nama"
                                                                    value={g.account_holder || ''}
                                                                    onChange={(e) => {
                                                                        const next = [...cfg.items];
                                                                        next[idx] = { ...g, account_holder: e.target.value };
                                                                        updateSectionConfig(secId, { items: next });
                                                                    }}
                                                                    className="w-full px-2 py-1 bg-white border rounded"
                                                                />
                                                            </div>
                                                        ))}
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                updateSectionConfig(secId, {
                                                                    items: [...(cfg.items || []), { bank_name: 'BSI', account_number: '', account_holder: '' }],
                                                                })
                                                            }
                                                            className="w-full py-1.5 rounded-lg bg-emerald-700 text-white font-bold"
                                                        >
                                                            + Tambah Rekening
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* RSVP EDITOR */}
                                        {activeSection.type === 'rsvp' && (
                                            <div className="space-y-2 pt-2 border-t">
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Subjudul RSVP</label>
                                                    <textarea
                                                        rows={2}
                                                        value={cfg.subtitle || ''}
                                                        onChange={(e) => updateSectionConfig(secId, { subtitle: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Teks Tombol Kirim</label>
                                                    <input
                                                        type="text"
                                                        value={cfg.submitButtonText || 'Kirim Konfirmasi & Ucapan'}
                                                        onChange={(e) => updateSectionConfig(secId, { submitButtonText: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                                <label className="flex items-center justify-between font-semibold text-slate-600">
                                                    <span>Tampilkan Statistik Kehadiran</span>
                                                    <input
                                                        type="checkbox"
                                                        checked={cfg.showStats !== false}
                                                        onChange={(e) => updateSectionConfig(secId, { showStats: e.target.checked })}
                                                    />
                                                </label>
                                                <label className="flex items-center justify-between font-semibold text-slate-600">
                                                    <span>Kolom Hubungan / Asal Tamu</span>
                                                    <input
                                                        type="checkbox"
                                                        checked={cfg.showRelationField !== false}
                                                        onChange={(e) => updateSectionConfig(secId, { showRelationField: e.target.checked })}
                                                    />
                                                </label>
                                                <label className="flex items-center justify-between font-semibold text-slate-600">
                                                    <span>Kolom Jumlah Tamu</span>
                                                    <input
                                                        type="checkbox"
                                                        checked={cfg.showGuestCount !== false}
                                                        onChange={(e) => updateSectionConfig(secId, { showGuestCount: e.target.checked })}
                                                    />
                                                </label>
                                                <label className="flex items-center justify-between font-semibold text-slate-600">
                                                    <span>Tampilkan Daftar Ucapan</span>
                                                    <input
                                                        type="checkbox"
                                                        checked={cfg.showWishesList !== false}
                                                        onChange={(e) => updateSectionConfig(secId, { showWishesList: e.target.checked })}
                                                    />
                                                </label>
                                            </div>
                                        )}

                                        {/* CLOSING EDITOR */}
                                        {activeSection.type === 'closing' && (
                                            <div className="space-y-2 pt-2 border-t">
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Judul Penutup</label>
                                                    <input
                                                        type="text"
                                                        value={cfg.thankYouTitle || 'Terima Kasih'}
                                                        onChange={(e) => updateSectionConfig(secId, { thankYouTitle: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Override Teks Penutup</label>
                                                    <textarea
                                                        rows={2}
                                                        placeholder="Kosongkan untuk ikut Data Klien"
                                                        value={cfg.closingText || ''}
                                                        onChange={(e) => updateSectionConfig(secId, { closingText: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Override Turut Mengundang</label>
                                                    <textarea
                                                        rows={2}
                                                        placeholder="Kosongkan untuk ikut Data Klien"
                                                        value={cfg.turutMengundang || ''}
                                                        onChange={(e) => updateSectionConfig(secId, { turutMengundang: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                                    />
                                                </div>
                                            </div>
                                        )}

                                        {/* UNIVERSAL CUSTOM LIST BUILDER (for custom_canvas or any section!) */}
                                        <div className="space-y-2 pt-2 border-t">
                                            <div className="flex items-center justify-between">
                                                <span className="font-bold text-slate-700">Daftar Poin / List Tambahan</span>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        updateSectionConfig(secId, {
                                                            customListItems: [
                                                                ...(cfg.customListItems || []),
                                                                { icon: 'check_circle', title: 'Poin Baru', subtitle: 'Keterangan poin...' },
                                                            ],
                                                        })
                                                    }
                                                    className="px-2 py-0.5 rounded bg-slate-800 text-white text-[10px] font-bold"
                                                >
                                                    + Tambah Poin
                                                </button>
                                            </div>
                                            {(Boolean(cfg.customListTitle) || (cfg.customListItems && cfg.customListItems.length > 0)) && (
                                                <input
                                                    type="text"
                                                    placeholder="Judul Daftar (misal: Susunan Acara / Protokol)"
                                                    value={cfg.customListTitle || ''}
                                                    onChange={(e) => updateSectionConfig(secId, { customListTitle: e.target.value })}
                                                    className="w-full px-2.5 py-1.5 border rounded-lg"
                                                />
                                            )}
                                            {(cfg.customListItems || []).map((item, idx) => (
                                                <div key={idx} className="p-2 rounded-xl border bg-slate-50 space-y-1">
                                                    <div className="flex gap-1">
                                                        <select
                                                            value={item.icon || 'check_circle'}
                                                            onChange={(e) => {
                                                                const next = [...cfg.customListItems];
                                                                next[idx] = { ...item, icon: e.target.value };
                                                                updateSectionConfig(secId, { customListItems: next });
                                                            }}
                                                            className="px-1.5 py-1 bg-white border rounded text-[10px]"
                                                        >
                                                            <option value="check_circle">Centang</option>
                                                            <option value="star">Bintang</option>
                                                            <option value="schedule">Jam</option>
                                                            <option value="favorite">Hati</option>
                                                            <option value="info">Info</option>
                                                            <option value="verified">Verified</option>
                                                        </select>
                                                        <input
                                                            type="text"
                                                            placeholder="Judul Item"
                                                            value={item.title || ''}
                                                            onChange={(e) => {
                                                                const next = [...cfg.customListItems];
                                                                next[idx] = { ...item, title: e.target.value };
                                                                updateSectionConfig(secId, { customListItems: next });
                                                            }}
                                                            className="flex-1 px-2 py-1 bg-white border rounded"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                updateSectionConfig(secId, {
                                                                    customListItems: cfg.customListItems.filter((_, i) => i !== idx),
                                                                })
                                                            }
                                                            className="text-red-500"
                                                        >
                                                            <span className="material-icons text-sm">delete</span>
                                                        </button>
                                                    </div>
                                                    <input
                                                        type="text"
                                                        placeholder="Deskripsi / Subteks"
                                                        value={item.subtitle || ''}
                                                        onChange={(e) => {
                                                            const next = [...cfg.customListItems];
                                                            next[idx] = { ...item, subtitle: e.target.value };
                                                            updateSectionConfig(secId, { customListItems: next });
                                                        }}
                                                        className="w-full px-2 py-1 bg-white border rounded"
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div className="grid grid-cols-2 gap-2 pt-3 border-t">
                                    <button
                                        type="button"
                                        onClick={() => duplicateSection(secId)}
                                        className="py-2 rounded-xl border border-slate-200 font-semibold hover:bg-slate-50"
                                    >
                                        Duplikat Blok
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => deleteSection(secId)}
                                        className="py-2 rounded-xl bg-red-50 text-red-600 font-semibold hover:bg-red-100"
                                    >
                                        Hapus Blok
                                    </button>
                                </div>
                            </>
                            );
                        })()}

                        {/* GLOBAL THEME INSPECTOR */}
                        {inspectorMode === 'theme' && (
                            <>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-600 mb-1.5">Preset Palet Warna 1-Klik</label>
                                    <div className="grid grid-cols-2 gap-1.5">
                                        {THEME_PALETTE_PRESETS.map((pal) => (
                                            <button
                                                key={pal.name}
                                                type="button"
                                                onClick={() =>
                                                    updateTheme({
                                                        primaryColor: pal.primaryColor,
                                                        secondaryColor: pal.secondaryColor,
                                                        bgColor: pal.bgColor,
                                                        surfaceColor: pal.surfaceColor,
                                                        textColor: pal.textColor,
                                                        mutedColor: pal.mutedColor,
                                                    })
                                                }
                                                className="p-2 rounded-xl border border-slate-200 hover:border-emerald-500 text-left transition bg-white"
                                            >
                                                <div className="flex items-center gap-1 mb-1">
                                                    {[pal.bgColor, pal.primaryColor, pal.secondaryColor, pal.textColor].map((hex, i) => (
                                                        <span key={i} className="w-3.5 h-3.5 rounded-full border border-slate-300" style={{ backgroundColor: hex }} />
                                                    ))}
                                                </div>
                                                <div className="text-[10px] font-bold text-slate-800 truncate">{pal.name}</div>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t">
                                    {[
                                        { key: 'primaryColor', label: 'Warna Utama' },
                                        { key: 'secondaryColor', label: 'Aksen Emas/Sekunder' },
                                        { key: 'bgColor', label: 'Background Kanvas' },
                                        { key: 'surfaceColor', label: 'Warna Kartu' },
                                        { key: 'textColor', label: 'Warna Teks' },
                                        { key: 'mutedColor', label: 'Teks Sekunder' },
                                    ].map((c) => (
                                        <div key={c.key}>
                                            <label className="block text-[11px] text-slate-600 mb-1">{c.label}</label>
                                            <input
                                                type="color"
                                                value={design.theme[c.key] || '#000000'}
                                                onChange={(e) => updateTheme({ [c.key]: e.target.value })}
                                                className="w-full h-8 border rounded"
                                            />
                                        </div>
                                    ))}
                                </div>

                                <div className="space-y-2.5 pt-2 border-t">
                                    <div>
                                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Font Kaligrafi (Nama Pasangan)</label>
                                        <select
                                            value={design.theme.scriptFont}
                                            onChange={(e) => updateTheme({ scriptFont: e.target.value })}
                                            className="w-full px-2.5 py-1.5 border rounded-lg"
                                        >
                                            {GOOGLE_FONT_OPTIONS.map((f) => (
                                                <option key={f.key} value={f.key}>{f.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Font Judul (Heading)</label>
                                        <select
                                            value={design.theme.headingFont}
                                            onChange={(e) => updateTheme({ headingFont: e.target.value })}
                                            className="w-full px-2.5 py-1.5 border rounded-lg"
                                        >
                                            {GOOGLE_FONT_OPTIONS.map((f) => (
                                                <option key={f.key} value={f.key}>{f.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Font Isi (Body)</label>
                                        <select
                                            value={design.theme.bodyFont}
                                            onChange={(e) => updateTheme({ bodyFont: e.target.value })}
                                            className="w-full px-2.5 py-1.5 border rounded-lg"
                                        >
                                            {GOOGLE_FONT_OPTIONS.map((f) => (
                                                <option key={f.key} value={f.key}>{f.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div className="space-y-2 pt-2 border-t">
                                    <label className="block font-semibold text-slate-600">Tekstur / Background Global</label>
                                    <div className="flex gap-2">
                                        <label className="flex-1 py-2 rounded-xl bg-slate-800 text-white text-center font-semibold cursor-pointer">
                                            Upload Tekstur BG
                                            <input
                                                type="file"
                                                accept="image/*"
                                                className="hidden"
                                                onChange={(e) =>
                                                    handleUploadImageForField(e.target.files?.[0], (url) => updateTheme({ globalBgImage: url }))
                                                }
                                            />
                                        </label>
                                        {design.theme.globalBgImage && (
                                            <button
                                                type="button"
                                                onClick={() => updateTheme({ globalBgImage: '' })}
                                                className="px-3 rounded-xl border border-red-200 text-red-600"
                                            >
                                                Hapus
                                            </button>
                                        )}
                                    </div>
                                    {design.theme.globalBgImage && (
                                        <div>
                                            <label className="block text-[11px] text-slate-500">Opasitas Tekstur ({Math.round((design.theme.globalBgOpacity ?? 0.12) * 100)}%)</label>
                                            <input
                                                type="range"
                                                min="0.03"
                                                max="0.6"
                                                step="0.02"
                                                value={design.theme.globalBgOpacity ?? 0.12}
                                                onChange={(e) => updateTheme({ globalBgOpacity: Number(e.target.value) })}
                                                className="w-full"
                                            />
                                        </div>
                                    )}
                                </div>

                                <div className="space-y-2 pt-2 border-t">
                                    <label className="flex items-center justify-between font-semibold text-slate-600">
                                        <span>Musik Latar (BGM Template)</span>
                                        <input
                                            type="checkbox"
                                            checked={design.music?.enabled !== false}
                                            onChange={(e) => updateMusic({ enabled: e.target.checked })}
                                        />
                                    </label>
                                    <label className="flex items-center justify-between text-[11px] text-slate-600">
                                        <span>Auto-Play + Tombol Mute</span>
                                        <input
                                            type="checkbox"
                                            checked={design.music?.autoplay !== false}
                                            onChange={(e) => updateMusic({ autoplay: e.target.checked })}
                                        />
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Judul Lagu"
                                        value={design.music?.title || ''}
                                        onChange={(e) => updateMusic({ title: e.target.value })}
                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                    />
                                    <input
                                        type="text"
                                        placeholder="URL MP3/OGG (atau upload di bawah)"
                                        value={design.music?.url || ''}
                                        onChange={(e) => updateMusic({ url: e.target.value })}
                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                    />
                                    {assets.some((a) => a.category === 'music') && (
                                        <select
                                            value=""
                                            onChange={(e) => {
                                                const ast = assets.find((a) => String(a.id) === e.target.value);
                                                if (ast) updateMusic({ url: ast.file_url, title: ast.name, enabled: true });
                                            }}
                                            className="w-full px-2.5 py-1.5 border rounded-lg"
                                        >
                                            <option value="">-- Pilih dari Galeri Audio --</option>
                                            {assets
                                                .filter((a) => a.category === 'music')
                                                .map((a) => (
                                                    <option key={a.id} value={a.id}>{a.name}</option>
                                                ))}
                                        </select>
                                    )}
                                    <label className="block py-1.5 rounded-xl bg-amber-600 text-white text-center font-semibold cursor-pointer">
                                        Upload File MP3 / Audio
                                        <input
                                            type="file"
                                            accept="audio/*"
                                            className="hidden"
                                            onChange={(e) =>
                                                handleUploadImageForField(
                                                    e.target.files?.[0],
                                                    (url) => updateMusic({ url, enabled: true }),
                                                    'music'
                                                )
                                            }
                                        />
                                    </label>
                                </div>
                            </>
                        )}
                    </div>
                </aside>
            </div>
        </div>
    );
};

export default InvitationVisualStudio;
