'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';
import type { Site } from '@/types';

export function SiteCrawlToggle({ siteId, isEnabled }: { siteId: string; isEnabled: boolean }) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(isEnabled);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    setSaving(true);
    setError(null);
    try {
      const site = await fetchApi<Site>(`/sites/${siteId}`, {
        method: 'PATCH', body: JSON.stringify({ isEnabled: !enabled }),
      });
      setEnabled(site.isEnabled !== false);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo cambiar el estado del sitio.');
    } finally { setSaving(false); }
  }

  return (
    <div>
      <button type="button" onClick={toggle} disabled={saving} aria-pressed={enabled}
        aria-label={enabled ? 'Detener crawling del sitio' : 'Activar crawling del sitio'}
        title={enabled ? 'Pasar a Stop: no iniciar nuevas ejecuciones' : 'Pasar a Play: habilitar ejecuciones'}
        className={`inline-flex items-center gap-2 rounded border px-3 py-1.5 font-medium disabled:opacity-50 ${enabled ? 'border-green-600 text-green-700 dark:text-green-300 hover:bg-green-50 dark:hover:bg-green-950' : 'border-gray-400 text-gray-600 dark:border-white dark:text-white hover:bg-gray-100 dark:hover:bg-slate-800'}`}>
        <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" className="h-4 w-4">
          {enabled ? <path d="M4 2v12l10-6z" /> : <path d="M3 3h10v10H3z" />}
        </svg>
        {saving ? 'Guardando…' : enabled ? 'Play · Activo' : 'Stop · Detenido'}
      </button>
      {error && <p role="alert" className="mt-1 text-sm text-red-700 dark:text-red-300">{error}</p>}
    </div>
  );
}
