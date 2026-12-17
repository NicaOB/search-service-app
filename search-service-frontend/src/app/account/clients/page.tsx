import Link from 'next/link';
import { AccountClientsPanel } from '@/components/account-clients-panel';

export default function ClientsPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 font-sans dark:bg-slate-950 sm:px-8">
      <div className="mx-auto w-full max-w-4xl">
        <Link href="/" className="text-sm text-blue-600 hover:underline dark:text-blue-300">← Volver a mis sitios</Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">Clientes</h1>
        <AccountClientsPanel />
      </div>
    </main>
  );
}
