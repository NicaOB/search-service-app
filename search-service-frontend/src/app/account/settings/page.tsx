import Link from 'next/link';
import { ThemeSettings } from '@/components/theme-settings';
import { ApiKeyRotationSettings } from '@/components/api-key-rotation-settings';

export default function SettingsPage() {
  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 px-4 py-8 font-sans sm:px-8">
      <div className="mx-auto w-full max-w-4xl">
        <Link href="/" className="text-sm text-blue-600 dark:text-blue-300 hover:underline">← Volver a mis sitios</Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">Configuración</h1>
        <ThemeSettings />
        <ApiKeyRotationSettings />
      </div>
    </main>
  );
}
