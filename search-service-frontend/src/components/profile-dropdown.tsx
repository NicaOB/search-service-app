'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

export function ProfileDropdown({ name, email, picture }: { name: string; email?: string; picture?: string }) {
  const [open, setOpen] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'U';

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

  const avatar = picture && !imageFailed ? (
    <Image src={picture} alt="" width={40} height={40} unoptimized onError={() => setImageFailed(true)} className="h-10 w-10 rounded-full object-cover" />
  ) : <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-950 text-sm font-semibold text-blue-700 dark:text-blue-300">{initials}</span>;

  const itemClass = 'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 transition-colors hover:bg-blue-50 dark:hover:bg-blue-950 hover:text-blue-700 dark:hover:text-blue-300 focus-visible:outline-2 focus-visible:outline-blue-600';

  return (
    <div ref={container} className="relative" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <button ref={trigger} type="button" aria-label="Opciones de mi cuenta" aria-expanded={open} aria-controls={panelId}
        onClick={() => setOpen(value => !value)}
        className="flex items-center gap-3 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 pr-3 shadow-sm transition-colors hover:border-blue-200 dark:hover:border-blue-800 hover:bg-slate-50 dark:hover:bg-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
        {avatar}
        <span className="hidden max-w-40 truncate text-sm font-medium text-slate-700 dark:text-slate-300 sm:block">{name}</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={`h-4 w-4 text-slate-500 dark:text-slate-400 transition-transform duration-200 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {open && (
        <div id={panelId} className="absolute right-0 top-full z-50 mt-3 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-2 shadow-[0_16px_40px_-12px_rgba(15,23,42,0.3)]">
          <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-700 px-3 py-4">
            <div className="shrink-0">{avatar}</div>
            <div className="min-w-0">
              <p className="truncate font-semibold text-slate-900 dark:text-slate-100">{name}</p>
              {email && <p className="mt-0.5 break-all text-sm text-slate-500 dark:text-slate-400">{email}</p>}
            </div>
          </div>
          <nav aria-label="Opciones de mi cuenta" className="space-y-1 py-2">
            <Link href="/" onClick={() => setOpen(false)} className={itemClass}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5"><path d="m3 10 9-7 9 7M5 9v12h14V9M9 21v-8h6v8" /></svg>
              Mis sitios
            </Link>
            <Link href="/account/api-key" onClick={() => setOpen(false)} className={itemClass}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5"><circle cx="8" cy="9" r="5" /><path d="m12 12 9 9m-4-4 3-3m-6 0 3-3" /></svg>
              Mi API Key
            </Link>
          <Link href="/account/clients" onClick={() => setOpen(false)} className={itemClass}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5"><circle cx="9" cy="8" r="3" /><path d="M3 21v-2a6 6 0 0 1 12 0v2m1-16a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 4v2" /></svg>
            Clientes
          </Link>
          <Link href="/account/settings" onClick={() => setOpen(false)} className={itemClass}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5"><path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" /><path d="m10 3-1 3-3 1-3 3v4l3 3 3 1 1 3h4l1-3 3-1 3-3v-4l-3-3-3-1-1-3Z" /></svg>
            Configuración
          </Link>
          <Link href="/help" onClick={() => setOpen(false)} className={itemClass}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5"><circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.5 2.5 0 1 1 4.2 1.8c-1 .7-1.7 1.1-1.7 2.7M12 16v1" /></svg>
            Ayuda
          </Link>
          </nav>
          <div className="border-t border-slate-100 dark:border-slate-700 pt-2">
            <a href="/auth/logout" className={itemClass}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5"><path d="M10 4H4v16h6m4-12 4 4-4 4m-6-4h13" /></svg>
              Cerrar sesión
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
