import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
    const token = request.cookies.get('token')?.value;
    const { pathname } = request.nextUrl;

    // 1. If trying to access dashboard...
    if (pathname.startsWith('/dashboard')) {
        // No token? -> Login
        if (!token) {
            const loginUrl = new URL('/login', request.url);
            loginUrl.searchParams.set('from', pathname);
            return NextResponse.redirect(loginUrl);
        }

        // Have token? -> Validate with backend
        try {
            // Use env var or default to likely backend port (3001, 5000, or 8000 - adjusting to localhost:3000 based on prev context or user config)
            // Note: If Backend and Frontend share localhost:3000, there's a port conflict. 
            // Assuming API_BASE_URL is correct in .env
            const apiUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000/api/v1';

            const res = await fetch(`${apiUrl}/auth/me`, {
                headers: {
                    'x-auth-token': token
                }
            });

            if (!res.ok) {
                // Token invalid (401/403) -> Clear cookie and redirect
                const response = NextResponse.redirect(new URL('/login', request.url));
                response.cookies.delete('token');
                return response;
            }

            // Valid token -> Allow
            return NextResponse.next();

        } catch (error) {
            console.error("Auth validation error:", error);
            // If backend is down, maybe allow or block? Safe fail -> Block
            const response = NextResponse.redirect(new URL('/login', request.url));
            // Only clear if we are sure it's invalid? network error might be temporary.
            // But for safety, cleaner to ask login.
            return response;
        }
    }

    // 2. Redirect root / to /dashboard if logged in (and valid)
    if (pathname === '/') {
        if (token) {
            // We could validate here too, or let dashboard middleware handle it (double redirect)
            return NextResponse.redirect(new URL('/dashboard', request.url));
        }
        // If no token, standard next behavior (likely landing page or login)
        // If you want root -> login:
        return NextResponse.redirect(new URL('/login', request.url));
    }

    // 3. Prevent staying on login/signup if already logged in
    if ((pathname.startsWith('/login') || pathname.startsWith('/signup')) && token) {
        // Optimistic redirect, actual validation happens on /dashboard
        return NextResponse.redirect(new URL('/dashboard', request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        /*
         * Match all request paths except for the ones starting with:
         * - api (API routes)
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         */
        '/((?!api|_next/static|_next/image|favicon.ico).*)',
    ],
};
