'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { fetchApi } from '@/lib/api';
import { Site } from '@/types';
import { LinkedPageFailurePolicy } from '@/components/linked-page-failure-policy';
import { SiteConfigurationTest } from '@/components/site-configuration-test';
import { ArchiveSiteButton } from '@/components/archive-site-button';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function EditSitePage({ params }: PageProps) {
  const { id: siteId } = use(params);
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [isArchived, setIsArchived] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Estados del formulario
  const [name, setName] = useState('');
  const [savedName, setSavedName] = useState('');
  const [rootUrl, setRootUrl] = useState('');
  const [maxDepth, setMaxDepth] = useState(1);
  const [frequency, setFrequency] = useState('');
  const [documentExtractor, setDocumentExtractor] = useState('');
  const [pageResolver, setPageResolver] = useState('');
  const [failurePolicy, setFailurePolicy] = useState<'FAILED' | 'COMPLETED'>('FAILED');

  // 1. Cargar los datos actuales del sitio
  useEffect(() => {
    async function loadSite() {
      try {
        const site = await fetchApi<Site>(`/sites/${siteId}`);
        setName(site.name);
        setSavedName(site.name);
        setIsArchived(site.isArchived === true);
        setRootUrl(site.rootUrl);
        setMaxDepth(site.maxDepth);
        setFrequency(site.frequency);
        setDocumentExtractor(site.documentExtractor);
        setFailurePolicy(site.linkedPageFailurePolicy ?? 'FAILED');
        if(site.pageResolver != null)
          setPageResolver(site.pageResolver);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'No se pudo cargar el sitio.');
      } finally {
        setLoading(false);
      }
    }

    loadSite();
  }, [siteId]);

  // 2. Enviar los cambios con PATCH
  async function handleSubmit(formData: FormData) {
    if (testing) return;
    setSaving(true);
    setError(null);

    const payload = {
      name: formData.get('name') as string,
      rootUrl: formData.get('rootUrl') as string,
      maxDepth: Number(formData.get('maxDepth')),
      frequency: formData.get('frequency') as string,
      documentExtractor: formData.get('documentExtractor') as string,
      pageResolver: formData.get('pageResolver') as string,
      linkedPageFailurePolicy: formData.get('linkedPageFailurePolicy') as string,
    };

    try {
      await fetchApi<Site>(`/sites/${siteId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      router.push(isArchived ? '/sites/archived' : '/');
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudieron guardar los cambios.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-8 text-center text-slate-500 dark:text-slate-400 font-sans">Cargando datos del sitio...</div>;
  }

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 px-4 py-8 font-sans sm:px-8">
      <div className="mx-auto w-full max-w-4xl">
      <div className="mb-8">
        <Link href={isArchived ? '/sites/archived' : '/'} className="text-sm text-blue-600 dark:text-blue-300 hover:underline">← Volver al listado</Link>
        <h1 className="text-2xl font-bold mt-2 text-slate-900 dark:text-slate-100">Editar Configuración del Sitio</h1>
      </div>

      {error && (
        <div role="alert" className="mb-6 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 p-4 text-sm text-red-800 dark:text-red-300">{error}</div>
      )}

      {isArchived && <p className="mb-6 rounded-xl border border-slate-300 bg-slate-100 p-4 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">Este sitio está archivado. No puede pasar a Play ni iniciar nuevas corridas programadas.</p>}

      <form action={handleSubmit} className="flex flex-col gap-6">
        <fieldset disabled={saving || testing} className="contents">
        <section aria-labelledby="site-settings-heading" className="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-5 shadow-[0_6px_20px_-8px_rgba(15,23,42,0.18)] transition-shadow duration-200 hover:shadow-[0_16px_36px_-12px_rgba(15,23,42,0.25)] motion-reduce:transition-none sm:p-6">
        <h2 id="site-settings-heading" className="mb-5 text-lg font-semibold text-slate-900 dark:text-slate-100">Configuración del sitio</h2>
        <div className="flex flex-col gap-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Nombre</label>
          <input
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full border border-gray-300 dark:border-slate-700 rounded p-2 text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">URL Raíz</label>
          <input
            name="rootUrl"
            type="url"
            value={rootUrl}
            onChange={(e) => setRootUrl(e.target.value)}
            required
            className="w-full border border-gray-300 dark:border-slate-700 rounded p-2 text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Profundidad Máxima</label>
          <input
            name="maxDepth"
            type="number"
            min={1}
            value={maxDepth}
            onChange={(e) => setMaxDepth(Number(e.target.value))}
            required
            className="w-full border border-gray-300 dark:border-slate-700 rounded p-2 text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Intervalo entre ejecuciones (HH:MM)</label>
          <input
            name="frequency"
            placeholder="02:30"
            pattern="(?!0+:00$)[0-9]{2,}:[0-5][0-9]"
            title="Intervalo mayor a cero, con al menos dos dígitos de horas y minutos de 00 a 59. Ejemplos: 00:15, 02:30 o 25:00."
            aria-describedby="frequency-help"
            value={frequency}
            onChange={(e) => setFrequency(e.target.value)}
            required
            className="w-full border border-gray-300 dark:border-slate-700 rounded p-2 text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        </div>
        <p id="frequency-help" className="mt-4 text-sm text-slate-500 dark:text-slate-400">02:30 significa cada 2 horas y 30 minutos. Se admiten horas mayores a 23; 00:00 no es válido.</p>
        <LinkedPageFailurePolicy value={failurePolicy} onChange={setFailurePolicy} />
        </section>

        <div className="grid gap-6 md:grid-cols-2">
            <section className="min-w-0 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-5 shadow-[0_6px_20px_-8px_rgba(15,23,42,0.18)] transition-shadow duration-200 hover:shadow-[0_16px_36px_-12px_rgba(15,23,42,0.25)] motion-reduce:transition-none sm:p-6">
              <label htmlFor="documentExtractor" className="mb-4 block font-semibold text-slate-900 dark:text-slate-100">Script Extractor (Cheerio)</label>
                <textarea
                  id="documentExtractor"
                  name="documentExtractor"
                  required
                  onChange={(e) => setDocumentExtractor(e.target.value)}
                  rows={6}
                  value={documentExtractor}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
            </section>
            <section className="min-w-0 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-5 shadow-[0_6px_20px_-8px_rgba(15,23,42,0.18)] transition-shadow duration-200 hover:shadow-[0_16px_36px_-12px_rgba(15,23,42,0.25)] motion-reduce:transition-none sm:p-6">
              <label htmlFor="pageResolver" className="mb-4 block font-semibold text-slate-900 dark:text-slate-100">Page resolver <span className="font-normal text-sm text-slate-500 dark:text-slate-400">(opcional)</span></label>
                <textarea
                  id="pageResolver"
                  name="pageResolver"
                  onChange={(e) => setPageResolver(e.target.value)}
                  rows={6}
                  value={pageResolver}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Si lo dejás vacío, se siguen todos los enlaces del mismo dominio. Solo se utiliza con profundidad mayor a 1.</p>
            </section>
        </div>


        </fieldset>
        <div className="flex flex-wrap justify-end gap-3">
          <SiteConfigurationTest disabled={saving} onTestingChange={setTesting} />
          <Link
            href={isArchived ? '/sites/archived' : '/'}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 shadow-sm transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={saving || testing}
            className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
          >
            {saving ? 'Guardando...' : 'Guardar Cambios'}
          </button>
        </div>
      </form>
      <ArchiveSiteButton siteId={siteId} siteName={savedName} disabled={saving || testing} isArchived={isArchived} />
      </div>
    </main>
  );
}
