'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import type { Snapshot } from '@/types';

type StatusFilter = 'ALL' | 'COMPLETED' | 'FAILED' | 'NONE';

export function SitesBrowser({ sites, children, archived = false }: {
  archived?: boolean;
  sites: { _id: string; name: string; rootUrl: string; latestStatus: Snapshot['status'] | 'NONE' | 'UNKNOWN' }[];
  children: ReactNode[];
}) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const matchingSites = sites.map((site, index) => ({ site, index })).filter(({ site }) =>
    (site.name.toLocaleLowerCase().includes(normalizedQuery) || site.rootUrl.toLocaleLowerCase().includes(normalizedQuery)) &&
    (statusFilter === 'ALL' || site.latestStatus === statusFilter));

  return (
    <>
      <h1 className="mb-5 text-2xl font-bold text-slate-900 dark:text-slate-100">{archived ? 'Sitios Archivados' : 'Mis sitios'}</h1>
      <div className="mb-8 flex flex-wrap items-center gap-4">
        <div role="search" aria-label="Buscar sitios" className="relative min-w-0 flex-1 basis-56">
          <label htmlFor="site-search" className="sr-only">Buscar sitios por nombre o URL</label>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
          <input id="site-search" type="search" value={query} onChange={event => setQuery(event.target.value)}
            placeholder="Buscar por nombre o URL…" aria-controls="sites-list"
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100" />
        </div>
        <div>
          <label htmlFor="site-status-filter" className="sr-only">Filtrar por estado de la última corrida</label>
          <select id="site-status-filter" value={statusFilter} onChange={event => setStatusFilter(event.target.value as StatusFilter)} aria-controls="sites-list"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
            <option value="ALL">Todos los estados</option>
            <option value="COMPLETED">Completado</option>
            <option value="FAILED">Fallido</option>
            <option value="NONE">Sin ejecuciones</option>
          </select>
        </div>
        <Link href={archived ? '/' : '/sites/archived'} className="shrink-0 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800">{archived ? 'Ver mis sitios' : 'Archivados'}</Link>
        {!archived && <Link href="/sites/new" className="shrink-0 rounded-xl bg-blue-600 px-4 py-2.5 font-medium text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600">+ Nuevo Sitio</Link>}
      </div>
      <p role="status" className={normalizedQuery || statusFilter !== 'ALL' ? 'mb-4 text-sm text-slate-500 dark:text-slate-400' : 'sr-only'}>
        {matchingSites.length} {matchingSites.length === 1 ? 'sitio encontrado' : 'sitios encontrados'}
      </p>
      <div id="sites-list" className="grid gap-6">
        {sites.length === 0 ? (
          <p className="text-slate-500 dark:text-slate-400">{archived ? 'No hay sitios archivados.' : 'No hay sitios registrados todavía.'}</p>
        ) : matchingSites.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 text-center shadow-sm dark:border-slate-700/80 dark:bg-slate-900">
            <p className="text-sm text-slate-500 dark:text-slate-400">No se encontraron sitios que coincidan con la búsqueda y el estado seleccionado.</p>
            <button type="button" onClick={() => { setQuery(''); setStatusFilter('ALL'); }} className="mt-3 text-sm font-medium text-blue-600 hover:underline dark:text-blue-300">Limpiar búsqueda y filtro</button>
          </div>
        ) : matchingSites.map(({ site, index }) => <div key={site._id}>{children[index]}</div>)}
      </div>
    </>
  );
}
