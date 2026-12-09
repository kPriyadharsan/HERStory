import { apiClient } from './apiClient.js';

export async function listExperiences() {
  const response = await apiClient.get('/experiences');
  return response.data.experiences;
}

export async function createExperience(payload = {}) {
  const response = await apiClient.post('/experiences', payload);
  return response.data.experience;
}

export async function getExperienceById(id) {
  const response = await apiClient.get(`/experiences/${id}`);
  return response.data.experience;
}

export async function updateExperience(id, payload) {
  const response = await apiClient.put(`/experiences/${id}`, payload);
  return response.data.experience;
}

export async function publishExperience(id, payload = {}) {
  const response = await apiClient.post(`/experiences/${id}/publish`, payload);
  return response.data;
}

export async function unpublishExperience(id) {
  const response = await apiClient.post(`/experiences/${id}/unpublish`);
  return response.data;
}

export async function deleteExperience(id) {
  const response = await apiClient.delete(`/experiences/${id}`);
  return response.data;
}

export async function getPublicExperienceBySlug(slug) {
  const response = await apiClient.get(`/public/experiences/${encodeURIComponent(slug)}`);
  return response.data;
}

export async function unlockPublicExperience(slug, passcode) {
  const response = await apiClient.post(
    `/public/experiences/${encodeURIComponent(slug)}/unlock`,
    { passcode }
  );
  return response.data;
}

export async function getFeaturedPublicExperience() {
  const response = await apiClient.get('/public/featured');
  return response.data;
}
