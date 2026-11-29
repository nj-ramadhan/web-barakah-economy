import React, { useState, useEffect, useCallback } from 'react';
import InvitationCanvasRenderer from './InvitationCanvasRenderer';
import {
    BUILTIN_ORNAMENTS,
    DEFAULT_CLIENT_DATA,
    DYNAMIC_TOKENS,
    GOOGLE_FONT_OPTIONS,
    PHOTO_SHAPE_OPTIONS,
    PHOTO_SLOT_OPTIONS,
    SECTION_LIBRARY,
    createDefaultLayer,
    createEmptySection,
} from './invitationDefaults';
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
    const [zoom, setZoom] = useState(0.95);
    const [snapEnabled, setSnapEnabled] = useState(true);
    const [dragSectionIdx, setDragSectionIdx] = useState(null);

    const [assets, setAssets] = useState([]);
    const [assetCategory, setAssetCategory] = useState('all');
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

    const deleteLayer = (secId, layerId) => {
        commitDesign((prev) => ({
            ...prev,
            sections: prev.sections.map((s) =>
                s.id === secId ? { ...s, layers: (s.layers || []).filter((l) => l.id !== layerId) } : s
            ),
        }));
        setSelectedLayerId(null);
        setInspectorMode('section');
    };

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
        const file = e.target.files?.[0];
        if (!file) return;
        setUploadingAsset(true);
        try {
            const res = await uploadInvitationAsset(file, file.name.replace(/\.[^.]+$/, ''), category);
            await loadAssets();
            if (category === 'music' && res.data?.file_url) {
                updateMusic({ url: res.data.file_url, title: res.data.name, enabled: true });
            }
        } catch (err) {
            alert('Gagal mengunggah aset template.');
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
                                            { type: 'shape', label: 'Kotak / Bingkai', icon: 'crop_square' },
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
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                                        Ornamen Siap Pakai (Drag / Klik)
                                    </p>
                                    <div className="grid grid-cols-3 gap-2">
                                        {BUILTIN_ORNAMENTS.map((orn) => (
                                            <div
                                                key={orn.id}
                                                draggable
                                                onDragStart={(e) => {
                                                    e.dataTransfer.setData(
                                                        'application/x-invitation-layer',
                                                        JSON.stringify({ type: 'image', extra: { name: orn.name, src: orn.src, w: 34, h: 20 } })
                                                    );
                                                }}
                                                onClick={() =>
                                                    addLayerToSection(activeSection?.id, 'image', {
                                                        name: orn.name,
                                                        src: orn.src,
                                                        w: 34,
                                                        h: 20,
                                                    })
                                                }
                                                title={orn.name}
                                                className="aspect-square p-1.5 rounded-xl border border-slate-200 hover:border-emerald-500 bg-slate-50 cursor-grab flex items-center justify-center"
                                            >
                                                <img src={orn.src} alt={orn.name} className="w-full h-full object-contain pointer-events-none" />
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
                                    <p className="text-xs font-bold text-emerald-900">Upload Aset Template</p>
                                    <div className="grid grid-cols-2 gap-1.5">
                                        <label className="px-2 py-1.5 rounded-lg bg-emerald-700 text-white text-[11px] font-semibold text-center cursor-pointer hover:bg-emerald-800">
                                            + Ornamen/Img
                                            <input type="file" accept="image/*" className="hidden" onChange={(e) => handleAssetUpload(e, 'ornament')} />
                                        </label>
                                        <label className="px-2 py-1.5 rounded-lg bg-slate-800 text-white text-[11px] font-semibold text-center cursor-pointer hover:bg-slate-900">
                                            + Background
                                            <input type="file" accept="image/*" className="hidden" onChange={(e) => handleAssetUpload(e, 'background')} />
                                        </label>
                                    </div>
                                    <label className="block px-2 py-1.5 rounded-lg bg-amber-600 text-white text-[11px] font-semibold text-center cursor-pointer hover:bg-amber-700">
                                        + Upload Musik MP3 (BGM)
                                        <input type="file" accept="audio/*" className="hidden" onChange={(e) => handleAssetUpload(e, 'music')} />
                                    </label>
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
                                                {DYNAMIC_TOKENS.slice(0, 8).map((tk) => (
                                                    <button
                                                        key={tk.token}
                                                        type="button"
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
                                                <label className="block text-[11px] text-slate-500">Jenis Font</label>
                                                <select
                                                    value={activeLayer.style?.fontFamily || 'script'}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { fontFamily: e.target.value })}
                                                    className="w-full px-2 py-1 border rounded-lg"
                                                >
                                                    <option value="script">Kaligrafi (Script)</option>
                                                    <option value="heading">Judul (Heading)</option>
                                                    <option value="body">Paragraf (Body)</option>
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
                                    </div>
                                )}

                                {activeLayer.type === 'image' && (
                                    <div className="space-y-3 pt-2 border-t">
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
                                    </div>
                                )}

                                {activeLayer.type === 'shape' && (
                                    <div className="space-y-2 pt-2 border-t">
                                        <div className="grid grid-cols-2 gap-2">
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Warna Isi</label>
                                                <input
                                                    type="color"
                                                    value={activeLayer.style?.bgColor?.startsWith('#') ? activeLayer.style.bgColor : '#ffffff'}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { bgColor: e.target.value })}
                                                    className="w-full h-8 border rounded"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[11px] text-slate-500">Warna Border</label>
                                                <input
                                                    type="color"
                                                    value={activeLayer.style?.borderColor || '#D4AF37'}
                                                    onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { borderColor: e.target.value })}
                                                    className="w-full h-8 border rounded"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-[11px] text-slate-500">Lengkungan Sudut (px)</label>
                                            <input
                                                type="number"
                                                value={activeLayer.style?.borderRadius ?? 16}
                                                onChange={(e) => handleUpdateLayerStyle(activeSection.id, activeLayer.id, { borderRadius: Number(e.target.value) })}
                                                className="w-full px-2 py-1 border rounded-lg"
                                            />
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
                        {inspectorMode === 'section' && activeSection && (
                            <>
                                <div>
                                    <label className="block font-semibold text-slate-600 mb-1">Label Blok</label>
                                    <input
                                        type="text"
                                        value={activeSection.label || ''}
                                        onChange={(e) => updateSection(activeSection.id, { label: e.target.value })}
                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="block text-[11px] text-slate-500">Tinggi Minimum (px)</label>
                                        <input
                                            type="number"
                                            value={activeSection.minHeight || 300}
                                            onChange={(e) => updateSection(activeSection.id, { minHeight: Number(e.target.value) })}
                                            className="w-full px-2 py-1 border rounded-lg"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] text-slate-500">Padding Atas/Bawah</label>
                                        <input
                                            type="number"
                                            value={activeSection.paddingY ?? 44}
                                            onChange={(e) => updateSection(activeSection.id, { paddingY: Number(e.target.value) })}
                                            className="w-full px-2 py-1 border rounded-lg"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="block text-[11px] text-slate-500">Warna Background</label>
                                        <div className="flex gap-1">
                                            <input
                                                type="color"
                                                value={activeSection.bgColor || design.theme.bgColor}
                                                onChange={(e) => updateSection(activeSection.id, { bgColor: e.target.value })}
                                                className="w-full h-8 border rounded"
                                            />
                                            {activeSection.bgColor && (
                                                <button
                                                    type="button"
                                                    onClick={() => updateSection(activeSection.id, { bgColor: '' })}
                                                    className="px-1.5 text-[10px] border rounded"
                                                >
                                                    Reset
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-[11px] text-slate-500">Warna Teks</label>
                                        <div className="flex gap-1">
                                            <input
                                                type="color"
                                                value={activeSection.textColor || design.theme.textColor}
                                                onChange={(e) => updateSection(activeSection.id, { textColor: e.target.value })}
                                                className="w-full h-8 border rounded"
                                            />
                                            {activeSection.textColor && (
                                                <button
                                                    type="button"
                                                    onClick={() => updateSection(activeSection.id, { textColor: '' })}
                                                    className="px-1.5 text-[10px] border rounded"
                                                >
                                                    Reset
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>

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
                                                        updateSection(activeSection.id, { bgImage: url })
                                                    )
                                                }
                                            />
                                        </label>
                                        {activeSection.bgImage && (
                                            <button
                                                type="button"
                                                onClick={() => updateSection(activeSection.id, { bgImage: '' })}
                                                className="px-3 rounded-xl border border-red-200 text-red-600 font-semibold"
                                            >
                                                Hapus
                                            </button>
                                        )}
                                    </div>
                                    {activeSection.bgImage && (
                                        <div>
                                            <label className="block text-[11px] text-slate-500">Gelap Overlay ({Math.round((activeSection.bgOverlay ?? 0.25) * 100)}%)</label>
                                            <input
                                                type="range"
                                                min="0"
                                                max="0.85"
                                                step="0.05"
                                                value={activeSection.bgOverlay ?? 0.25}
                                                onChange={(e) => updateSection(activeSection.id, { bgOverlay: Number(e.target.value) })}
                                                className="w-full"
                                            />
                                        </div>
                                    )}
                                </div>

                                {/* Section-specific config */}
                                <div className="space-y-2.5 pt-2 border-t">
                                    {['cover', 'hero', 'couple'].includes(activeSection.type) && (
                                        <div>
                                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Bentuk Bingkai Foto</label>
                                            <select
                                                value={activeSection.config?.photoShape || 'arch'}
                                                onChange={(e) => updateSectionConfig(activeSection.id, { photoShape: e.target.value })}
                                                className="w-full px-2.5 py-1.5 border rounded-lg"
                                            >
                                                {PHOTO_SHAPE_OPTIONS.map((o) => (
                                                    <option key={o.key} value={o.key}>{o.label}</option>
                                                ))}
                                            </select>
                                        </div>
                                    )}
                                    {['cover', 'hero'].includes(activeSection.type) && (
                                        <div>
                                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Teks Eyebrow Atas</label>
                                            <input
                                                type="text"
                                                value={activeSection.config?.eyebrow || ''}
                                                onChange={(e) => updateSectionConfig(activeSection.id, { eyebrow: e.target.value })}
                                                className="w-full px-2.5 py-1.5 border rounded-lg"
                                            />
                                        </div>
                                    )}
                                    {['couple', 'countdown', 'events', 'story', 'gallery', 'gift', 'rsvp'].includes(activeSection.type) && (
                                        <div>
                                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Judul Bagian</label>
                                            <input
                                                type="text"
                                                value={activeSection.config?.sectionTitle || ''}
                                                onChange={(e) => updateSectionConfig(activeSection.id, { sectionTitle: e.target.value })}
                                                className="w-full px-2.5 py-1.5 border rounded-lg"
                                            />
                                        </div>
                                    )}
                                    {['cover', 'events'].includes(activeSection.type) && (
                                        <div>
                                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Teks Tombol</label>
                                            <input
                                                type="text"
                                                value={activeSection.config?.buttonText || ''}
                                                onChange={(e) => updateSectionConfig(activeSection.id, { buttonText: e.target.value })}
                                                className="w-full px-2.5 py-1.5 border rounded-lg"
                                            />
                                        </div>
                                    )}
                                </div>

                                <div className="grid grid-cols-2 gap-2 pt-3 border-t">
                                    <button
                                        type="button"
                                        onClick={() => duplicateSection(activeSection.id)}
                                        className="py-2 rounded-xl border border-slate-200 font-semibold hover:bg-slate-50"
                                    >
                                        Duplikat Blok
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => deleteSection(activeSection.id)}
                                        className="py-2 rounded-xl bg-red-50 text-red-600 font-semibold hover:bg-red-100"
                                    >
                                        Hapus Blok
                                    </button>
                                </div>
                            </>
                        )}

                        {/* GLOBAL THEME INSPECTOR */}
                        {inspectorMode === 'theme' && (
                            <>
                                <div className="grid grid-cols-2 gap-2.5">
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
                                    <input
                                        type="text"
                                        placeholder="Judul Lagu"
                                        value={design.music?.title || ''}
                                        onChange={(e) => updateMusic({ title: e.target.value })}
                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                    />
                                    <input
                                        type="text"
                                        placeholder="URL MP3 (atau upload via tab Aset)"
                                        value={design.music?.url || ''}
                                        onChange={(e) => updateMusic({ url: e.target.value })}
                                        className="w-full px-2.5 py-1.5 border rounded-lg"
                                    />
                                    <label className="block py-1.5 rounded-xl bg-amber-600 text-white text-center font-semibold cursor-pointer">
                                        Upload File MP3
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
