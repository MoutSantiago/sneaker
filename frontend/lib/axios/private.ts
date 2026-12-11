import axios, { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL!;

const ACCESS_TOKEN_KEY = 'sneaker_access_token';

/**
 * Lee el access token almacenado (solo en cliente; en servidor devuelve null).
 */
function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

function setAccessToken(token: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(ACCESS_TOKEN_KEY, token);
}

function clearAccessToken(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(ACCESS_TOKEN_KEY);
}

/**
 * Instancia privada de axios con autenticación de dos JWT (access + refresh).
 *
 * - Adjunta el access token en el header `Authorization: Bearer <accessToken>` de cada petición.
 * - Al recibir 401, intenta renovar el access token llamando a POST /auth/refresh.
 *   El refresh token viaja en la cookie httpOnly (enviada automáticamente con `withCredentials`).
 * - Si la renovación tiene éxito, reintenta la petición original con el nuevo token.
 * - Si falla, limpia el access token y propaga el error.
 */
export const apiPrivate: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  withCredentials: true,
});

let refreshPromise: Promise<string | null> | null = null;

/**
 * Renueva el access token usando el refresh token de la cookie httpOnly.
 * Devuelve el nuevo access token o null si la renovación falla.
 */
async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const res = await axios.post<{ token: string }>(
        `${API_URL}/auth/refresh`,
        undefined,
        { withCredentials: true },
      );
      const newToken = res.data.token;
      setAccessToken(newToken);
      return newToken;
    } catch {
      clearAccessToken();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

// Request interceptor: adjunta el access token si existe
apiPrivate.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccessToken();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

// Response interceptor: ante 401, intenta renovar el access token y reintenta
apiPrivate.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      const newToken = await refreshAccessToken();
      if (newToken) {
        originalRequest.headers.set('Authorization', `Bearer ${newToken}`);
        return apiPrivate(originalRequest);
      }

      clearAccessToken();
    }

    return Promise.reject(error);
  },
);

/**
 * Limpia el access token almacenado. Útil al cerrar sesión.
 * (El refresh token de la cookie se limpia llamando a POST /auth/logout en el back.)
 */
export function clearAuthTokens(): void {
  clearAccessToken();
}
