import Image from 'next/image';
import Link from 'next/link';

const loginUrl = '/auth/login?returnTo=%2F';
const loginClass = 'inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600';
const steps = [
  { number: '01', title: 'Elegí tus sitios', description: 'Configurá qué páginas visitar y con qué frecuencia querés actualizar su información.' },
  { number: '02', title: 'Extraé lo que necesitás', description: 'Definí los datos que te interesan y probá la configuración antes de guardar.' },
  { number: '03', title: 'Encontrá y compartí', description: 'Consultá los resultados y conectá otras aplicaciones a tus documentos con la API de búsqueda.' },
];

export function WelcomePage() {
  return (
    <div className="min-h-screen bg-slate-50 font-[family-name:var(--font-geist-sans)] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-8">
          <Link href="/" aria-label="Search Service, inicio" className="flex min-w-0 items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600">
            <Image src="/logo.png" alt="" width={40} height={44} className="h-11 w-10 shrink-0 object-contain" />
            <span className="break-words text-lg leading-none font-bold tracking-[-0.045em] sm:text-2xl">Search Service</span>
          </Link>
          <a href={loginUrl} className="shrink-0 rounded-xl px-3 py-2 text-sm font-semibold text-blue-600 transition-colors hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-blue-300 dark:hover:bg-blue-950">Iniciar sesión <span aria-hidden="true">↗</span></a>
        </div>
      </header>

      <main>
        <section aria-labelledby="welcome-title" className="relative isolate overflow-hidden">
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-8 -z-10 h-96 w-96 rounded-full bg-blue-100/60 blur-3xl dark:bg-blue-950/40" />
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
            <div>
              <h1 id="welcome-title" className="max-w-2xl text-4xl leading-[1.1] font-bold tracking-tight sm:text-5xl lg:text-6xl">La información que buscás, <span className="text-blue-600 dark:text-blue-400">a tu alcance.</span></h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">Con una simple configuración, empezá a rastrear las páginas que vos quieras.</p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a href={loginUrl} className={loginClass}>Iniciar sesión <span aria-hidden="true">→</span></a>
                <a href="#como-funciona" className="rounded-xl px-3 py-3 text-sm font-medium text-slate-600 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-300 dark:hover:text-blue-300">Conocé cómo funciona <span aria-hidden="true">↓</span></a>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-sm">
              <div aria-hidden="true" className="absolute inset-8 -z-10 rounded-full bg-orange-100 blur-3xl dark:bg-orange-950/30" />
              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_6px_20px_-8px_rgba(15,23,42,0.18)] transition-[translate,box-shadow,border-color] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-blue-200 hover:shadow-[0_12px_28px_-8px_rgba(15,23,42,0.22)] motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none dark:border-slate-700/80 dark:bg-slate-900 dark:hover:border-blue-800 sm:p-8">
                <Image src="/logo.png" alt="Mascota de Search Service: un perro naranja y azul con un gráfico de conexiones" width={260} height={287} preload className="mx-auto my-6 h-auto w-52 object-contain sm:w-60" />
                <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-950">
                  <p className="font-semibold">De páginas a documentos</p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">Un espacio para organizar tus rastreos y consultar la información que importa.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="como-funciona" aria-labelledby="how-it-works-title" className="scroll-mt-6 border-t border-slate-200/80 bg-white px-4 py-12 dark:border-slate-800 dark:bg-slate-900/40 sm:px-8 sm:py-16">
          <div className="mx-auto max-w-6xl">
            <h2 id="how-it-works-title" className="text-2xl font-bold tracking-tight sm:text-3xl">Un recorrido simple, de principio a fin.</h2>
            <ol className="mt-8 grid gap-5 md:grid-cols-3">
              {steps.map(step => (
                <li key={step.number} className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_6px_20px_-8px_rgba(15,23,42,0.18)] transition-[translate,box-shadow,border-color] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-blue-200 hover:shadow-[0_12px_28px_-8px_rgba(15,23,42,0.22)] motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none dark:border-slate-700/80 dark:bg-slate-900 dark:hover:border-blue-800">
                  <span aria-hidden="true" className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-sm font-bold text-blue-600 dark:bg-blue-950 dark:text-blue-300">{step.number}</span>
                  <h3 className="mt-5 font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>
      <footer className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 px-4 py-6 text-xs text-slate-500 dark:text-slate-400 sm:px-8">
        <p>Search Service</p>
        <p>Tus sitios y documentos, en tu propia cuenta.</p>
      </footer>
    </div>
  );
}
