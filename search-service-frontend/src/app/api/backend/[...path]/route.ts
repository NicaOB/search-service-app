import { NextRequest, NextResponse } from 'next/server';
import { auth0 } from '@/lib/auth0';

async function handle(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  if (!(await auth0.getSession())) {
    return NextResponse.json({ message: 'Debes iniciar sesión.' }, { status: 401 });
  }
  // Cookie-authenticated mutations must originate from this application.
  if (!['GET', 'HEAD'].includes(request.method) &&
      request.headers.get('origin') !== new URL(process.env.APP_BASE_URL!).origin) {
    return NextResponse.json({ message: 'Origen no permitido.' }, { status: 403 });
  }
  const { path } = await context.params;
  const allowedPath = ['sites', 'snapshots'].includes(path[0]) ||
    (path[0] === 'account' && path[1] === 'api-key' &&
      (path.length === 2 || (path.length === 3 && ['rotate', 'rotation-settings'].includes(path[2])))) ||
    (path[0] === 'account' && path[1] === 'clients' &&
      (path.length === 2 || (path.length === 3 && /^[a-f0-9]{24}$/i.test(path[2]))));
  if (!allowedPath ||
      path.some(segment => segment === '.' || segment === '..' || /[\\/]/.test(segment))) {
    return NextResponse.json({ message: 'Ruta no encontrada.' }, { status: 404 });
  }
  let token: string;
  try {
    ({ token } = await auth0.getAccessToken());
  } catch {
    return NextResponse.json({ message: 'Tu sesión expiró. Vuelve a iniciar sesión.' }, { status: 401 });
  }
  const url = new URL(`/${path.map(encodeURIComponent).join('/')}`, process.env.API_URL || 'http://localhost:3000');
  url.search = request.nextUrl.search;
  const response = await fetch(url, {
    method: request.method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.text(),
    cache: 'no-store',
    redirect: 'error',
  });
  return new NextResponse(response.body, {
    status: response.status,
    headers: { 'Content-Type': response.headers.get('content-type') || 'application/json', 'Cache-Control': 'no-store' },
  });
}

export { handle as GET, handle as POST, handle as PATCH, handle as PUT, handle as DELETE };
