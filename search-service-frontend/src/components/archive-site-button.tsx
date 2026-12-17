'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';
import { DeleteSiteButton } from './delete-site-button';

export function ArchiveSiteButton({ siteId, siteName, disabled, isArchived = false }: { siteId: string; siteName: string; disabled: boolean; isArchived?: boolean }) {
  const router = useRouter();
  const [archiving, setArchiving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function archive() {
    if (archiving || deleting || disabled) return;
    setArchiving(true);
    setError(null);
    try {
      await fetchApi(`/sites/${siteId}/${isArchived ? 'unarchive' : 'archive'}`, { method: 'POST' });
      router.push('/');
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : `No se pudo ${isArchived ? 'desarchivar' : 'archivar'} el sitio.`);
      setArchiving(false);
    }
  }

  return (
    <>
    <section className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-700/80 dark:bg-slate-900 sm:p-6">
      <h2 className="font-semibold text-slate-900 dark:text-slate-100">{isArchived ? 'Desarchivar sitio' : 'Archivar sitio'}</h2>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{isArchived
        ? 'Volverá a Mis sitios en estado Stop. Sus snapshots, documentos y configuración se conservan. Para reanudar las corridas programadas, activá Play desde el listado.'
        : 'Se quitará de Mis sitios y no podrá iniciar nuevas corridas ni pasar a Play. Podrás consultarlo desde Archivados; sus snapshots y documentos publicados se conservan. Una corrida que ya esté en ejecución puede terminar.'}</p>
      <button type="button" onClick={archive} disabled={disabled || archiving || deleting}
        className="mt-4 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-100 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800">
        {archiving ? (isArchived ? 'Desarchivando…' : 'Archivando…') : (isArchived ? 'Desarchivar sitio' : 'Archivar sitio')}
      </button>
      {error && <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-300">{error}</p>}
    </section>
    {isArchived && <DeleteSiteButton siteId={siteId} siteName={siteName} disabled={disabled || archiving} onDeletingChange={setDeleting} />}
    </>
  );
}
