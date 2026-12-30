import './globals.css'
export const metadata = { title: 'Mèo và Cá học tiếng Trung', description: 'Học tiếng Trung HSK 3.0 cấp 1 đến 5 cho hai người', manifest: '/manifest.webmanifest', appleWebApp: { capable: true, title: 'Mèo và Cá' }, icons: { icon: '/icon-192.png', apple: '/icon-192.png' }, robots: { index: false } }
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: [{ media: '(prefers-color-scheme: light)', color: '#0d6e78' }, { media: '(prefers-color-scheme: dark)', color: '#0a4a52' }] }
export default function Layout({ children }) {
  return <html lang="vi"><head><script dangerouslySetInnerHTML={{ __html: "addEventListener('beforeinstallprompt',function(e){e.preventDefault();window._ins=e})" }} /></head><body>{children}</body></html>
}
