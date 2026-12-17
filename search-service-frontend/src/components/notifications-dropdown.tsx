'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { fetchApi } from '@/lib/api';

interface FailureNotification {
  id: string;
  siteId: string;
  siteName: string;
  failedAt?: string;
  message: string;
}

function loadReadIds(key: string): Set<string> {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key) || '[]');
    return new Set(Array.isArray(data) ? data.filter((id): id is string => typeof id === 'string') : []);
  } catch { return new Set(); }
}

export function NotificationsDropdown({ accountId }: { accountId: string }) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<FailureNotification[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [clearing, setClearing] = useState(false);
  const clearingRef = useRef(false);
  const readIdsRef = useRef(new Set<string>());
  const dismissedIdsRef = useRef(new Set<string>());
  const container = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const storageKey = `search-service-read-notifications:${accountId}`;
  const dismissedStorageKey = `search-service-cleared-notifications:${accountId}`;

  useEffect(() => {
    let cancelled = false;
    let fetching = false;
    const controller = new AbortController();
    async function refresh() {
      if (fetching || document.hidden) return;
      fetching = true;
      try {
        const items = await fetchApi<FailureNotification[]>('/snapshots/notifications', { cache: 'no-store', signal: controller.signal });
        if (!cancelled) {
          setNotifications(items);
          setError(false);
          // Keep the in-memory state too, in case browser storage is disabled.
          const stored = loadReadIds(storageKey);
          const read = new Set([...readIdsRef.current, ...stored]);
          readIdsRef.current = read;
          setReadIds(read);
          const dismissed = new Set([...dismissedIdsRef.current, ...loadReadIds(dismissedStorageKey)]);
          dismissedIdsRef.current = dismissed;
          setDismissedIds(dismissed);
        }
      } catch {
        if (!cancelled) setError(true);
      } finally {
        fetching = false;
        if (!cancelled) setLoading(false);
      }
    }
    const onVisibility = () => { if (!document.hidden) void refresh(); };
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) {
        const read = loadReadIds(storageKey);
        readIdsRef.current = read;
        setReadIds(read);
      }
      if (event.key === dismissedStorageKey || event.key === null) {
        const dismissed = loadReadIds(dismissedStorageKey);
        dismissedIdsRef.current = dismissed;
        setDismissedIds(dismissed);
      }
    };
    void refresh();
    const interval = window.setInterval(() => { void refresh(); }, 15_000);
    window.addEventListener('focus', onVisibility);
    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelled = true;
      controller.abort();
      window.clearInterval(interval);
      window.removeEventListener('focus', onVisibility);
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [storageKey, dismissedStorageKey]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !container.current?.contains(event.target)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  function markRead(ids: string[]) {
    const next = new Set([...readIdsRef.current, ...ids]);
    readIdsRef.current = next;
    setReadIds(next);
    try { localStorage.setItem(storageKey, JSON.stringify([...next])); } catch { /* Reading still works for this session. */ }
  }

  const visibleNotifications = notifications.filter(item => !dismissedIds.has(item.id));
  const unread = visibleNotifications.filter(item => !readIds.has(item.id)).length;
  const hasReadNotifications = visibleNotifications.some(item => readIds.has(item.id));

  async function clearReadNotifications() {
    if (clearingRef.current) return;
    const idsToClear = new Set(visibleNotifications.filter(item => readIdsRef.current.has(item.id)).map(item => item.id));
    if (idsToClear.size === 0) return;
    // Keep focus inside the panel when the action becomes disabled or an item
    // disappears, so the dropdown's blur handler doesn't close it.
    panel.current?.focus({ preventScroll: true });
    clearingRef.current = true;
    setClearing(true);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const rows = panel.current?.querySelectorAll<HTMLElement>('[data-notification-id]') ?? [];
      const animations = [...rows]
        .filter(row => idsToClear.has(row.dataset.notificationId || '') && typeof row.animate === 'function')
        .map(row => row.animate([
          { opacity: 1, height: `${row.getBoundingClientRect().height}px`, transform: 'translateX(0)' },
          { opacity: 0, height: '0px', transform: 'translateX(12px)' },
        ], { duration: 280, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' }));
      await Promise.all(animations.map(animation => animation.finished.catch(() => {})));
    }
    const dismissed = new Set([
      ...dismissedIdsRef.current,
      ...idsToClear,
    ]);
    dismissedIdsRef.current = dismissed;
    setDismissedIds(dismissed);
    try { localStorage.setItem(dismissedStorageKey, JSON.stringify([...dismissed])); } catch { /* Keep cleared notifications hidden for this session. */ }
    clearingRef.current = false;
    setClearing(false);
  }

  return (
    <div ref={container} className="relative" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <button ref={trigger} type="button" aria-label={`Notificaciones${unread ? `: ${unread} sin leer` : ''}`}
        aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(value => !value)}
        className="relative flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-800 dark:hover:bg-blue-950 dark:hover:text-blue-300">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" /></svg>
        {unread > 0 && <span aria-hidden="true" className="absolute -right-1 -top-1 min-w-5 rounded-full bg-red-600 px-1 text-center text-[10px] font-semibold leading-5 text-white ring-2 ring-white dark:ring-slate-900">{unread > 99 ? '99+' : unread}</span>}
      </button>
      <span role="status" className="sr-only">{unread > 0 ? `${unread} corridas fallidas sin leer` : ''}</span>
      {open && (
        <section ref={panel} id={panelId} tabIndex={-1} aria-label="Notificaciones de corridas fallidas"
          className="fixed right-4 top-20 z-50 w-96 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_16px_40px_-12px_rgba(15,23,42,0.3)] dark:border-slate-700/80 dark:bg-slate-900 sm:absolute sm:right-0 sm:top-full sm:mt-3">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 dark:border-slate-700">
            <h2 className="font-semibold text-slate-900 dark:text-slate-100">Notificaciones</h2>
            <div className="flex flex-wrap items-center gap-3">
              {unread > 0 && <button type="button" disabled={clearing} onClick={() => { panel.current?.focus({ preventScroll: true }); markRead(visibleNotifications.map(item => item.id)); }} className="text-xs font-medium text-blue-600 hover:underline disabled:opacity-40 dark:text-blue-300">Marcar todas como leídas</button>}
              <button type="button" onClick={clearReadNotifications} disabled={!hasReadNotifications || clearing} aria-label="Limpiar notificaciones leídas"
                className="text-xs font-medium text-slate-600 hover:underline disabled:opacity-40 disabled:no-underline dark:text-slate-300">{clearing ? 'Limpiando…' : 'Limpiar'}</button>
            </div>
          </div>
          {loading && <p role="status" className="p-4 text-sm text-slate-500 dark:text-slate-400">Cargando notificaciones…</p>}
          {error && <p role="status" className="p-4 text-sm text-amber-800 dark:text-amber-300">No se pudieron actualizar los avisos. Se volverá a intentar automáticamente.</p>}
          {!loading && !error && visibleNotifications.length === 0 && <p role="status" className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">No tenés notificaciones para mostrar.</p>}
          {visibleNotifications.length > 0 && <ul className="max-h-[min(26rem,60vh)] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700">
            {visibleNotifications.map(item => <li key={item.id} data-notification-id={item.id} className="overflow-hidden">
              <Link href={`/sites/${item.siteId}/snapshots?snapshot=${item.id}`} onClick={() => { markRead([item.id]); setOpen(false); }}
                className={`flex items-start gap-3 p-4 text-sm transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-600 dark:hover:bg-slate-800 ${!readIds.has(item.id) ? 'bg-blue-50/60 dark:bg-blue-950/30' : ''}`}>
                <span aria-hidden="true" className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-red-100 font-bold text-red-700 dark:bg-red-950 dark:text-red-300">!</span>
                <div className="min-w-0 flex-1">
                  <p className="break-words font-semibold text-slate-900 dark:text-slate-100">Falló una corrida de {item.siteName}</p>
                  <p className="mt-1 line-clamp-2 break-words text-slate-600 dark:text-slate-300">{item.message}</p>
                  {item.failedAt && <time dateTime={item.failedAt} className="mt-2 block text-xs text-slate-500 dark:text-slate-400">{new Date(item.failedAt).toLocaleString()}</time>}
                  <span className="mt-2 block text-xs font-medium text-blue-600 dark:text-blue-300">Ver snapshot</span>
                </div>
                {!readIds.has(item.id) && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-blue-600"><span className="sr-only">Sin leer</span></span>}
              </Link>
            </li>)}
          </ul>}
        </section>
      )}
    </div>
  );
}
