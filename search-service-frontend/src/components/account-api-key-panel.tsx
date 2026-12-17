'use client';

import { useEffect, useRef, useState } from 'react';
import { fetchApi } from '@/lib/api';

export function AccountApiKeyPanel() {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [rotated, setRotated] = useState(false);
  const rotationInFlight = useRef(false);

  async function loadKey() {
    if (rotationInFlight.current) return;
    setError(null);
    setCopied(false);
    setRotated(false);
    setLoading(true);
    try {
      const result = await fetchApi<{ apiKey: string }>('/account/api-key', { method: 'POST', cache: 'no-store' });
      setApiKey(result.apiKey);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo consultar la API Key.');
    } finally { setLoading(false); }
  }

  useEffect(() => {
    let cancelled = false;
    fetchApi<{ apiKey: string }>('/account/api-key', { method: 'POST', cache: 'no-store' })
      .then(result => { if (!cancelled) setApiKey(result.apiKey); })
      .catch((cause: unknown) => { if (!cancelled) setError(cause instanceof Error ? cause.message : 'No se pudo consultar la API Key.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  async function copy() {
    if (!apiKey || loading || rotating) return;
    setCopied(false);
    setError(null);
    try {
      await navigator.clipboard.writeText(apiKey);
      setCopied(true);
    } catch { setError('No se pudo copiar. Seleccioná la clave y copiala manualmente.'); }
  }

  async function rotate() {
    if (!apiKey || loading || rotationInFlight.current) return;
    rotationInFlight.current = true;
    setRotating(true);
    setCopied(false);
    setRotated(false);
    setError(null);
    try {
      const result = await fetchApi<{ apiKey: string }>('/account/api-key/rotate', {
        method: 'POST', body: JSON.stringify({ currentApiKey: apiKey }), cache: 'no-store',
      });
      setApiKey(result.apiKey);
      setRotated(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo confirmar la rotación. Actualizá la clave mostrada antes de volver a intentar.');
    } finally {
      rotationInFlight.current = false;
      setRotating(false);
      setConfirming(false);
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-5 shadow-[0_6px_20px_-8px_rgba(15,23,42,0.18)] transition-shadow duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] hover:shadow-[0_12px_28px_-8px_rgba(15,23,42,0.22)] motion-reduce:transition-none sm:p-6">
      {loading && <p role="status" className="text-sm text-slate-500 dark:text-slate-400">Cargando API Key…</p>}
      {apiKey && <>
        <label htmlFor="account-api-key" className="block font-semibold text-slate-900 dark:text-slate-100">API Key de tu cuenta</label>
        <textarea id="account-api-key" readOnly value={apiKey} rows={2} spellCheck={false}
          className="mt-3 w-full resize-none rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500" />
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={copy} disabled={loading || rotating} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600">Copiar API Key</button>
          <button type="button" onClick={() => { setRotated(false); setConfirming(true); }} disabled={loading || rotating || confirming || !!error}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800">Rotar API Key</button>
        </div>
        {confirming && <section aria-labelledby="rotate-key-title" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">
          <h2 id="rotate-key-title" className="font-semibold">¿Reemplazar la API Key?</h2>
          <p className="mt-2">La clave anterior dejará de funcionar inmediatamente para todos los clientes que la usan. Compartí la nueva únicamente con quienes deban conservar el acceso.</p>
          <p className="mt-2">Se mantiene una sola clave activa por cuenta. Tus sitios, snapshots y documentos no se modifican.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={() => setConfirming(false)} disabled={rotating} className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-slate-700 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200">Cancelar</button>
            <button type="button" onClick={rotate} disabled={rotating} className="rounded-xl bg-red-600 px-4 py-2 font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50">{rotating ? 'Rotando API Key…' : 'Rotar e invalidar la anterior'}</button>
          </div>
        </section>}
        {rotated && <p role="status" className="mt-4 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800 dark:border-green-800 dark:bg-green-950 dark:text-green-300">La API Key se renovó. La anterior ya no permite nuevas búsquedas. Copiá la nueva clave y actualizala en los clientes que deban seguir accediendo.</p>}
        <p role="status" className="mt-2 text-sm text-green-800 dark:text-green-300">{copied ? 'API Key copiada.' : ''}</p>
        <div className="mt-5 border-t border-slate-100 dark:border-slate-700 pt-4 text-sm text-slate-600 dark:text-slate-300">
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">Cómo usarla</h2>
          <p className="mt-2">Enviá la clave en el header Authorization, sin prefijo Bearer, para consultar la API del servicio:</p>
          <pre className="mt-3 overflow-x-auto rounded-xl bg-gray-900 p-4 text-xs text-gray-100">{'GET /search?q=palabra1+palabra2\nAuthorization: <API_KEY>'}</pre>
        </div>
      </>}
      {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 p-4 text-sm text-red-800 dark:text-red-300">{error}</p>}
      {error && apiKey && <button type="button" onClick={loadKey} disabled={loading || rotating} className="mt-3 text-sm font-medium text-blue-600 hover:underline disabled:opacity-50 dark:text-blue-300">Actualizar clave mostrada</button>}
      {!loading && !apiKey && <button type="button" onClick={loadKey} className="mt-4 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600">Reintentar</button>}
    </section>
  );
}
