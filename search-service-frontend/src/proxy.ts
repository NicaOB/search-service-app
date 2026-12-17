import { NextRequest, NextResponse } from 'next/server';
import { auth0 } from './lib/auth0';

export async function proxy(request: NextRequest) {
  const response = await auth0.middleware(request);
  if (request.nextUrl.pathname.startsWith('/auth/') || request.nextUrl.pathname === '/') return response;

  const session = await auth0.getSession(request);
  if (!session) {
    if (request.nextUrl.pathname.startsWith('/api/')) {
      return NextResponse.json({ message: 'Debes iniciar sesión.' }, { status: 401 });
    }
    const login = new URL('/auth/login', request.url);
    login.searchParams.set('returnTo', request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(login);
  }
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|logo\\.png$|sitemap.xml|robots.txt).*)'],
};
