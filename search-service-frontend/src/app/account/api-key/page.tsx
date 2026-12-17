import Link from 'next/link';
import { AccountApiKeyPanel } from '@/components/account-api-key-panel';

export default function ApiKeyPage() {
  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 px-4 py-8 font-sans sm:px-8">
      <div className="mx-auto w-full max-w-4xl">
      <Link href="/" className="text-sm text-blue-600 dark:text-blue-300 hover:underline">← Volver a mis sitios</Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">Mi API Key</h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Esta clave pertenece a tu cuenta. Podés verla y copiarla cada vez que ingreses a esta sección.</p>
      <AccountApiKeyPanel />
      </div>
    </main>
  );
}
