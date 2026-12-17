const BASE_URL = '/api/backend';

export async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const headers = new Headers(options?.headers);
  headers.set('Content-Type', 'application/json');
  const res = await fetch(`${BASE_URL}${endpoint}`, { ...options, headers });

  if (res.status === 401) {
    // Auth0 requires a full navigation so its server route can redirect to Universal Login.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign('/auth/login');
    throw new Error('Debes iniciar sesión.');
  }

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.message || `Error en la petición: ${res.statusText}`);
  }

  return res.json();
}
