'use client';

import { useEffect, useRef, Suspense } from 'react';
import { signIn } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import AnimatedBackground from '@/components/background/animatedBg.ui/index';
import LoadingOverlay from '@/components/ui/loading/index';

/**
 * LOGIC COMPONENT: AutoRedirectContent
 * -------------------------------------
 * Component này đóng vai trò là "Cầu nối" (Bridge) giữa Middleware và SSO Provider.
 * Nhiệm vụ:
 * 1. Đọc 'callbackUrl' từ URL (do Middleware truyền xuống).
 * 2. Kích hoạt NextAuth Client SDK để chuyển hướng sang trang đăng nhập của đối tác.
 */
function AutoRedirectContent() {
    const searchParams = useSearchParams();
    const callbackUrl = searchParams.get('callbackUrl') || '/';

    // Sử dụng Ref để ngăn chặn race condition trong React 18 Strict Mode (Dev env)
    // Đảm bảo hàm signIn chỉ được gọi duy nhất 1 lần khi mount.
    const didRunRef = useRef(false);

    useEffect(() => {
        if (didRunRef.current) return;
        didRunRef.current = true;

        // Core Logic: Gọi SDK đăng nhập
        // Flow: Client -> NextAuth API (/api/auth/signin) -> Provider URL -> Callback
        signIn('my-provider', { callbackUrl }).catch((error) => {
            console.error("[Auth Redirect] Lỗi khởi tạo quy trình đăng nhập:", error);
        });
    }, [callbackUrl]);

    // UI: Giữ trải nghiệm người dùng liền mạch (Seamless UX) trong lúc chờ chuyển hướng
    return (
        <>
            <div className="absolute inset-0 z-0 bg-slate-50">
                <AnimatedBackground />
            </div>
            <LoadingOverlay
                open={true}
                message="Đang kết nối đến hệ thống xác thực..."
                theme="light"
                zIndex={9999}
            />
        </>
    );
}

/**
 * PAGE ENTRY: RedirectPage
 * -------------------------------------
 * Yêu cầu kiến trúc của Next.js App Router:
 * Bắt buộc bọc trong <Suspense> khi sử dụng `useSearchParams`.
 * Nếu thiếu, Next.js sẽ de-opt trang này và gây lỗi build static.
 */
export default function RedirectPage() {
    return (
        <Suspense fallback={
            <LoadingOverlay open={true} message="Đang khởi tạo phiên làm việc..." theme="light" />
        }>
            <AutoRedirectContent />
        </Suspense>
    );
}