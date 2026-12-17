'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { fetchApi } from '@/lib/api';

interface AccountClient {
  _id: string;
  fullName: string;
  phone: string;
  email: string;
}

const inputClass = 'mt-2 w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100';

export function AccountClientsPanel() {
  const [clients, setClients] = useState<AccountClient[]>([]);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [reload, setReload] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setLoadError(null);
      try {
        const data = await fetchApi<AccountClient[]>('/account/clients', { cache: 'no-store', signal: controller.signal });
        if (!cancelled) { setClients(data); setLoaded(true); }
      } catch (cause) {
        if (!cancelled) setLoadError(cause instanceof Error ? cause.message : 'No se pudo consultar el listado de clientes.');
      } finally { if (!cancelled) setLoading(false); }
    }
    void load();
    return () => { cancelled = true; controller.abort(); };
  }, [reload]);

  async function addClient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || removingId || loading || !loaded) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const client = await fetchApi<AccountClient>('/account/clients', {
        method: 'POST', body: JSON.stringify({ fullName: fullName.trim(), phone: phone.trim(), email: email.trim() }),
      });
      setClients(previous => [...previous, client].sort((a, b) => a.fullName.localeCompare(b.fullName, 'es')));
      setFullName(''); setPhone(''); setEmail('');
      setSuccess('Cliente agregado al listado.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo agregar el cliente.');
    } finally { setSaving(false); }
  }

  async function removeClient(client: AccountClient) {
    if (removingId || saving || loading) return;
    setRemovingId(client._id);
    setError(null);
    setSuccess(null);
    try {
      await fetchApi(`/account/clients/${client._id}`, { method: 'DELETE' });
      setClients(previous => previous.filter(item => item._id !== client._id));
      setSuccess(`${client.fullName} se quitó del listado.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo quitar el cliente.');
    } finally { setRemovingId(null); }
  }

  return (
    <section aria-labelledby="account-clients-title" className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_6px_20px_-8px_rgba(15,23,42,0.18)] dark:border-slate-700/80 dark:bg-slate-900 sm:p-6">
      <h2 id="account-clients-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">Clientes y destinatarios</h2>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Administrá los contactos de tu cuenta para los avisos de rotación de la API Key.</p>
      <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">Por ahora, este listado solo guarda contactos. El envío de correos todavía no está habilitado.</p>

      <form onSubmit={addClient} className="mt-5">
        <fieldset disabled={loading || !loaded || saving || !!removingId} className="grid gap-4 sm:grid-cols-2">
          <legend className="sr-only">Agregar un cliente</legend>
          <div className="sm:col-span-2">
            <label htmlFor="client-full-name" className="text-sm font-medium text-slate-700 dark:text-slate-300">Nombre y apellido</label>
            <input id="client-full-name" name="fullName" value={fullName} onChange={event => setFullName(event.target.value)} required maxLength={120} autoComplete="name" className={inputClass} />
          </div>
          <div>
            <label htmlFor="client-phone" className="text-sm font-medium text-slate-700 dark:text-slate-300">Número de teléfono</label>
            <input id="client-phone" name="phone" type="tel" value={phone} onChange={event => setPhone(event.target.value)} required minLength={6} maxLength={40} autoComplete="tel" placeholder="+54 221 555-1234" className={inputClass} />
          </div>
          <div>
            <label htmlFor="client-email" className="text-sm font-medium text-slate-700 dark:text-slate-300">Correo electrónico</label>
            <input id="client-email" name="email" type="email" value={email} onChange={event => setEmail(event.target.value)} required maxLength={254} autoComplete="email" className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600">{saving ? 'Agregando…' : 'Agregar cliente'}</button>
          </div>
        </fieldset>
      </form>

      {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-300">{error}</p>}
      {success && <p role="status" className="mt-4 text-sm text-green-800 dark:text-green-300">{success}</p>}
      <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-700">
        <h3 className="font-semibold text-slate-900 dark:text-slate-100">Clientes registrados {!loading && loaded && `(${clients.length})`}</h3>
        {loading && <p role="status" className="mt-3 text-sm text-slate-500 dark:text-slate-400">Cargando clientes…</p>}
        {loadError && <div role="alert" className="mt-3 text-sm text-red-700 dark:text-red-300"><p>{loadError}</p><button type="button" onClick={() => setReload(value => value + 1)} disabled={loading || saving || !!removingId} className="mt-2 font-medium text-blue-600 hover:underline dark:text-blue-300">Reintentar</button></div>}
        {!loading && loaded && clients.length === 0 && <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Todavía no agregaste clientes a tu listado.</p>}
        {clients.length > 0 && <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-700">
          {clients.map(client => <li key={client._id} className="flex flex-wrap items-start justify-between gap-3 py-4">
            <div className="min-w-0 text-sm">
              <p className="break-words font-semibold text-slate-900 dark:text-slate-100">{client.fullName}</p>
              <p className="mt-1 break-all text-slate-600 dark:text-slate-300">{client.email}</p>
              <p className="mt-1 text-slate-500 dark:text-slate-400">{client.phone}</p>
            </div>
            <button type="button" onClick={() => removeClient(client)} disabled={saving || loading || !!removingId} aria-label={`Quitar a ${client.fullName} del listado`}
              className="rounded-xl border border-red-200 px-3 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950">{removingId === client._id ? 'Quitando…' : 'Quitar'}</button>
          </li>)}
        </ul>}
      </div>
      <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">Agregar o quitar contactos no concede ni revoca acceso a tus documentos. Para invalidar una clave compartida, usá la rotación en <Link href="/account/api-key" className="font-medium text-blue-600 hover:underline dark:text-blue-300">Mi API Key</Link>.</p>
    </section>
  );
}
