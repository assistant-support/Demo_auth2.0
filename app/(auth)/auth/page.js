import Link from 'next/link';
import AnimatedBackground from '@/components/background/animatedBg.ui';

export default function ProtectedPage() {
    return (
        <main className="relative min-h-screen flex flex-col items-center justify-center p-6 font-sans text-slate-800">
            <div className="absolute inset-0 z-0 bg-slate-50">
                <AnimatedBackground />
            </div>
            <div className="z-10 w-full max-w-5xl">
                <div className="bg-white/80 backdrop-blur-xl border border-white/50 shadow-2xl rounded-3xl overflow-hidden ring-1 ring-slate-900/5">
                    <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-8 text-white relative overflow-hidden">
                        <div className="absolute bottom-0 left-0 -mb-6 -ml-6 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>
                        <div className="absolute top-0 right-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>

                        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                            <div>
                                <div className="flex items-center gap-2 mb-2">
                                    <span className="px-2 py-1 rounded bg-white/20 text-xs font-bold uppercase tracking-widest border border-white/30 shadow-sm">
                                        Protected Zone
                                    </span>
                                    <span className="px-2 py-1 rounded bg-indigo-400/30 text-indigo-100 text-xs font-bold uppercase tracking-widest border border-indigo-400/40 shadow-sm">
                                        Token Verified
                                    </span>
                                </div>
                                <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Trang Bảo Mật</h1>
                                <p className="text-indigo-100 mt-1 font-medium">Bạn nhìn thấy trang này nghĩa là bạn đã đăng nhập thành công.</p>
                            </div>
                            <div className="p-4 bg-white/10 rounded-2xl border border-white/20 backdrop-blur-md shadow-inner">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-10 h-10 text-white">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 0A2.25 2.25 0 014.5 10.5v6.75a2.25 2.25 0 012.25 2.25h10.5a2.25 2.25 0 012.25-2.25v-6.75a2.25 2.25 0 01-2.25-2.25H6.75z" />
                                </svg>
                            </div>
                        </div>
                    </div>

                    <div className="p-8 md:p-10 space-y-12">
                        <section>
                            <h2 className="text-xl font-bold text-slate-800 mb-8 flex items-center gap-2">
                                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-indigo-100 text-indigo-600">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                                </span>
                                Tại sao bạn vào được đây?
                            </h2>

                            <div className="relative">
                                <div className="hidden md:block absolute top-1/2 left-0 w-full h-0.5 bg-slate-100 -translate-y-1/2 z-0"></div>
                                <div className="grid gap-6 md:grid-cols-3 relative z-10">
                                    <div className="group bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all">
                                        <div className="flex justify-between items-start mb-3">
                                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Bước 1</span>
                                            <span className="h-6 w-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 text-xs">1</span>
                                        </div>
                                        <div className="font-mono text-xs bg-slate-100 p-2 rounded text-slate-600 mb-2 truncate">
                                            Cookie: session-token=...
                                        </div>
                                        <h3 className="font-bold text-slate-700">Gửi Request</h3>
                                        <p className="text-sm text-slate-500 mt-1">Trình duyệt gửi yêu cầu truy cập kèm theo "Chìa khóa" (Cookie) của bạn.</p>
                                    </div>
                                    <div className="group bg-indigo-50 p-6 rounded-2xl border border-indigo-200 shadow-sm hover:shadow-md transition-all ring-2 ring-indigo-500/10">
                                        <div className="flex justify-between items-start mb-3">
                                            <span className="text-xs font-bold text-indigo-500 uppercase tracking-wider">Bước 2</span>
                                            <svg className="w-6 h-6 text-indigo-500 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                        </div>
                                        <div className="font-mono text-xs bg-white/60 p-2 rounded text-indigo-700 mb-2 font-bold">
                                            if (!token) return redirect
                                        </div>
                                        <h3 className="font-bold text-indigo-800">Middleware Chặn</h3>
                                        <p className="text-sm text-indigo-600 mt-1">Server chặn ngay ở cửa, giải mã Token. Nếu hợp lệ mới mở cổng.</p>
                                    </div>
                                    <div className="group bg-green-50 p-6 rounded-2xl border border-green-200 shadow-sm hover:shadow-md transition-all">
                                        <div className="flex justify-between items-start mb-3">
                                            <span className="text-xs font-bold text-green-600 uppercase tracking-wider">Bước 3</span>
                                            <span className="h-6 w-6 rounded-full bg-green-200 text-green-700 flex items-center justify-center text-xs font-bold">✓</span>
                                        </div>
                                        <div className="font-mono text-xs bg-white/60 p-2 rounded text-green-700 mb-2 font-bold">
                                            Render: Page Component
                                        </div>
                                        <h3 className="font-bold text-green-800">Hiển thị Trang</h3>
                                        <p className="text-sm text-green-700 mt-1">Bạn nhìn thấy nội dung này vì bạn là người dùng hợp lệ.</p>
                                    </div>

                                </div>
                            </div>
                        </section>
                        <div className="grid md:grid-cols-2 gap-8">
                            <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200">
                                <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                                    <svg className="w-5 h-5 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                                    Dữ liệu User (Demo)
                                </h3>
                                <div className="space-y-3">
                                    <div className="flex items-center gap-4 p-3 bg-white rounded-lg border border-slate-100 shadow-sm">
                                        <div className="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">U</div>
                                        <div>
                                            <p className="text-sm font-bold text-slate-700">User Name</p>
                                            <p className="text-xs text-slate-500">user@example.com</p>
                                        </div>
                                        <span className="ml-auto px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full font-bold">Active</span>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-2">
                                        *Trong thực tế, bạn sẽ dùng hàm <code className="bg-slate-200 px-1 rounded">auth()</code> hoặc <code className="bg-slate-200 px-1 rounded">useSession</code> để lấy dữ liệu thật của người dùng tại đây.
                                    </p>
                                </div>
                            </div>
                            <div className="space-y-4">
                                <h3 className="text-lg font-bold text-slate-800">Lợi ích của Protected Route</h3>
                                <ul className="space-y-2">
                                    {[
                                        "Bảo vệ dữ liệu nhạy cảm",
                                        "Ngăn chặn truy cập trái phép từ URL",
                                        "SSR: Không bị lỗi 'nháy' giao diện (Flash of Content)",
                                        "Tự động Redirect nếu Token hết hạn"
                                    ].map((text, i) => (
                                        <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                                            <svg className="w-5 h-5 text-purple-500 shrink-0" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                                            {text}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                        <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row justify-center gap-4">
                            <Link
                                href="/"
                                className="px-6 py-2.5 rounded-full border border-slate-300 text-slate-600 font-medium hover:bg-slate-50 transition-colors text-center"
                            >
                                ← Về Trang chủ
                            </Link>
                            <Link
                                href="/api/auth/signout"
                                className="px-6 py-2.5 rounded-full bg-red-50 text-red-600 border border-red-100 font-medium hover:bg-red-100 transition-colors text-center flex items-center justify-center gap-2"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
                                Thử Đăng xuất
                            </Link>
                        </div>

                    </div>
                </div>
            </div>
        </main>
    );
}