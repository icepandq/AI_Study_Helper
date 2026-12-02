import axios from 'axios';

export const API_URL = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');

export const api = axios.create({
  baseURL: API_URL ? `${API_URL}/api` : undefined,
  headers: { Accept: 'application/json' },
  timeout: 45000,
});

let currentToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setAuthToken(token: string | null) {
  currentToken = token;
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

api.interceptors.request.use((config) => {
  if (currentToken) config.headers.Authorization = `Bearer ${currentToken}`;
  return config;
});

// If the server rejects our token (expired/revoked), sign the user out locally.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401 && currentToken) {
      onUnauthorized?.();
    }
    return Promise.reject(error);
  },
);

export function errorMessage(error: unknown, fallback = 'Something went wrong. Try again.'): string {
  if (axios.isAxiosError<{ message?: string; errors?: Record<string, string[]> }>(error)) {
    const first = error.response?.data?.errors && Object.values(error.response.data.errors)[0]?.[0];
    return first ?? error.response?.data?.message ?? (error.response ? fallback : 'Could not reach the backend. Check the server URL.');
  }
  return fallback;
}
