import api from './api';

// --- PUBLIC ---
export const getPublicInvitationLanding = (refCode = '') => {
    const q = refCode ? `?ref=${encodeURIComponent(refCode)}` : '';
    return api.get(`/invitations/landing/${q}`);
};

export const getPublicInvitation = (uniqueCode, slug, isPreview = false) => {
    const query = isPreview ? '?preview=1' : '';
    return api.get(`/invitations/public/${encodeURIComponent(uniqueCode)}/${encodeURIComponent(slug)}/${query}`);
};

export const submitPublicRsvp = (uniqueCode, slug, payload) => {
    return api.post(`/invitations/public/${encodeURIComponent(uniqueCode)}/${encodeURIComponent(slug)}/rsvp/`, payload);
};

// --- ADMIN: TEMPLATES ---
export const getInvitationTemplates = () => api.get('/invitations/templates/');
export const getInvitationTemplate = (id) => api.get(`/invitations/templates/${id}/`);
export const createInvitationTemplate = (data) => api.post('/invitations/templates/', data);
export const updateInvitationTemplate = (id, data) => api.patch(`/invitations/templates/${id}/`, data);
export const deleteInvitationTemplate = (id) => api.delete(`/invitations/templates/${id}/`);
export const duplicateInvitationTemplate = (id) => api.post(`/invitations/templates/${id}/duplicate/`);
export const seedStarterTemplates = () => api.post('/invitations/templates/seed_presets/');

// --- ADMIN: ASSETS ---
export const getInvitationAssets = (category = 'all') => {
    const q = category && category !== 'all' ? `?category=${encodeURIComponent(category)}` : '';
    return api.get(`/invitations/assets/${q}`);
};
export const uploadInvitationAsset = (file, name, category = 'ornament') => {
    const fd = new FormData();
    fd.append('file', file);
    if (name) fd.append('name', name);
    fd.append('category', category);
    return api.post('/invitations/assets/', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });
};
export const deleteInvitationAsset = (id) => api.delete(`/invitations/assets/${id}/`);

// --- ADMIN: CLIENT INVITATIONS ---
export const getDigitalInvitations = (params = {}) => {
    const sp = new URLSearchParams();
    if (params.status && params.status !== 'all') sp.set('status', params.status);
    if (params.q) sp.set('q', params.q);
    const qs = sp.toString() ? `?${sp.toString()}` : '';
    return api.get(`/invitations/items/${qs}`);
};
export const getDigitalInvitation = (id) => api.get(`/invitations/items/${id}/`);
export const createDigitalInvitation = (data) => api.post('/invitations/items/', data);
export const updateDigitalInvitation = (id, data) => api.patch(`/invitations/items/${id}/`, data);
export const deleteDigitalInvitation = (id) => api.delete(`/invitations/items/${id}/`);
export const duplicateDigitalInvitation = (id) => api.post(`/invitations/items/${id}/duplicate/`);
export const generateUniqueInvitationCode = () => api.get('/invitations/items/generate_code/');

export const uploadInvitationMedia = (file, folder = 'clients') => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('folder', folder);
    return api.post('/invitations/items/upload_media/', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });
};

export const getInvitationRsvps = (id) => api.get(`/invitations/items/${id}/rsvps/`);
export const toggleInvitationRsvpVisibility = (invitationId, rsvpId, isVisible) =>
    api.patch(`/invitations/items/${invitationId}/rsvps/${rsvpId}/`, { is_visible: isVisible });
export const deleteInvitationRsvp = (invitationId, rsvpId) =>
    api.delete(`/invitations/items/${invitationId}/rsvps/${rsvpId}/delete/`);

// --- ADMIN: LANDING PAGE SETTINGS & REFERRAL PICS ---
export const getInvitationLandingSettings = () => api.get('/invitations/landing-settings/');
export const updateInvitationLandingSettings = (data) => api.put('/invitations/landing-settings/', data);

export const getInvitationReferrers = () => api.get('/invitations/referrers/');
export const createInvitationReferrer = (data) => api.post('/invitations/referrers/', data);
export const updateInvitationReferrer = (id, data) => api.patch(`/invitations/referrers/${id}/`, data);
export const deleteInvitationReferrer = (id) => api.delete(`/invitations/referrers/${id}/`);
export const getInvitationEligibleUsers = (q = '') => {
    const qs = q ? `?q=${encodeURIComponent(q)}` : '';
    return api.get(`/invitations/referrers/eligible_users/${qs}`);
};
