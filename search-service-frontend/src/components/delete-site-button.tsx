'use client';

import { useId, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';

export function DeleteSiteButton({ siteId, siteName, disabled, onDeletingChange }: {
  siteId: string;
  siteName: string;
  disabled: boolean;
  onDeletingChange: (deleting: boolean) => void;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const inFlight = useRef(false);
  const id = useId();
  const [confirmation, setConfirmation] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function deleteSite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || inFlight.current || confirmation !== siteName) return;
    inFlight.current = true;
    setDeleting(true);
    onDeletingChange(true);
    setError(null);
    try {
      await fetchApi(`/sites/${siteId}`, { method: 'DELETE', body: JSON.stringify({ confirmationName: confirmation }) });
      dialog.current?.close();
      router.push('/sites/archived');
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo eliminar el sitio.');
      inFlight.current = false;
      setDeleting(false);
      onDeletingChange(false);
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-red-300 bg-white p-5 shadow-sm dark:border-red-900 dark:bg-slate-900 sm:p-6">
      <h2 className="font-semibold text-red-700 dark:text-red-300">Eliminar sitio</h2>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Quitá el sitio de tu cuenta de forma definitiva. No podrás deshacer esta acción ni desarchivarlo.</p>
      <button type="button" disabled={disabled || deleting} aria-haspopup="dialog" aria-controls={id}
        onClick={() => { setConfirmation(''); setError(null); dialog.current?.showModal(); }}
        className="mt-4 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition-colors hover:border-red-600 hover:bg-red-600 hover:text-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-600 dark:border-red-800 dark:bg-red-950 dark:text-red-300 dark:hover:bg-red-600 dark:hover:text-white">
        Eliminar sitio
      </button>
      <dialog ref={dialog} id={id} aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`}
        onCancel={event => { if (inFlight.current) event.preventDefault(); }}
        onClose={() => setConfirmation('')}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl backdrop:bg-slate-950/60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
        <h2 id={`${id}-title`} className="text-lg font-semibold text-red-700 dark:text-red-300">¿Eliminar este sitio?</h2>
        <div id={`${id}-description`} className="mt-4 space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <p>Vas a eliminar <strong className="break-words">{siteName}</strong>. Dejará de aparecer en tu cuenta y sus documentos dejarán de estar disponibles en las búsquedas.</p>
          <p className="rounded-xl border border-red-200 bg-red-50 p-3 font-medium text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-300">No podrás recuperar ni desarchivar el sitio desde tu cuenta. Los snapshots y documentos se conservarán para gestión administrativa.</p>
        </div>
        <form onSubmit={deleteSite} className="mt-5">
          <label htmlFor={`${id}-confirmation`} className="block text-sm text-slate-700 dark:text-slate-300">Para confirmar, escribí el nombre exacto: <strong className="break-words">{siteName}</strong></label>
          <input id={`${id}-confirmation`} value={confirmation} onChange={event => setConfirmation(event.target.value)} required autoComplete="off" spellCheck={false} disabled={deleting}
            className="mt-2 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 dark:border-slate-600 dark:bg-slate-950" />
          {error && <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-300">{error}</p>}
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button type="button" onClick={() => dialog.current?.close()} disabled={deleting} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:hover:bg-slate-800">Cancelar</button>
            <button type="submit" disabled={disabled || deleting || confirmation !== siteName} className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-600">{deleting ? 'Eliminando…' : 'Eliminar este sitio'}</button>
          </div>
        </form>
      </dialog>
    </section>
  );
}
