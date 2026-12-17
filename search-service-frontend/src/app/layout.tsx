import { auth0 } from "@/lib/auth0";
import Link from 'next/link';
import Image from 'next/image';
import { ProfileDropdown } from '@/components/profile-dropdown';
import { NotificationsDropdown } from '@/components/notifications-dropdown';
import { ThemeObserver } from '@/components/theme-observer';
import { themeInitializationScript } from '@/lib/theme';
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Search Service",
  icons: {
    icon: { url: '/logo.png', type: 'image/png' },
    shortcut: '/logo.png',
  },
  description: "Automatizá el rastreo de tus sitios web, extraé información y buscá entre tus documentos con Search Service.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const session = await auth0.getSession();
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head><script dangerouslySetInnerHTML={{ __html: themeInitializationScript }} /></head>
      <body className="min-h-full flex flex-col">
        <ThemeObserver />
        {session && (
          <header className="sticky top-0 z-50 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 shadow-sm sm:px-8">
            <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
              <Link href="/" className="flex min-w-0 items-center gap-3 rounded-lg text-slate-900 transition-colors hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 dark:text-slate-100 dark:hover:text-blue-300">
                <Image src="/logo.png" alt="" width={40} height={44} className="h-11 w-10 shrink-0 object-contain" />
                <span className="break-words font-[family-name:var(--font-geist-sans)] text-lg leading-none font-bold tracking-[-0.045em] sm:text-2xl">Search Service</span>
              </Link>
              <div className="flex items-center gap-3">
                <NotificationsDropdown key={session.user.sub} accountId={session.user.sub} />
                <ProfileDropdown name={session.user.name || session.user.email || 'Mi cuenta'} email={session.user.email} picture={session.user.picture} />
              </div>
            </div>
          </header>
        )}
        {children}
      </body>
    </html>
  );
}
