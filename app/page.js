import Link from 'next/link';
import AnimatedBackground from '@/components/background/animatedBg.ui/index'; // Đảm bảo đường dẫn import đúng với nơi bạn lưu file

export default function Home() {
  return (
    <main className="relative min-h-screen flex flex-col items-center justify-center p-6 font-sans text-slate-800">

      {/* 1. Lớp nền động */}
      <div className="absolute inset-0 z-0 bg-slate-50">
        <AnimatedBackground />
      </div>

      {/* 2. Container chính - Hiệu ứng kính mờ */}
      <div className="z-10 w-full max-w-6xl">

        {/* Header giới thiệu */}
        <div className="text-center mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100/80 border border-blue-200 backdrop-blur-sm text-blue-700 text-xs font-bold uppercase tracking-wider shadow-sm">
            <span>Next.js Authentication Pattern</span>
          </div>

          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-slate-900 drop-shadow-sm">
            Luồng Xác Thực & Phân Quyền
          </h1>

          <p className="text-lg md:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Dự án mẫu minh họa tiêu chuẩn xử lý bảo mật Route sử dụng <span className="font-semibold text-slate-800">NextAuth v5</span> và <span className="font-semibold text-slate-800">Middleware</span>.
            Chọn một luồng bên dưới để hiểu cách hệ thống phản ứng.
          </p>
        </div>

        {/* Grid chứa 2 Card điều hướng */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 px-4 md:px-0">

          {/* --- CARD 1: PUBLIC ROUTE --- */}
          <Link
            href="/pub"
            className="group relative overflow-hidden rounded-3xl border border-white/60 bg-white/40 p-8 shadow-2xl backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:bg-white/60 hover:shadow-blue-200/50"
          >
            <div className="absolute top-0 right-0 -mr-4 -mt-4 h-24 w-24 rounded-full bg-blue-400/20 blur-2xl transition-all group-hover:bg-blue-400/40"></div>

            <div className="relative z-10">
              <div className="mb-6 flex items-center justify-between">
                <div className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-900/5">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-blue-600">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12.75 3.03v.568c0 .334.148.65.405.864l1.068.89c.442.369.535 1.01.216 1.49l-.51.766a2.25 2.25 0 01-1.161.886l-.143.048a1.107 1.107 0 00-.57 1.664c.369.555.169 1.307-.413 1.68l-1.225.956a1.5 1.5 0 00-.499 1.177l-.143.685a.75.75 0 01-.61.586l-.319.066a1.5 1.5 0 00-1.105 1.79l.05.244c.28 1.356-.169 2.768-1.226 3.86a.75.75 0 01-1.07-1.05 3.036 3.036 0 00.996-2.138c.033-.34.117-.677.25-1 .134-.323.326-.62.568-.878.675-.713 1.553-1.085 2.454-1.116l1.22-.04a2.25 2.25 0 012.028 1.29l.347.78a2.25 2.25 0 001.385 1.258l1.373.345a.75.75 0 01.558.724v.436c0 .414.336.75.75.75h2.25a.75.75 0 00.75-.75v-.363a1.5 1.5 0 00-.486-1.12l-2.074-1.892a.75.75 0 01-.225-.53v-.677a2.25 2.25 0 01.996-1.89l1.455-1.042a.75.75 0 01.433-.14h1.163a.75.75 0 00.75-.75V3.75a.75.75 0 00-.75-.75h-3.375a.75.75 0 00-.75.75zM8.25 6a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
                  </svg>
                </div>
                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-700 ring-1 ring-green-600/20">
                  HTTP 200 OK
                </span>
              </div>

              <h3 className="text-2xl font-bold text-slate-800">Public Zone</h3>
              <p className="mt-2 text-sm font-medium text-slate-500 uppercase tracking-wide">Dành cho Khách (Guest)</p>

              <div className="mt-4 space-y-3 text-slate-600">
                <p>Mô phỏng các trang như: <em>Trang chủ, Tin tức, Giới thiệu</em>.</p>
                <ul className="text-sm space-y-1 list-disc list-inside text-slate-500 bg-white/50 p-3 rounded-lg border border-white/50">
                  <li><strong>Middleware:</strong> Bỏ qua (Skip)</li>
                  <li><strong>Cookie:</strong> Không yêu cầu</li>
                  <li><strong>Truy cập:</strong> Tự do</li>
                </ul>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-2 text-blue-600 font-semibold group-hover:gap-4 transition-all">
              Truy cập thử
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </div>
          </Link>

          {/* --- CARD 2: PROTECTED ROUTE --- */}
          <Link
            href="/auth" // Hoặc link tới /dev
            className="group relative overflow-hidden rounded-3xl border border-white/60 bg-white/40 p-8 shadow-2xl backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:bg-white/60 hover:shadow-indigo-200/50"
          >
            <div className="absolute top-0 right-0 -mr-4 -mt-4 h-24 w-24 rounded-full bg-indigo-500/20 blur-2xl transition-all group-hover:bg-indigo-500/40"></div>

            <div className="relative z-10">
              <div className="mb-6 flex items-center justify-between">
                <div className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-900/5">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-indigo-600">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 0A2.25 2.25 0 014.5 10.5v6.75a2.25 2.25 0 012.25 2.25h10.5a2.25 2.25 0 012.25-2.25v-6.75a2.25 2.25 0 01-2.25-2.25H6.75z" />
                  </svg>
                </div>
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-700 ring-1 ring-amber-600/20">
                  Authentication Required
                </span>
              </div>

              <h3 className="text-2xl font-bold text-slate-800">Secure Zone</h3>
              <p className="mt-2 text-sm font-medium text-slate-500 uppercase tracking-wide">Dành cho Thành viên (User)</p>

              <div className="mt-4 space-y-3 text-slate-600">
                <p>Mô phỏng các trang nội bộ: <em>Dashboard, Profile, Settings</em>.</p>
                <ul className="text-sm space-y-1 list-disc list-inside text-slate-500 bg-white/50 p-3 rounded-lg border border-white/50">
                  <li><strong>Middleware:</strong> Chặn & Kiểm tra</li>
                  <li><strong>Hành động:</strong> Auto Redirect nếu thiếu Token</li>
                  <li><strong>Cơ chế:</strong> OAuth 2.0 PKCE</li>
                </ul>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-2 text-indigo-600 font-semibold group-hover:gap-4 transition-all">
              Thử truy cập (Chặn)
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </div>
          </Link>

        </div>

        {/* Footer ghi chú */}
        <div className="mt-12 text-center">
          <p className="text-sm text-slate-500">
            Lưu ý: Nếu bạn chưa đăng nhập, việc truy cập vào <span className="font-mono text-indigo-600">Secure Zone</span> sẽ kích hoạt cơ chế
            <span className="mx-1 px-1.5 py-0.5 bg-slate-200 rounded text-slate-700 font-mono text-xs">redirect</span>
            tự động sang trang SSO của trường.
          </p>
        </div>

      </div>
    </main>
  );
}