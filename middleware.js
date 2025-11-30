import { NextResponse } from 'next/server';

// 1. CẤU HÌNH CÁC ROUTE CẦN BẢO VỆ
const PROTECTED_ROUTES = [
    '/auth',
];

// 2. HÀM KIỂM TRA COOKIE
function hasAuthCookie(req) {
    const cookies = req.cookies;
    return (
        cookies.has('authjs.session-token') ||
        cookies.has('__Secure-authjs.session-token') ||
        cookies.has('next-auth.session-token') ||
        cookies.has('__Secure-next-auth.session-token')
    );
}

// 3. HÀM MATCH PATH
function matchesPath(path, list) {
    return list.some((route) => path === route || path.startsWith(`${route}/`));
}

export function middleware(request) {
    const { nextUrl } = request;
    const { pathname } = nextUrl;

    // Bỏ qua file tĩnh, API và chính trang /redirect để tránh lặp vô tận
    if (
        pathname.startsWith('/_next') ||
        pathname.startsWith('/assets') ||
        pathname.startsWith('/favicon.ico') ||
        pathname.startsWith('/api') ||
        pathname === '/redirect' // QUAN TRỌNG: Không chặn trang này
    ) {
        return NextResponse.next();
    }

    const isLoggedIn = hasAuthCookie(request);
    const isProtectedRoute = matchesPath(pathname, PROTECTED_ROUTES);

    // --- LOGIC CHÍNH ---

    // Nếu vào route bảo mật mà chưa login -> Chuyển sang trang trung gian /redirect
    if (isProtectedRoute && !isLoggedIn) {
        const redirectUrl = new URL('/redirect', nextUrl.origin);

        // Gắn link gốc vào để lát nữa login xong quay lại đúng chỗ
        redirectUrl.searchParams.set('callbackUrl', nextUrl.href);

        return NextResponse.redirect(redirectUrl);
    }

    return NextResponse.next();
}

export const config = {
    matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};