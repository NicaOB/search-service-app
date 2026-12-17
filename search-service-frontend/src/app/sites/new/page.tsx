'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { fetchApi } from '@/lib/api';
import { Site } from '@/types';
import { LinkedPageFailurePolicy } from '@/components/linked-page-failure-policy';
import { SiteConfigurationTest } from '@/components/site-configuration-test';

export default function NewSitePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  async function handleSubmit(formData: FormData) {
    if (testing) return;
    setLoading(true);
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
      await fetchApi<Site>('/sites', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      router.push('/');
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el sitio.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 px-4 py-8 font-sans sm:px-8">
      <div className="mx-auto w-full max-w-4xl">
      <div className="mb-8">
        <Link href="/" className="text-sm text-blue-600 dark:text-blue-300 hover:underline">← Volver al listado</Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">Registrar Nuevo Sitio</h1>
      </div>

      {error && (
        <div role="alert" className="mb-6 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 p-4 text-sm text-red-800 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Usas action en lugar de onSubmit */}
      <form action={handleSubmit} className="flex flex-col gap-6">
        <fieldset disabled={loading || testing} className="contents">
        <section aria-labelledby="site-settings-heading" className="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-5 shadow-[0_6px_20px_-8px_rgba(15,23,42,0.18)] transition-shadow duration-200 hover:shadow-[0_16px_36px_-12px_rgba(15,23,42,0.25)] motion-reduce:transition-none sm:p-6">
        <h2 id="site-settings-heading" className="mb-5 text-lg font-semibold text-slate-900 dark:text-slate-100">Configuración del sitio</h2>
        <div className="flex flex-col gap-5">
        <div>
          <label className="block text-sm font-medium mb-1">Nombre</label>
          <input
            name="name"
            required
            className="w-full border border-gray-300 dark:border-slate-700 rounded p-2 text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Blog de Noticias"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">URL Raíz</label>
          <input
            name="rootUrl"
            type="url"
            required
            className="w-full border border-gray-300 dark:border-slate-700 rounded p-2 text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="https://ejemplo.com"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Profundidad Máxima</label>
          <input
            name="maxDepth"
            type="number"
            placeholder="1"
            min={1}
            required
            className="w-full border border-gray-300 dark:border-slate-700 rounded p-2 text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Intervalo entre ejecuciones (HH:MM)</label>
          <input
            name="frequency"
            required
            placeholder="02:30"
            pattern="(?!0+:00$)[0-9]{2,}:[0-5][0-9]"
            title="Intervalo mayor a cero, con al menos dos dígitos de horas y minutos de 00 a 59. Ejemplos: 00:15, 02:30 o 25:00."
            aria-describedby="frequency-help"
            className="w-full border border-gray-300 dark:border-slate-700 rounded p-2 text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        </div>
        <p id="frequency-help" className="mt-4 text-sm text-slate-500 dark:text-slate-400">02:30 significa cada 2 horas y 30 minutos. Se admiten horas mayores a 23; 00:00 no es válido.</p>
        <LinkedPageFailurePolicy />
        </section>

        <div className="grid gap-6 md:grid-cols-2">
            <section className="min-w-0 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-5 shadow-[0_6px_20px_-8px_rgba(15,23,42,0.18)] transition-shadow duration-200 hover:shadow-[0_16px_36px_-12px_rgba(15,23,42,0.25)] motion-reduce:transition-none sm:p-6">
              <label htmlFor="documentExtractor" className="mb-4 block font-semibold text-slate-900 dark:text-slate-100">Script Extractor (Cheerio)</label>
                <textarea
                  id="documentExtractor"
                  name="documentExtractor"
                  required
                  rows={6}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder={"function extract(request, response) {\n  return [{ title: $('h1').text() }];\n}"}
                />
            </section>
            <section className="min-w-0 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-5 shadow-[0_6px_20px_-8px_rgba(15,23,42,0.18)] transition-shadow duration-200 hover:shadow-[0_16px_36px_-12px_rgba(15,23,42,0.25)] motion-reduce:transition-none sm:p-6">
              <label htmlFor="pageResolver" className="mb-4 block font-semibold text-slate-900 dark:text-slate-100">Page resolver <span className="text-sm font-normal text-slate-500 dark:text-slate-400">(opcional)</span></label>
                <textarea
                  id="pageResolver"
                  name="pageResolver"
                  rows={6}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder={"function pageResolver(request, response) {\n  return $('a[href]').map((_, el) => $(el).attr('href')).get();\n}"}
                />
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Si lo dejás vacío, se siguen todos los enlaces del mismo dominio. Solo se utiliza con profundidad mayor a 1.</p>
            </section>
        </div>

        </fieldset>
        <div className="flex flex-wrap justify-end gap-3">
        <SiteConfigurationTest disabled={loading} onTestingChange={setTesting} />
        <Link href="/" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 shadow-sm transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600">Cancelar</Link>
        <button
          type="submit"
          disabled={loading || testing}
          className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
        >
          {loading ? 'Guardando...' : 'Crear Sitio'}
        </button>
        </div>
      </form>
      </div>
    </main>
  );
}
