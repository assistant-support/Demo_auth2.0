import Link from 'next/link';
import AnimatedBackground from '@/components/background/animatedBg.ui'; // Nhớ check đúng đường dẫn import

export default function PublicPage() {
    return (
        <main className="relative min-h-screen flex flex-col items-center justify-center p-6 font-sans text-slate-800">

            {/* 1. Nền động (Giữ đồng bộ) */}
            <div className="absolute inset-0 z-0 bg-slate-50">
                <AnimatedBackground />
            </div>

            {/* 2. Nội dung chính */}
            <div className="z-10 w-full max-w-5xl">

                {/* Khung kính mờ chính */}
                <div className="bg-white/60 backdrop-blur-xl border border-white/50 shadow-2xl rounded-3xl overflow-hidden">

                    {/* Header */}
                    <div className="bg-gradient-to-r from-blue-600 to-cyan-500 p-8 text-white relative overflow-hidden">
                        {/* Decorate background header */}
                        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-32 h-32 bg-white/20 rounded-full blur-2xl"></div>

                        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                            <div>
                                <div className="flex items-center gap-2 mb-2">
                                    <span className="px-2 py-1 rounded bg-white/20 text-xs font-bold uppercase tracking-widest border border-white/30">
                                        Public Zone
                                    </span>
                                    <span className="px-2 py-1 rounded bg-green-400/20 text-green-100 text-xs font-bold uppercase tracking-widest border border-green-400/30">
                                        Access Granted
                                    </span>
                                </div>
                                <h1 className="text-3xl md:text-4xl font-bold">Trang Công Khai</h1>
                                <p className="text-blue-100 mt-1">Không yêu cầu xác thực • Middleware cho qua</p>
                            </div>

                            {/* Icon Open Lock */}
                            <div className="p-3 bg-white/10 rounded-2xl border border-white/20 backdrop-blur-sm">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10 text-white">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 10.5V6.75a4.5 4.5 0 119 0v3.75M3.75 21.75h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H3.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                                </svg>
                            </div>
                        </div>
                    </div>

                    <div className="p-8 md:p-10 space-y-10">

                        {/* PHẦN 1: MÔ TẢ LUỒNG (FLOWCHART CSS) */}
                        <section>
                            <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                Luồng Xử Lý (Logic Flow)
                            </h2>

                            <div className="relative">
                                {/* Đường nối dọc */}
                                <div className="absolute left-6 top-4 bottom-4 w-0.5 bg-slate-200 hidden md:block"></div>

                                <div className="grid gap-6 md:grid-cols-3">

                                    {/* Bước 1 */}
                                    <div className="relative z-10 bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-2">
                                        <span className="text-xs font-bold text-slate-400 uppercase">Bước 1: Request</span>
                                        <div className="font-mono text-sm bg-slate-100 p-2 rounded text-slate-600">GET /pub</div>
                                        <p className="text-sm text-slate-600">Người dùng truy cập vào đường dẫn công khai.</p>
                                    </div>

                                    {/* Bước 2 */}
                                    <div className="relative z-10 bg-blue-50 p-5 rounded-xl border border-blue-200 shadow-sm flex flex-col gap-2">
                                        <span className="text-xs font-bold text-blue-500 uppercase">Bước 2: Middleware</span>
                                        <div className="font-mono text-sm text-blue-700 font-bold">isProtected('/pub') ?</div>
                                        <p className="text-sm text-blue-800">
                                            Hệ thống kiểm tra xem trang này có nằm trong danh sách đen không? <br />
                                            <strong>Kết quả: FALSE (Không)</strong>
                                        </p>
                                    </div>

                                    {/* Bước 3 */}
                                    <div className="relative z-10 bg-green-50 p-5 rounded-xl border border-green-200 shadow-sm flex flex-col gap-2">
                                        <span className="text-xs font-bold text-green-600 uppercase">Bước 3: Response</span>
                                        <div className="font-mono text-sm text-green-700 font-bold">NextResponse.next()</div>
                                        <p className="text-sm text-green-800">
                                            Cho phép truy cập ngay lập tức. Không cần kiểm tra Token/Cookie.
                                        </p>
                                    </div>

                                </div>
                            </div>
                        </section>

                        <hr className="border-slate-200" />

                        {/* PHẦN 2: LỢI ÍCH & ỨNG DỤNG */}
                        <section className="grid md:grid-cols-2 gap-8">
                            <div>
                                <h3 className="text-lg font-bold text-slate-800 mb-4">Tại sao cần trang Public?</h3>
                                <ul className="space-y-3">
                                    {[
                                        "Landing Page / Trang giới thiệu sản phẩm",
                                        "Điều khoản sử dụng & Chính sách bảo mật",
                                        "Trang Login / Register (Bắt buộc phải Public)",
                                        "Blog hoặc trang tin tức công cộng"
                                    ].map((item, idx) => (
                                        <li key={idx} className="flex items-start gap-3 text-slate-600 text-sm">
                                            <svg className="w-5 h-5 text-green-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                                            {item}
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div>
                                <h3 className="text-lg font-bold text-slate-800 mb-4">Đặc điểm kỹ thuật</h3>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="p-4 rounded-lg bg-slate-50 border border-slate-100">
                                        <div className="text-2xl font-bold text-blue-600 mb-1">SEO</div>
                                        <p className="text-xs text-slate-500">Google Bot có thể index</p>
                                    </div>
                                    <div className="p-4 rounded-lg bg-slate-50 border border-slate-100">
                                        <div className="text-2xl font-bold text-purple-600 mb-1">Fast</div>
                                        <p className="text-xs text-slate-500">Không tốn time check DB</p>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* Footer Navigation */}
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                            <Link
                                href="/"
                                className="px-6 py-2.5 rounded-full bg-white border border-slate-300 text-slate-700 font-medium hover:bg-slate-50 hover:border-slate-400 transition-all shadow-sm"
                            >
                                ← Quay lại Trang chủ
                            </Link>
                            <Link
                                href="/auth"
                                className="px-6 py-2.5 rounded-full bg-slate-900 text-white font-medium hover:bg-slate-800 hover:shadow-lg hover:-translate-y-0.5 transition-all shadow-md flex items-center gap-2"
                            >
                                Thử vào trang Bảo mật →
                            </Link>
                        </div>

                    </div>
                </div>
            </div>
        </main>
    );
}