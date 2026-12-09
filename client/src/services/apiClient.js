import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api';

export const apiClient = axios.create({
  baseURL,
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const serverError = error.response?.data?.error;
    const normalized = new Error(
      serverError?.message || error.message || 'Network request failed.'
    );
    normalized.status = error.response?.status || 0;
    normalized.code = serverError?.code || 'NETWORK_ERROR';
    normalized.details = serverError?.details || null;
    return Promise.reject(normalized);
  }
);
