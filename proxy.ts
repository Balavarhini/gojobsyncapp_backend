import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';
import { getUserJwtSecret } from './lib/auth';
import { STAFF_ROLES } from './lib/roles';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const JWT_SECRET = getUserJwtSecret();

  // 1. Protect /api/admin routes (except public admin login)
  if (pathname.startsWith('/api/admin') && pathname !== '/api/admin/login') {
    let token = request.cookies.get('token')?.value;
    if (!token) {
      const authHeader = request.headers.get('authorization');
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7).trim();
      }
    }

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized: Staff session required' }, { status: 401 });
    }

    try {
      const { payload } = await jwtVerify(token, JWT_SECRET);
      const role = payload.role as string;
      if (!STAFF_ROLES.includes(role)) {
        return NextResponse.json({ error: 'Forbidden: Staff privileges required' }, { status: 403 });
      }
    } catch (error) {
      return NextResponse.json({ error: 'Unauthorized: Invalid or expired session' }, { status: 401 });
    }
  }

  // 2. Protect /superadmin-erp routes
  if (pathname === '/superadmin-erp' || (pathname.startsWith('/superadmin-erp/') && pathname !== '/superadmin-erp/login')) {
    const token = request.cookies.get('token')?.value;

    if (!token) {
      return NextResponse.redirect(new URL('/superadmin-erp/login', request.url));
    }

    try {
      const { payload } = await jwtVerify(token, JWT_SECRET);
      if (payload.role !== 'super_admin' && payload.role !== 'super_admin_erp') {
        return NextResponse.redirect(new URL('/superadmin-erp/login', request.url));
      }
    } catch (error) {
      return NextResponse.redirect(new URL('/superadmin-erp/login', request.url));
    }
  }

  // 3. Protect /admin-erp routes
  if (pathname === '/admin-erp' || (pathname.startsWith('/admin-erp/') && pathname !== '/admin-erp/login')) {
    const token = request.cookies.get('token')?.value;

    if (!token) {
      return NextResponse.redirect(new URL('/admin-erp/login', request.url));
    }

    try {
      const { payload } = await jwtVerify(token, JWT_SECRET);
      const allowed = ['admin', 'super_admin', 'admin_erp', 'super_admin_erp'];
      if (!allowed.includes(payload.role as string)) {
        return NextResponse.redirect(new URL('/admin-erp/login', request.url));
      }
    } catch (error) {
      return NextResponse.redirect(new URL('/admin-erp/login', request.url));
    }
  }

  // 4. Protect /crm child routes (workspaces) — /crm is the login page itself
  if (pathname.startsWith('/crm/')) {
    const token = request.cookies.get('token')?.value;
    const fullPathWithSearch = request.nextUrl.search ? `${pathname}${request.nextUrl.search}` : pathname;
    const redirectUrl = new URL('/crm', request.url);
    redirectUrl.searchParams.set('redirect', fullPathWithSearch);

    if (!token) {
      return NextResponse.redirect(redirectUrl);
    }

    try {
      await jwtVerify(token, JWT_SECRET);
    } catch (error) {
      return NextResponse.redirect(redirectUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/superadmin-erp/:path*',
    '/superadmin-erp',
    '/admin-erp/:path*',
    '/admin-erp',
    '/crm/:path*',
    '/api/admin/:path*',
  ],
};
