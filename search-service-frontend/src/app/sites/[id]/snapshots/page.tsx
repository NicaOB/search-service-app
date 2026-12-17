'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { fetchApi } from '@/lib/api';
import { getCrawlErrorSuggestions } from '@/lib/crawl-error-suggestions';
import { snapshotStates } from '@/lib/snapshot-states';
import { Site, Snapshot, PaginatedDocuments } from '@/types';

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ snapshot?: string | string[] }>;
}

export default function SiteSnapshotsPage({ params, searchParams }: PageProps) {
  // Desenvolver params en Next.js App Router
  const { id: siteId } = use(params);
  const { snapshot: requestedSnapshot } = use(searchParams);
  const requestedSnapshotId = typeof requestedSnapshot === 'string' ? requestedSnapshot : '';

  // Estados de datos
  const [site, setSite] = useState<Site | null>(null);
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [selectedSnapshotId, setSelectedSnapshotId] = useState<string>('');
  const [documentsData, setDocumentsData] = useState<PaginatedDocuments | null>(null);

  // Estados de interfaz
  const [loading, setLoading] = useState(true);
  const [docsLoading, setDocsLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);

  // 1. Cargar el sitio y la lista de snapshots disponibles
  useEffect(() => {
    async function loadInitialData() {
      try {
        setLoading(true);
        const [siteData, snapshotsData] = await Promise.all([
          fetchApi<Site>(`/sites/${siteId}`),
          fetchApi<Snapshot[]>(`/snapshots/site/${siteId}`),
        ]);

        setSite(siteData);
        setSnapshots(snapshotsData);

        // Preseleccionar el snapshot más reciente si existe
        if (snapshotsData.length > 0) {
          setPage(1);
          setSelectedSnapshotId(snapshotsData.some(snapshot => snapshot._id === requestedSnapshotId)
            ? requestedSnapshotId : snapshotsData[0]._id);
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'No se pudo cargar el sitio.');
      } finally {
        setLoading(false);
      }
    }

    loadInitialData();
  }, [siteId, requestedSnapshotId]);

  // 2. Cargar los documentos cada vez que cambia el snapshot elegido o la página
  useEffect(() => {
    if (!selectedSnapshotId) {
      return;
    }

    async function loadDocuments() {
      try {
        setDocsLoading(true);
        const data = await fetchApi<PaginatedDocuments>(
          `/snapshots/${selectedSnapshotId}/documents?page=${page}&limit=10`
        );
        setDocumentsData(data);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'No se pudieron cargar los documentos.');
      } finally {
        setDocsLoading(false);
      }
    }

    loadDocuments();
  }, [selectedSnapshotId, page]);

  // Manejar cambio en el menú desplegable
  function handleSnapshotChange(newSnapshotId: string) {
    setSelectedSnapshotId(newSnapshotId);
    setPage(1); // Reiniciar a la página 1 al cambiar de corrida
  }

  if (loading) {
    return <div className="p-8 text-center text-gray-500 dark:text-slate-400 font-sans">Cargando visor...</div>;
  }

  if (error) {
    return (
      <div className="p-8 max-w-4xl mx-auto font-sans">
        <div className="p-4 bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300 rounded mb-4">{error}</div>
        <Link href={site?.isArchived ? '/sites/archived' : '/'} className="text-blue-600 dark:text-blue-300 hover:underline">← Volver al listado</Link>
      </div>
    );
  }

  const currentSnapshot = snapshots.find((s) => s._id === selectedSnapshotId);

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 px-4 py-8 font-sans sm:px-8">
      <div className="mx-auto w-full max-w-4xl">
      {/* Navegación y encabezado */}
      <div className="mb-8">
        <Link href={site?.isArchived ? '/sites/archived' : '/'} className="text-sm text-blue-600 dark:text-blue-300 hover:underline">{site?.isArchived ? '← Volver a Sitios Archivados' : '← Volver a Sitios'}</Link>
        <h1 className="mt-2 break-words text-2xl font-bold text-slate-900 dark:text-slate-100">{site?.name}</h1>
        <p className="mt-1 break-all text-sm text-slate-500 dark:text-slate-400">{site?.rootUrl}</p>
      </div>

      {snapshots.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center text-slate-500 dark:text-slate-400 shadow-sm">
          Este sitio aún no tiene ninguna corrida o snapshot registrado.
        </div>
      ) : (
        <>
          {/* Barra de control: Menú desplegable y estado */}
          <div className="mb-6 flex flex-col gap-5 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-5 shadow-[0_6px_20px_-8px_rgba(15,23,42,0.18)] sm:p-6">
            <div className="flex min-w-0 flex-col gap-3">
              <label htmlFor="snapshotSelect" className="font-semibold text-sm text-gray-700 dark:text-slate-300">
                Seleccionar Snapshot:
              </label>
              <select
                id="snapshotSelect"
                value={selectedSnapshotId}
                onChange={(e) => handleSnapshotChange(e.target.value)}
                className="w-full min-w-0 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-sm text-slate-900 dark:text-slate-100 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {snapshots.map((s, idx) => (
                  <option key={s._id} value={s._id} className="text-gray-900 dark:text-slate-100 bg-white dark:bg-slate-900">
                    {snapshotStates[s.status].label} · Corrida #{snapshots.length - idx} — {new Date(s.createdAt).toLocaleString()} ({s.documentsExtracted} docs)
                  </option>
                ))}
              </select>
            </div>

            {/* Metadatos del snapshot seleccionado */}
            {currentSnapshot && (
              <div className="flex flex-wrap gap-4 text-xs">
                <span className={`px-2.5 py-1 rounded border font-semibold ${snapshotStates[currentSnapshot.status].className}`}>
                  <span aria-hidden="true">{snapshotStates[currentSnapshot.status].icon} </span>
                  Estado: {snapshotStates[currentSnapshot.status].label}
                </span>
                <span className="px-2.5 py-1 rounded bg-gray-200 dark:bg-slate-800 text-gray-700 dark:text-slate-300 font-medium">
                  Páginas: {currentSnapshot.pagesVisited}
                </span>
                <span className="px-2.5 py-1 rounded bg-green-100 dark:bg-green-950 text-green-800 dark:text-green-300 font-medium">
                  Extraídos: {currentSnapshot.documentsExtracted}
                </span>
              </div>
            )}
          </div>

          {currentSnapshot?.status === 'FAILED' && (
            <section aria-labelledby="snapshot-failure-title" className="mb-6 rounded-2xl border border-red-300 dark:border-red-800 border-l-4 border-l-red-600 bg-red-50 dark:bg-red-950 p-5 text-red-900 dark:text-red-300 shadow-sm sm:p-6">
              <h2 id="snapshot-failure-title" className="font-semibold">
                <span aria-hidden="true">⚠ </span>El rastreo falló
              </h2>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm">
                {currentSnapshot.errorMessage?.trim() || 'Esta corrida no registró el detalle del error.'}
              </p>
              <h3 className="mt-4 text-sm font-semibold">Qué podés revisar</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {getCrawlErrorSuggestions(currentSnapshot.errorMessage).map((suggestion) => (
                  <li key={suggestion}>{suggestion}</li>
                ))}
              </ul>
              <p className="mt-2 text-sm">
                Los documentos de esta corrida fallida no reemplazan los resultados publicados en el buscador.
              </p>
            </section>
          )}

          {/* Listado de Documentos Extraídos */}
          {!!currentSnapshot?.pageErrors?.length && (
            <section aria-labelledby="page-errors-title" className="mb-6 rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950 p-5 text-amber-950 dark:text-amber-300 shadow-sm sm:p-6">
              <h2 id="page-errors-title" className="font-semibold">
                Problemas en {currentSnapshot.pageErrors.length} páginas enlazadas
              </h2>
              {currentSnapshot.status === 'COMPLETED' && <p className="mt-2 text-sm">La corrida se completó con errores según la configuración del sitio. Los documentos disponibles se envían a indexación.</p>}
              <ul className="mt-3 space-y-4">
                {currentSnapshot.pageErrors.map((error, index) => (
                  <li key={`${error.url}:${index}`} className="break-words text-sm">
                    <p className="font-semibold">{error.url}</p>
                    <p>{error.message}</p>
                    <ul className="mt-1 list-disc pl-5">{getCrawlErrorSuggestions(error.message).map(suggestion => <li key={suggestion}>{suggestion}</li>)}</ul>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <div className="space-y-6">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Documentos Extraídos</h2>

            {docsLoading ? (
              <div className="text-center py-8 text-gray-400 dark:text-slate-400">Cargando documentos...</div>
            ) : !documentsData || documentsData.items.length === 0 ? (
              <p className="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-6 text-sm text-slate-500 dark:text-slate-400 shadow-sm">No se encontraron documentos para esta corrida.</p>
            ) : (
              documentsData.items.map((doc) => (
                <div key={doc._id} className="min-w-0 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-5 shadow-[0_6px_20px_-8px_rgba(15,23,42,0.18)] transition-[translate,box-shadow,border-color] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-blue-200 dark:hover:border-blue-800 hover:shadow-[0_12px_28px_-8px_rgba(15,23,42,0.22)] motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none sm:p-6">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-w-0 break-all text-sm font-medium text-blue-600 dark:text-blue-300 hover:underline"
                    >
                      {doc.url}
                    </a>
                    {doc.depth !== undefined && (
                      <span className="text-xs bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 px-2 py-0.5 rounded">
                        Profundidad: {doc.depth}
                      </span>
                    )}
                  </div>
                  {/* Visor de los datos extraídos por Cheerio */}
                  <pre className="overflow-x-auto rounded-xl bg-gray-900 p-4 text-xs text-gray-100">
                    {JSON.stringify(doc.data, null, 2)}
                  </pre>
                </div>
              ))
            )}
          </div>

          {/* Paginación */}
          {documentsData && documentsData.total > documentsData.limit && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-5 shadow-sm">
              <span className="text-sm text-gray-500 dark:text-slate-400">
                Página {documentsData.page} de {Math.ceil(documentsData.total / documentsData.limit)} ({documentsData.total} docs totales)
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1 || docsLoading}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  Anterior
                </button>
                <button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page * documentsData.limit >= documentsData.total || docsLoading}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-sm text-white shadow-sm transition-colors hover:bg-blue-700 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  Siguiente
                </button>
              </div>
            </div>
          )}
        </>
      )}
      </div>
    </main>
  );
}
