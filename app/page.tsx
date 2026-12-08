'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseClient'
import CalendarView from '@/components/CalendarView'

export default function Home() {
  const [borrowEvents, setBorrowEvents] = useState<any[]>([])
  const [bookingEvents, setBookingEvents] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filterType, setFilterType] = useState<'all' | 'borrow' | 'booking'>('all')
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [showList, setShowList] = useState(false)

  const fetchCalendarData = async () => {
    setLoading(true)
    try {
      const { data: borrowData } = await supabase
        .from('borrow_requests')
        .select('*')
        .eq('status', 'APPROVED')

      const { data: resourceData } = await supabase.from('resources').select('*')

      const formattedBorrows = (borrowData || []).map((item) => {
        const res = (resourceData || []).find((r) => r.id === Number(item.resource_id))
        return {
          id: `borrow-${item.id}`,
          title: `📦 ยืม: ${res?.name || 'อุปกรณ์'} (${item.quantity} ชิ้น)`,
          person: item.requester_name,
          department: item.requester_department,
          date: item.borrow_date,
          returnDate: item.return_date,
          type: 'borrow',
        }
      })

      const { data: bookingData } = await supabase
        .from('booking_requests')
        .select('*')
        .eq('status', 'APPROVED')

      const { data: roomData } = await supabase.from('rooms').select('*')

      const formattedBookings = (bookingData || []).map((item) => {
        const room = (roomData || []).find((r) => r.id === Number(item.room_id))
        return {
          id: `booking-${item.id}`,
          title: `🏫 จอง: ${room?.name || 'ห้องประชุม'}`,
          person: item.requester_name,
          department: item.requester_department,
          date: item.booking_date,
          time: `${item.start_time.slice(0, 5)} - ${item.end_time.slice(0, 5)} น.`,
          type: 'booking',
        }
      })

      setBorrowEvents(formattedBorrows)
      setBookingEvents(formattedBookings)
    } catch (err) {
      console.error('Error loading calendar data:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCalendarData()
  }, [])

  const allEvents = [...borrowEvents, ...bookingEvents]
  const filteredEvents = allEvents.filter((item) => {
    const matchType = filterType === 'all' || item.type === filterType
    const matchDate = selectedDate ? item.date === selectedDate : true
    return matchType && matchDate
  })

  return (
    <main className="min-h-dvh bg-gray-50 pb-12">
      {/* Banner ส่วนบน พร้อมรูปพื้นหลังโรงเรียนจากโฟลเดอร์ public */}
      <div 
        className="relative w-full h-[260px] sm:h-[350px] bg-cover bg-center text-white flex flex-col items-center justify-center overflow-hidden shadow-lg"
        style={{ backgroundImage: `url('/school-bg.jpg')` }}
      >
        {/* เลเยอร์สีดำโปร่งแสงทับภาพ เพื่อให้ตัวหนังสือโดดเด่นและอ่านง่าย */}
        <div className="absolute inset-0 bg-black/60"></div>

        <div className="relative z-10 text-center px-4">
          <span className="inline-block whitespace-nowrap bg-pink-600 text-white text-[11px] sm:text-xs md:text-sm font-semibold tracking-wider px-3 sm:px-4 py-1.5 rounded-full uppercase shadow-md">
            RESOURCE MANAGEMENT SYSTEM
          </span>
          <h1 className="whitespace-nowrap text-3xl md:text-5xl font-extrabold mt-3 drop-shadow-md tracking-tight text-white">
            โรงเรียนอุตรดิตถ์
          </h1>
          <p className="text-gray-200 text-xs sm:text-sm md:text-base mt-2 max-w-xl mx-auto font-light">
            ระบบบริการยืม-คืนอุปกรณ์ จองห้องประชุม และแจ้งซ่อมแซมสิ่งของอาคารสถานที่
          </p>
        </div>
      </div>

      {/* เมนูปุ่มกด 3 ปุ่มหลัก */}
      <div className="max-w-6xl mx-auto px-4 -mt-8 relative z-20 space-y-8">
        <div className="grid grid-cols-3 gap-2 sm:gap-3 md:gap-6 max-w-3xl mx-auto">
          <Link
            href="/borrow"
            className="flex flex-col items-center justify-center text-center gap-3 sm:gap-4 min-h-[130px] sm:min-h-[180px] md:min-h-[210px] bg-gradient-to-b from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white text-sm sm:text-base md:text-lg font-bold py-4 sm:py-5 px-2 sm:px-3 rounded-2xl shadow-lg transition duration-200 transform hover:-translate-y-1 shadow-blue-500/20"
          >
            <svg className="w-9 h-9 sm:w-12 sm:h-12 md:w-14 md:h-14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 8 12 3 3 8v8l9 5 9-5V8Z" />
              <path d="M3 8l9 5 9-5" />
              <path d="M12 13v8" />
            </svg>
            <span>ยืมอุปกรณ์</span>
          </Link>

          <Link
            href="/booking"
            className="flex flex-col items-center justify-center text-center gap-3 sm:gap-4 min-h-[130px] sm:min-h-[180px] md:min-h-[210px] bg-gradient-to-b from-blue-600 to-pink-500 hover:from-blue-700 hover:to-pink-600 text-white text-sm sm:text-base md:text-lg font-bold py-4 sm:py-5 px-2 sm:px-3 rounded-2xl shadow-lg transition duration-200 transform hover:-translate-y-1 shadow-pink-500/20"
          >
            <svg className="w-9 h-9 sm:w-12 sm:h-12 md:w-14 md:h-14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 21h18" />
              <path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16" />
              <path d="M9 7h1M14 7h1M9 11h1M14 11h1" />
              <path d="M10 21v-5h4v5" />
            </svg>
            <span>จองห้อง</span>
          </Link>

          <Link
            href="/maintenance"
            className="flex flex-col items-center justify-center text-center gap-3 sm:gap-4 min-h-[130px] sm:min-h-[180px] md:min-h-[210px] bg-gradient-to-b from-pink-500 to-pink-600 hover:from-pink-600 hover:to-pink-700 text-white text-sm sm:text-base md:text-lg font-bold py-4 sm:py-5 px-2 sm:px-3 rounded-2xl shadow-lg transition duration-200 transform hover:-translate-y-1 shadow-pink-500/20"
          >
            <svg className="w-9 h-9 sm:w-12 sm:h-12 md:w-14 md:h-14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M14.7 6.3a4 4 0 0 0-5.2 5.2L3 18l3 3 6.5-6.5a4 4 0 0 0 5.2-5.2l-2.6 2.6-3-3 2.6-2.6Z" />
            </svg>
            <span>แจ้งซ่อม</span>
          </Link>
        </div>

        {/* ส่วนปฏิทิน FullCalendar */}
        <CalendarView filterType={filterType === 'borrow' ? 'BORROW' : filterType === 'booking' ? 'BOOKING' : 'ALL'} />

        {/* ตารางการใช้งานแบบรายการการ์ด */}
        <div
          onClick={() => !showList && setShowList(true)}
          className={`bg-white rounded-2xl shadow-sm border border-pink-100 p-4 sm:p-6 ${showList ? '' : 'cursor-pointer hover:bg-pink-50 transition'}`}
        >
          <div className={`flex flex-col md:flex-row md:items-center justify-between gap-4 ${showList ? 'mb-6 pb-4 border-b border-gray-100' : ''}`}>
            <button
              type="button"
              onClick={() => setShowList(!showList)}
              aria-expanded={showList}
              className="flex-1 text-left cursor-pointer"
            >
              <h2 className="text-lg sm:text-xl font-bold text-gray-800 flex items-center gap-2 whitespace-nowrap">
                <span className="text-pink-500">📋</span> รายการอนุมัติล่าสุด
                <span className="text-sm text-pink-600 whitespace-nowrap">
                  {showList ? '▲ พับเก็บ' : '▼ กดเพื่อดู'}
                </span>
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">ค้นหาและกรองรายการตามวันที่หรือประเภท</p>
            </button>

            <div className={`flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 ${showList ? 'flex' : 'hidden'}`}>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full sm:w-auto text-sm font-semibold text-gray-900 [color-scheme:light] border border-gray-400 rounded-lg p-2 bg-white focus:ring-2 focus:ring-pink-500 outline-none"
              />
              {selectedDate && (
                <button
                  onClick={() => setSelectedDate('')}
                  className="self-start text-xs text-pink-600 hover:underline whitespace-nowrap"
                >
                  ล้างวันที่
                </button>
              )}

              <div className="flex w-full sm:w-auto bg-gray-100 p-1 rounded-lg text-xs font-medium">
                <button
                  onClick={() => setFilterType('all')}
                  className={`flex-1 sm:flex-none whitespace-nowrap px-3 py-2 sm:py-1.5 rounded-md transition ${
                    filterType === 'all' ? 'bg-white shadow text-gray-800 font-bold' : 'text-gray-500'
                  }`}
                >
                  ทั้งหมด
                </button>
                <button
                  onClick={() => setFilterType('borrow')}
                  className={`flex-1 sm:flex-none whitespace-nowrap px-3 py-2 sm:py-1.5 rounded-md transition ${
                    filterType === 'borrow' ? 'bg-white shadow text-blue-600 font-bold' : 'text-gray-500'
                  }`}
                >
                  📦 ยืมอุปกรณ์
                </button>
                <button
                  onClick={() => setFilterType('booking')}
                  className={`flex-1 sm:flex-none whitespace-nowrap px-3 py-2 sm:py-1.5 rounded-md transition ${
                    filterType === 'booking' ? 'bg-white shadow text-pink-600 font-bold' : 'text-gray-500'
                  }`}
                >
                  🏫 จองห้อง
                </button>
              </div>
            </div>
          </div>

          {showList && (loading ? (
            <div className="text-center py-12 text-gray-400">กำลังโหลดตารางการใช้งาน...</div>
          ) : filteredEvents.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              ไม่พบรายการจองหรือการใช้งานตามเงื่อนไขที่เลือก
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredEvents.map((item) => (
                <div
                  key={item.id}
                  className={`p-4 rounded-xl border transition hover:shadow-md ${
                    item.type === 'borrow'
                      ? 'bg-blue-50/40 border-blue-100'
                      : 'bg-pink-50/40 border-pink-100'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <span className="min-w-0 truncate font-bold text-gray-800">{item.title}</span>
                    <span
                      className={`shrink-0 whitespace-nowrap text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        item.type === 'borrow'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-pink-100 text-pink-700'
                      }`}
                    >
                      {item.type === 'borrow' ? 'การยืม' : 'การจองห้อง'}
                    </span>
                  </div>

                  <div className="text-xs text-gray-600 space-y-1 [&>div]:truncate">
                    <div>
                      👤 <b>ผู้จอง/ยืม:</b> คุณ{item.person} ({item.department || '-'})
                    </div>
                    <div>
                      📅 <b>วันที่ใช้งาน:</b> {item.date}
                      {item.returnDate && ` ถึง ${item.returnDate}`}
                    </div>
                    {item.time && (
                      <div>
                        ⏰ <b>เวลา:</b> {item.time}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}