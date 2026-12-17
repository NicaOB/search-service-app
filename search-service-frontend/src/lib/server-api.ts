import 'server-only';
import { redirect } from 'next/navigation';
import { auth0 } from './auth0';

export async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  if (!(await auth0.getSession())) redirect('/auth/login');
  const { token } = await auth0.getAccessToken();
  const headers = new Headers(options?.headers);
  headers.set('Authorization', `Bearer ${token}`);
  headers.set('Content-Type', 'application/json');
  const response = await fetch(`${process.env.API_URL || 'http://localhost:3000'}${endpoint}`, {
    ...options, headers, cache: 'no-store',
  });
  if (!response.ok) throw new Error(`Error de la API: ${response.status}`);
  return response.json();
}
