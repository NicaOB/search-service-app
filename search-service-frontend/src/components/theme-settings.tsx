'use client';

import { useSyncExternalStore } from 'react';
import { getThemePreference, setThemePreference, subscribeThemePreference } from '@/lib/theme';

const options = [
  { value: 'light', label: 'Claro', icon: '☀', description: 'Fondos claros y tonos azules.' },
  { value: 'dark', label: 'Oscuro', icon: '☾', description: 'Fondos oscuros y texto claro.' },
  { value: 'system', label: 'Según el sistema', icon: '▣', description: 'Sigue la apariencia del sistema operativo.' },
] as const;

export function ThemeSettings() {
  const preference = useSyncExternalStore(subscribeThemePreference, getThemePreference, () => 'system' as const);
  return (
    <fieldset className="mt-6 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-5 shadow-[0_6px_20px_-8px_rgba(15,23,42,0.18)] sm:p-6">
      <legend className="sr-only">Apariencia del sistema</legend>
      <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Apariencia</h2>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Elegí cómo querés ver el sistema. La preferencia se guarda en este navegador.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {options.map(option => (
          <label key={option.value} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${preference === option.value ? 'border-blue-500 bg-blue-50 dark:bg-blue-950' : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-950'}`}>
            <input type="radio" name="theme" value={option.value} checked={preference === option.value} onChange={() => setThemePreference(option.value)} className="mt-1 accent-blue-600" />
            <span>
              <span className="block font-medium text-slate-900 dark:text-slate-100"><span aria-hidden="true">{option.icon} </span>{option.label}</span>
              <span className="mt-1 block text-sm text-slate-500 dark:text-slate-400">{option.description}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
