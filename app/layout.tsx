import './globals.css'
import type { Viewport } from 'next'
import { Noto_Sans_Thai } from 'next/font/google'
import Navbar from '@/components/Navbar'

const notoThai = Noto_Sans_Thai({
  subsets: ['thai', 'latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-thai',
})

export const metadata = {
  title: 'School Resource Management System',
  description: 'ระบบยืมอุปกรณ์ จองห้องประชุม และแจ้งซ่อม โรงเรียนอุตรดิตถ์',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#00247D',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="th" className={notoThai.variable}>
      <body className="bg-gray-50 min-h-dvh text-gray-800 antialiased">
        <Navbar />
        {/* เนื้อหาของแต่ละหน้า */}
        {children}
      </body>
    </html>
  )
}