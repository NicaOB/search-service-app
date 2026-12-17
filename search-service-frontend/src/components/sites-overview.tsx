import { fetchApi } from '@/lib/server-api';
import { Site, Snapshot } from '@/types';
import { snapshotStates } from '@/lib/snapshot-states';
import Link from 'next/link';
import { SiteCrawlToggle } from '@/components/site-crawl-toggle';
import { SitesBrowser } from '@/components/sites-browser';

export async function SitesOverview({ archived = false }: { archived?: boolean }) {
  const sites = await fetchApi<Site[]>(archived ? '/sites/archived' : '/sites', { cache: 'no-store' });
  // Existing endpoint returns snapshots from newest to oldest. A failed request
  // must not be presented as a site that has never run.
  const latestRuns = await Promise.allSettled(sites.map(async (site) => {
    const snapshots = await fetchApi<Snapshot[]>(`/snapshots/site/${site._id}`);
    return snapshots[0] ?? null;
  }));

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 px-4 py-8 font-sans sm:px-8">
      <div className="mx-auto max-w-4xl">
      <SitesBrowser archived={archived} sites={sites.map(({ _id, name, rootUrl }, index) => {
        const result = latestRuns[index];
        return { _id, name, rootUrl, latestStatus: result.status === 'fulfilled' ? result.value?.status ?? 'NONE' : 'UNKNOWN' };
      })}>
        {
          sites.map((site, index) => {
            const result = latestRuns[index];
            const latest = result.status === 'fulfilled' ? result.value : null;
            const state = latest ? snapshotStates[latest.status] : null;
            return (
            <article key={site._id} className="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-5 shadow-[0_6px_20px_-8px_rgba(15,23,42,0.18)] transition-[translate,box-shadow,border-color] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-blue-200 dark:hover:border-blue-800 hover:shadow-[0_12px_28px_-8px_rgba(15,23,42,0.22)] focus-within:border-blue-200 dark:focus-within:border-blue-800 focus-within:shadow-[0_12px_28px_-8px_rgba(15,23,42,0.22)] motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="break-words text-lg font-semibold text-slate-900 dark:text-slate-100">{site.name}</h2>
                  <p className="mt-1 break-all text-sm text-slate-500 dark:text-slate-400">{site.rootUrl}</p>
                </div>
              <Link
                  href={`/sites/${site._id}/edit`}
                  title="Configurar sitio"
                  aria-label={`Configurar ${site.name}`}
                  className="shrink-0 rounded-xl bg-slate-50 dark:bg-slate-950 p-2 text-slate-500 dark:text-slate-400 transition-colors hover:bg-blue-50 dark:hover:bg-blue-950 hover:text-blue-700 dark:hover:text-blue-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  {/* Icono de engranaje (Settings) de Google Fonts / Material Symbols */}
                  <svg 
                    xmlns="http://www.w3.org/2000/svg" 
                    viewBox="0 0 24 24" 
                    fill="currentColor" 
                    className="w-6 h-6"
                  >
                    <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z" />
                  </svg>
                </Link>
              </div>
              <div className="mt-5 text-sm">
                <span className="mr-2 text-gray-600 dark:text-slate-300">Última corrida:</span>
                {latest && state ? (
                  <Link
                    href={`/sites/${site._id}/snapshots`}
                    className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 text-xs font-semibold hover:underline ${state.className}`}
                  >
                    <span aria-hidden="true">{state.icon}</span> {state.label}
                  </Link>
                ) : (
                  <span className="text-gray-600 dark:text-slate-300">
                    {result.status === 'rejected' ? 'No se pudo consultar el estado' : 'Sin ejecuciones'}
                  </span>
                )}
                {latest?.status === 'FAILED' && latest.errorMessage && (
                  <p className="mt-2 break-words text-sm text-red-800 dark:text-red-300">{latest.errorMessage}</p>
                )}
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-700 pt-4 text-sm">
                {site.isArchived ? (
                  <span className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-600 dark:border-slate-600 dark:text-white">Archivado · Detenido</span>
                ) : (
                  <SiteCrawlToggle key={`${site._id}:${site.isEnabled !== false}`} siteId={site._id} isEnabled={site.isEnabled !== false} />
                )}
                <Link 
                  href={`/sites/${site._id}/snapshots`}
                  className="text-blue-600 dark:text-blue-300 hover:underline"
                >
                  Ver Snapshots
                </Link>
              </div>
            </article>
            );
          })
        }
      </SitesBrowser>
      </div>
    </main>
  );
}
