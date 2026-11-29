import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import InvitationVisualStudio from '../../components/invitations/InvitationVisualStudio';
import {
    getInvitationTemplate,
    createInvitationTemplate,
    updateInvitationTemplate,
} from '../../services/invitationApi';
import { createEmptySection } from '../../components/invitations/invitationDefaults';

const TEMPLATE_CATEGORIES = [
    { key: 'floral', label: 'Floral & Romantic' },
    { key: 'islamic', label: 'Islamic & Heritage' },
    { key: 'luxury', label: 'Luxury & Royal' },
    { key: 'modern', label: 'Modern Minimalist' },
    { key: 'rustic', label: 'Rustic & Botanical' },
    { key: 'custom', label: 'Custom Studio' },
];

const AdminInvitationTemplateStudioPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEdit = Boolean(id);

    const [loading, setLoading] = useState(isEdit);
    const [saving, setSaving] = useState(false);
    const [name, setName] = useState('Template Undangan Baru');
    const [category, setCategory] = useState('custom');
    const [description, setDescription] = useState('');
    const [designConfig, setDesignConfig] = useState(null);
    const [showMetaModal, setShowMetaModal] = useState(false);

    useEffect(() => {
        if (!isEdit) {
            setDesignConfig({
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
                },
                music: { enabled: true, url: '', title: 'Instrumental Romantis' },
                sections: [
                    createEmptySection('cover'),
                    createEmptySection('hero'),
                    createEmptySection('quote'),
                    createEmptySection('couple'),
                    createEmptySection('countdown'),
                    createEmptySection('events'),
                    createEmptySection('gallery'),
                    createEmptySection('gift'),
                    createEmptySection('rsvp'),
                    createEmptySection('closing'),
                ],
            });
            return;
        }

        const load = async () => {
            setLoading(true);
            try {
                const res = await getInvitationTemplate(id);
                const tpl = res.data;
                setName(tpl.name || 'Template Undangan');
                setCategory(tpl.category || 'custom');
                setDescription(tpl.description || '');
                setDesignConfig(tpl.design_config || {});
            } catch (err) {
                alert('Gagal memuat template.');
                navigate('/dashboard/admin/invitations');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [id, isEdit, navigate]);

    const handleDesignChange = useCallback((nextDesign) => {
        setDesignConfig(nextDesign);
    }, []);

    const handleSaveTemplate = async () => {
        if (!name.trim()) {
            alert('Nama template wajib diisi.');
            return;
        }
        setSaving(true);
        try {
            const payload = {
                name: name.trim(),
                category,
                description,
                design_config: designConfig,
                is_active: true,
            };
            if (isEdit) {
                await updateInvitationTemplate(id, payload);
                alert('Master template berhasil diperbarui!');
            } else {
                const res = await createInvitationTemplate(payload);
                alert('Template baru berhasil disimpan!');
                navigate(`/dashboard/admin/invitations/template-studio/${res.data.id}`, { replace: true });
            }
        } catch (err) {
            console.error(err);
            alert('Gagal menyimpan template. Pastikan akun Anda memiliki akses menu Undangan Digital.');
        } finally {
            setSaving(false);
        }
    };

    if (loading || !designConfig) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-100">
                <div className="text-center">
                    <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
                    <p className="text-sm text-slate-600 mt-3 font-medium">Memuat Template Generator...</p>
                </div>
            </div>
        );
    }

    return (
        <>
            <Helmet>
                <title>Template Generator Undangan | Admin BAE</title>
            </Helmet>

            <InvitationVisualStudio
                initialDesign={designConfig}
                onChangeDesign={handleDesignChange}
                headerLeft={
                    <>
                        <Link
                            to="/dashboard/admin/invitations"
                            className="p-2 rounded-xl hover:bg-slate-100 text-slate-600 flex items-center"
                            title="Kembali ke Manajemen Undangan"
                        >
                            <span className="material-icons text-xl">arrow_back</span>
                        </Link>
                        <div className="min-w-0">
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Nama Template..."
                                className="text-sm font-bold text-slate-800 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-emerald-600 focus:outline-none px-1 py-0.5 w-48 sm:w-64"
                            />
                            <div className="flex items-center gap-2 text-[10px] text-slate-500 px-1">
                                <span>Studio Template Generator</span>
                                <span>•</span>
                                <button
                                    type="button"
                                    onClick={() => setShowMetaModal(true)}
                                    className="text-emerald-700 font-semibold hover:underline"
                                >
                                    Kategori: {category}
                                </button>
                            </div>
                        </div>
                    </>
                }
                headerRight={
                    <>
                        <button
                            type="button"
                            onClick={() => setShowMetaModal(true)}
                            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50"
                        >
                            Info Template
                        </button>
                        <button
                            type="button"
                            onClick={handleSaveTemplate}
                            disabled={saving}
                            className="px-4 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow flex items-center gap-1.5 disabled:opacity-60"
                        >
                            <span className="material-icons text-sm">save</span>
                            <span>{saving ? 'Menyimpan...' : 'Simpan Template'}</span>
                        </button>
                    </>
                }
            />

            {showMetaModal && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl">
                        <div className="flex items-center justify-between">
                            <h3 className="font-bold text-base">Detail Master Template</h3>
                            <button type="button" onClick={() => setShowMetaModal(false)} className="text-slate-400 hover:text-slate-700">
                                <span className="material-icons">close</span>
                            </button>
                        </div>
                        <div className="space-y-3 text-xs">
                            <div>
                                <label className="block font-semibold mb-1">Nama Template</label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full px-3 py-2 border rounded-xl"
                                />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Kategori</label>
                                <select
                                    value={category}
                                    onChange={(e) => setCategory(e.target.value)}
                                    className="w-full px-3 py-2 border rounded-xl"
                                >
                                    {TEMPLATE_CATEGORIES.map((c) => (
                                        <option key={c.key} value={c.key}>{c.label}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Deskripsi Singkat</label>
                                <textarea
                                    rows={3}
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    className="w-full px-3 py-2 border rounded-xl"
                                    placeholder="Deskripsi gaya visual template..."
                                />
                            </div>
                        </div>
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setShowMetaModal(false)}
                                className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold"
                            >
                                Selesai
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default AdminInvitationTemplateStudioPage;
