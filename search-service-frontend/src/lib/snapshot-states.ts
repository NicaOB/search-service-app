import type { Snapshot } from '@/types';

export const snapshotStates: Record<Snapshot['status'], { label: string; icon: string; className: string }> = {
  FAILED: { label: 'Fallido', icon: '✕', className: 'bg-red-100 text-red-800 border-red-300 dark:bg-red-950 dark:text-red-300 dark:border-red-800' },
  COMPLETED: { label: 'Completado', icon: '✓', className: 'bg-green-100 text-green-800 border-green-300 dark:bg-green-950 dark:text-green-300 dark:border-green-800' },
  RUNNING: { label: 'En ejecución', icon: '◷', className: 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800' },
  RUN: { label: 'En ejecución', icon: '◷', className: 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800' },
  STOP: { label: 'Detenido', icon: '■', className: 'bg-gray-100 text-gray-800 border-gray-300 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700' },
};
