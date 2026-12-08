'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const navItems = [
  { name: 'หน้าแรก', icon: '🏠', path: '/' },
  { name: 'ยืมอุปกรณ์', icon: '📦', path: '/borrow' },
  { name: 'จองห้อง', icon: '🏫', path: '/booking' },
  { name: 'แจ้งซ่อม', icon: '🛠️', path: '/maintenance' },
]

export default function Navbar() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  // ปิดเมนูอัตโนมัติเมื่อเปลี่ยนหน้า
  useEffect(() => {
    setOpen(false)
  }, [pathname])

  // ปิดเมนูด้วยปุ่ม Esc
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const isActive = (path: string) =>
    path === '/' ? pathname === '/' : pathname.startsWith(path)

  const linkClass = (active: boolean) =>
    `flex items-center gap-2 whitespace-nowrap rounded-xl px-4 min-h-11 text-sm font-medium transition ${
      active
        ? 'bg-white/15 text-white'
        : 'text-blue-100 hover:bg-white/10 hover:text-white'
    }`

  const adminActive = pathname.startsWith('/admin')

  return (
    <header className="sticky top-0 z-50 bg-[#00247D] text-white border-b-2 border-[#DE5C8E] shadow-lg">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-3 px-4 h-14 md:h-16">
        {/* โลโก้ + ชื่อระบบ (บรรทัดเดียวเสมอ) */}
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2 font-bold hover:text-pink-300 transition"
        >
          <span className="text-xl shrink-0">🏫</span>
          <span className="truncate whitespace-nowrap text-[15px] md:text-lg">
            <span className="md:hidden">ทรัพยากรโรงเรียน</span>
            <span className="hidden md:inline">ระบบบริหารจัดการทรัพยากรโรงเรียน</span>
          </span>
        </Link>

        {/* เมนูบนจอใหญ่ */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => (
            <Link key={item.path} href={item.path} className={linkClass(isActive(item.path))}>
              <span>{item.icon}</span>
              {item.name}
            </Link>
          ))}
          <Link
            href="/admin"
            className={`ml-1 flex items-center gap-2 whitespace-nowrap rounded-xl px-4 min-h-11 text-sm font-semibold shadow-md shadow-pink-900/30 transition ${
              adminActive ? 'bg-[#c44b77]' : 'bg-[#DE5C8E] hover:bg-[#c44b77]'
            }`}
          >
            ⚙️ Admin
          </Link>
        </nav>

        {/* ปุ่มแฮมเบอร์เกอร์บนมือถือ */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'ปิดเมนู' : 'เปิดเมนู'}
          aria-expanded={open}
          aria-controls="mobile-menu"
          className="md:hidden shrink-0 flex h-11 w-11 items-center justify-center rounded-xl hover:bg-white/10 active:bg-white/20 transition"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            {open ? (
              <path d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </div>

      {/* เมนูแบบเลื่อนลงบนมือถือ */}
      <nav
        id="mobile-menu"
        className={`md:hidden overflow-hidden border-t border-white/10 bg-[#001a5c] transition-[max-height] duration-300 ${
          open ? 'max-h-96' : 'max-h-0 border-t-0'
        }`}
      >
        <div className="flex flex-col gap-1 p-3">
          {navItems.map((item) => (
            <Link key={item.path} href={item.path} className={linkClass(isActive(item.path))}>
              <span className="w-6 text-center">{item.icon}</span>
              {item.name}
            </Link>
          ))}
          <Link
            href="/admin"
            className={`mt-1 flex items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 min-h-11 text-sm font-semibold transition ${
              adminActive ? 'bg-[#c44b77]' : 'bg-[#DE5C8E] active:bg-[#c44b77]'
            }`}
          >
            ⚙️ Admin
          </Link>
        </div>
      </nav>
    </header>
  )
}