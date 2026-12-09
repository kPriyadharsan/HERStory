import { apiClient } from './apiClient.js';

export async function registerAccount({ name, email, password }) {
  const response = await apiClient.post('/auth/register', { name, email, password });
  return response.data.user;
}

export async function loginAccount({ email, password }) {
  const response = await apiClient.post('/auth/login', { email, password });
  return response.data.user;
}

export async function logoutAccount() {
  const response = await apiClient.post('/auth/logout');
  return response.data;
}

export async function fetchCurrentUser() {
  const response = await apiClient.get('/auth/me');
  return response.data.user;
}
