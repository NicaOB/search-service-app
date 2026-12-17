'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { fetchApi } from '@/lib/api';

interface RotationSettings {
  rotationFrequency: 'MANUAL' | 'MONTHLY' | 'YEARLY';
  nextRotationAt: string | null;
  lastRotatedAt: string | null;
}

export function ApiKeyRotationSettings() {
  const [settings, setSettings] = useState<RotationSettings | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [frequency, setFrequency] = useState<'MONTHLY' | 'YEARLY'>('MONTHLY');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [reload, setReload] = useState(0);
  const selectedFrequency = enabled ? frequency : 'MANUAL';
  const dirty = settings !== null && selectedFrequency !== settings.rotationFrequency;

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchApi<RotationSettings>('/account/api-key/rotation-settings', { cache: 'no-store', signal: controller.signal });
        if (!cancelled) {
          setSettings(data);
          setEnabled(data.rotationFrequency !== 'MANUAL');
          setFrequency(data.rotationFrequency === 'YEARLY' ? 'YEARLY' : 'MONTHLY');
        }
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'No se pudo consultar la configuración de rotación.');
      } finally { if (!cancelled) setLoading(false); }
    }
    void load();
    return () => { cancelled = true; controller.abort(); };
  }, [reload]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || loading || !settings) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const data = await fetchApi<RotationSettings>('/account/api-key/rotation-settings', {
        method: 'PATCH', body: JSON.stringify({ rotationFrequency: selectedFrequency }), cache: 'no-store',
      });
      setSettings(data);
      setEnabled(data.rotationFrequency !== 'MANUAL');
      setFrequency(data.rotationFrequency === 'YEARLY' ? 'YEARLY' : 'MONTHLY');
      setSaved(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo guardar la configuración de rotación.');
    } finally { setSaving(false); }
  }

  return (
    <section aria-labelledby="rotation-settings-title" className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_6px_20px_-8px_rgba(15,23,42,0.18)] dark:border-slate-700/80 dark:bg-slate-900 sm:p-6">
      <h2 id="rotation-settings-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">Rotación automática de API Key</h2>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Elegí si querés renovar la clave de tu cuenta automáticamente y cada cuánto hacerlo.</p>
      {loading && <p role="status" className="mt-4 text-sm text-slate-500 dark:text-slate-400">Cargando configuración…</p>}
      <form onSubmit={save} className="mt-5">
        <fieldset disabled={loading || saving || !settings} className="space-y-5">
          <legend className="sr-only">Frecuencia de rotación de la clave</legend>
          <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-slate-900 dark:text-slate-100">
            <input type="checkbox" checked={enabled} onChange={event => { setEnabled(event.target.checked); setSaved(false); }} aria-describedby="rotation-warning" className="h-4 w-4 accent-blue-600" />
            Habilitar rotación automática
          </label>
          <div>
            <label htmlFor="key-rotation-frequency" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Frecuencia</label>
            <select id="key-rotation-frequency" value={frequency} disabled={!enabled} onChange={event => { setFrequency(event.target.value as 'MONTHLY' | 'YEARLY'); setSaved(false); }}
              className="mt-2 w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100">
              <option value="MONTHLY">Mensual — cada mes</option>
              <option value="YEARLY">Anual — cada año</option>
            </select>
          </div>
          <p id="rotation-warning" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">Cada rotación invalida la clave anterior de todos tus clientes. El envío de correos todavía no está habilitado: tendrás que compartir la nueva clave con quienes deban conservar el acceso.</p>
          <button type="submit" disabled={!dirty || saving || loading} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600">{saving ? 'Guardando…' : 'Guardar configuración'}</button>
        </fieldset>
      </form>
      {dirty && <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Tenés cambios sin guardar.</p>}
      {saved && <p role="status" className="mt-3 text-sm text-green-800 dark:text-green-300">Configuración de rotación guardada.</p>}
      {error && <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-300"><p>{error}</p><button type="button" disabled={loading || saving} onClick={() => { setSaved(false); setReload(value => value + 1); }} className="mt-2 font-medium underline disabled:opacity-50">Actualizar configuración</button></div>}
      {settings && <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">
        <p>Próxima rotación programada: <strong>{settings.nextRotationAt ? new Date(settings.nextRotationAt).toLocaleString() : 'Desactivada'}</strong></p>
        {settings.lastRotatedAt && <p>Última rotación: {new Date(settings.lastRotatedAt).toLocaleString()}</p>}
        <p>Al activar o cambiar la frecuencia, el plazo comienza desde que guardás. Una rotación manual reinicia ese plazo. Desactivarla conserva la clave actual.</p>
        <p>La clave actual siempre está disponible en <Link href="/account/api-key" className="font-medium text-blue-600 hover:underline dark:text-blue-300">Mi API Key</Link>.</p>
      </div>}
    </section>
  );
}
