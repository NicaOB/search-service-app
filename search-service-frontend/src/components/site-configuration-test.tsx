'use client';

import { useEffect, useRef, useState } from 'react';
import { fetchApi } from '@/lib/api';
import { getCrawlErrorSuggestions } from '@/lib/crawl-error-suggestions';

interface TestResult {
  status: 'COMPLETED' | 'FAILED';
  pagesVisited: number;
  documentsExtracted: number;
  documents: { url: string; data: Record<string, unknown> }[];
  pageErrors: { url: string; message: string }[];
  errorMessage?: string;
}

export function SiteConfigurationTest({ disabled, onTestingChange }: {
  disabled: boolean;
  onTestingChange: (testing: boolean) => void;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const inFlight = useRef(false);
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const form = button.current?.form;
    const clearResult = () => { setResult(null); setError(null); };
    form?.addEventListener('input', clearResult);
    form?.addEventListener('change', clearResult);
    return () => {
      form?.removeEventListener('input', clearResult);
      form?.removeEventListener('change', clearResult);
    };
  }, []);

  async function testConfiguration() {
    const form = button.current?.form;
    if (!form || inFlight.current || disabled || !form.reportValidity()) return;
    const fields = new FormData(form);
    const configuration = {
      name: fields.get('name'),
      rootUrl: fields.get('rootUrl'),
      frequency: fields.get('frequency'),
      maxDepth: Number(fields.get('maxDepth')),
      documentExtractor: fields.get('documentExtractor'),
      pageResolver: fields.get('pageResolver'),
      linkedPageFailurePolicy: fields.get('linkedPageFailurePolicy'),
    };
    inFlight.current = true;
    setTesting(true);
    onTestingChange(true);
    setResult(null);
    setError(null);
    try {
      setResult(await fetchApi<TestResult>('/sites/test', { method: 'POST', body: JSON.stringify(configuration), cache: 'no-store' }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo realizar la prueba.');
    } finally {
      inFlight.current = false;
      setTesting(false);
      onTestingChange(false);
    }
  }

  const appearance = result?.status === 'FAILED'
    ? 'border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-300'
    : result?.pageErrors.length
      ? 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300'
      : 'border-green-300 bg-green-50 text-green-900 dark:border-green-800 dark:bg-green-950 dark:text-green-300';

  return (
    <div className="contents">
      <button ref={button} type="button" onClick={testConfiguration} disabled={disabled || testing}
        className="mr-auto inline-flex items-center gap-2 rounded-xl border border-blue-300 bg-white px-4 py-2.5 text-sm font-medium text-blue-700 shadow-sm transition-colors hover:bg-blue-50 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300 dark:hover:bg-blue-950">
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4"><path d="M5 3v14l11-7z" /></svg>
        {testing ? 'Probando configuración…' : 'Probar configuración'}
      </button>
      {testing && <p role="status" className="order-last w-full text-sm text-slate-500 dark:text-slate-400">Descargando páginas y ejecutando los scripts. La prueba puede tardar según la profundidad y la cantidad de enlaces. No se guardarán datos.</p>}
      {error && <p role="alert" className="order-last w-full rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-300">{error}</p>}
      {result && (
        <section aria-labelledby="configuration-test-title" className={`order-last w-full min-w-0 rounded-2xl border p-5 shadow-sm sm:p-6 ${appearance}`}>
          <h2 id="configuration-test-title" role="status" className="font-semibold">
            {result.status === 'FAILED' ? 'La prueba falló' : result.pageErrors.length ? 'Prueba completada con errores en páginas enlazadas' : result.documentsExtracted === 0 ? 'Prueba completada sin documentos' : 'Prueba completada'}
          </h2>
          <p className="mt-2 text-sm">Páginas descargadas: {result.pagesVisited} · Documentos extraídos: {result.documentsExtracted}</p>
          <p className="mt-2 text-sm">Este resultado es temporal. La prueba no guarda el sitio ni sus cambios, no crea snapshots y no publica documentos en el buscador.</p>
          {result.errorMessage && (
            <div className="mt-4 break-words text-sm">
              <p className="font-medium">{result.errorMessage}</p>
              <ul className="mt-2 list-disc pl-5">{getCrawlErrorSuggestions(result.errorMessage).map(suggestion => <li key={suggestion}>{suggestion}</li>)}</ul>
            </div>
          )}
          {result.pageErrors.length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-semibold">Errores por página</h3>
              <ul className="mt-2 space-y-3 text-sm">
                {result.pageErrors.map((pageError, index) => <li key={`${pageError.url}:${index}`} className="break-words">
                  <p className="font-medium">{pageError.url}</p><p>{pageError.message}</p>
                  <ul className="mt-1 list-disc pl-5">{getCrawlErrorSuggestions(pageError.message).map(suggestion => <li key={suggestion}>{suggestion}</li>)}</ul>
                </li>)}
              </ul>
            </div>
          )}
          {result.status === 'COMPLETED' && result.documentsExtracted === 0 && <p className="mt-3 text-sm">Revisá que los selectores del extractor coincidan con el HTML de las páginas.</p>}
          {result.documents.length > 0 && (
            <details className="mt-4">
              <summary className="cursor-pointer text-sm font-semibold">Ver documentos de prueba ({result.documents.length})</summary>
              <div className="mt-3 space-y-4">
                {result.documents.map((document, index) => <div key={index} className="min-w-0">
                  <p className="mb-2 break-all text-sm">{document.url}</p>
                  <pre className="overflow-x-auto rounded-xl bg-gray-900 p-4 text-xs text-gray-100">{JSON.stringify(document.data, null, 2)}</pre>
                </div>)}
              </div>
            </details>
          )}
        </section>
      )}
    </div>
  );
}
