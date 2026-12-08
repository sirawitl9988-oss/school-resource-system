'use client'

import { useEffect, useState, useCallback, useMemo } from 'react'
import { supabase } from '@/lib/supabaseClient'

interface CalendarViewProps {
  filterType?: 'ALL' | 'BOOKING' | 'BORROW'
}

interface CalendarEvent {
  id: string
  title: string
  startDate: string
  endDate: string
  timeText: string
  type: 'BOOKING' | 'BORROW'
  details?: {
    itemName: string
    quantity?: number
    timeInfo: string
    requesterName: string     // เพิ่มฟิลด์ชื่อผู้จอง
    department?: string       // สังกัด/กลุ่มสาระ (ถ้ามี)
    purpose?: string          // วัตถุประสงค์ (ถ้ามี)
  }
}

export default function CalendarView({ filterType = 'ALL' }: CalendarViewProps) {
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDay, setSelectedDay] = useState<string | null>(null)

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true)
      let combinedEvents: CalendarEvent[] = []

      if (filterType === 'ALL' || filterType === 'BOOKING') {
        // ดึงฟิลด์ requester_name, requester_department, purpose เพิ่มเติมจากตารางจองห้อง
        const { data: bookings, error: bookingErr } = await supabase
          .from('booking_requests')
          .select('id, booking_date, start_time, end_time, status, room_id, requester_name, requester_department, purpose')
          .eq('status', 'APPROVED')

        if (!bookingErr && bookings) {
          const { data: rooms } = await supabase.from('rooms').select('id, name')
          const roomMap = new Map(rooms?.map((r) => [r.id, r.name]) || [])

          const formattedBookings: CalendarEvent[] = bookings.map((b) => {
            const roomName = roomMap.get(b.room_id) || 'ห้องประชุม'
            const startTimeStr = b.start_time?.slice(0, 5) || '00:00'
            const endTimeStr = b.end_time?.slice(0, 5) || '23:59'

            return {
              id: `booking-${b.id}`,
              title: `🏫 ${roomName}`,
              startDate: b.booking_date,
              endDate: b.booking_date,
              timeText: `${startTimeStr} - ${endTimeStr} น.`,
              type: 'BOOKING',
              details: {
                itemName: roomName,
                timeInfo: `เวลา ${startTimeStr} - ${endTimeStr} น.`,
                requesterName: b.requester_name || 'ไม่ระบุชื่อ',
                department: b.requester_department,
                purpose: b.purpose,
              },
            }
          })
          combinedEvents = [...combinedEvents, ...formattedBookings]
        }
      }

      if (filterType === 'ALL' || filterType === 'BORROW') {
        // ดึงฟิลด์ requester_name, requester_department, purpose เพิ่มเติมจากตารางยืมอุปกรณ์
        const { data: borrows, error: borrowErr } = await supabase
          .from('borrow_requests')
          .select('id, borrow_date, return_date, quantity, status, resource_id, requester_name, requester_department, purpose')
          .eq('status', 'APPROVED')

        if (!borrowErr && borrows) {
          const { data: resources } = await supabase.from('resources').select('id, name')
          const resourceMap = new Map(resources?.map((r) => [r.id, r.name]) || [])

          const formattedBorrows: CalendarEvent[] = borrows.map((b) => {
            const resourceName = resourceMap.get(b.resource_id) || 'อุปกรณ์'
            const startDate = b.borrow_date
            const endDate = b.return_date || b.borrow_date
            const isSameDay = startDate === endDate

            const timeText = isSameDay
              ? `ยืม 08:30 - คืนก่อน 16:00 น.`
              : `ยืม ${startDate} ถึง ${endDate} (คืนก่อน 16:00 น.)`

            return {
              id: `borrow-${b.id}`,
              title: `📦 ${resourceName} (${b.quantity})`,
              startDate,
              endDate,
              timeText,
              type: 'BORROW',
              details: {
                itemName: resourceName,
                quantity: b.quantity,
                timeInfo: isSameDay
                  ? `ยืมวันที่ ${startDate} (รับ 08:30 น. - คืนภายใน 16:00 น.)`
                  : `ยืมตั้งแต่วันที่ ${startDate} ถึง ${endDate} (ต้องคืนภายในเวลา 16:00 น. ของวันที่ ${endDate})`,
                requesterName: b.requester_name || 'ไม่ระบุชื่อ',
                department: b.requester_department,
                purpose: b.purpose,
              },
            }
          })
          combinedEvents = [...combinedEvents, ...formattedBorrows]
        }
      }

      setEvents(combinedEvents)
    } catch (err) {
      console.error('Error fetching calendar events:', err)
    } finally {
      setLoading(false)
    }
  }, [filterType])

  useEffect(() => {
    fetchEvents()

    const channel = supabase
      .channel(`calendar-grid-realtime-${Date.now()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'booking_requests' }, () => fetchEvents())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'borrow_requests' }, () => fetchEvents())
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [fetchEvents])

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1))
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1))

  const monthNames = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ]

  const calendarWeeks = useMemo(() => {
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)

    const startDate = new Date(firstDay)
    startDate.setDate(startDate.getDate() - firstDay.getDay())

    const weeks: { date: Date; dateStr: string; isCurrentMonth: boolean }[][] = []
    let currentWeek: { date: Date; dateStr: string; isCurrentMonth: boolean }[] = []

    let tempDate = new Date(startDate)
    while (tempDate <= lastDay || currentWeek.length > 0) {
      const y = tempDate.getFullYear()
      const m = String(tempDate.getMonth() + 1).padStart(2, '0')
      const d = String(tempDate.getDate()).padStart(2, '0')
      const dateStr = `${y}-${m}-${d}`

      currentWeek.push({
        date: new Date(tempDate),
        dateStr,
        isCurrentMonth: tempDate.getMonth() === month,
      })

      if (currentWeek.length === 7) {
        weeks.push(currentWeek)
        if (tempDate > lastDay) break
        currentWeek = []
      }

      tempDate.setDate(tempDate.getDate() + 1)
    }

    return weeks
  }, [year, month])

  // รายการของวันที่กดเลือก: จองห้องก่อน (เรียงตามเวลา) แล้วตามด้วยการยืม
  const selectedDayEvents = events
    .filter((e) => selectedDay !== null && selectedDay >= e.startDate && selectedDay <= e.endDate)
    .sort((a, b) => a.type.localeCompare(b.type) * -1 || a.timeText.localeCompare(b.timeText))

  const formatThaiDate = (dateStr: string) => {
    const [y, m, d] = dateStr.split('-').map(Number)
    return `${d} ${monthNames[m - 1]} ${y + 543}`
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-2 sm:p-6 select-none relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-4 sm:mb-6">
        <div className="flex items-center gap-3">
          <h2 className="whitespace-nowrap text-lg sm:text-xl font-bold text-gray-800">
            📅 {monthNames[month]} {year + 543}
          </h2>
          {loading && <span className="text-xs text-gray-400">กำลังอัปเดต...</span>}
        </div>
        <div className="grid grid-cols-3 sm:flex items-center gap-2 w-full sm:w-auto">
          <button onClick={prevMonth} className="px-1.5 sm:px-3 py-2 border border-gray-400 rounded-lg bg-white text-gray-900 hover:bg-gray-100 text-xs sm:text-sm font-semibold whitespace-nowrap">
            ← เดือนก่อน
          </button>
          <button
            onClick={() => setCurrentDate(new Date())}
            className="px-1.5 sm:px-3 py-2 border rounded-lg hover:bg-gray-50 text-xs sm:text-sm font-semibold text-blue-600 whitespace-nowrap"
          >
            วันนี้
          </button>
          <button onClick={nextMonth} className="px-1.5 sm:px-3 py-2 border border-gray-400 rounded-lg bg-white text-gray-900 hover:bg-gray-100 text-xs sm:text-sm font-semibold whitespace-nowrap">
            เดือนถัดไป →
          </button>
        </div>
      </div>

      {/* คำอธิบายสี */}
      <div className="flex flex-wrap justify-center sm:justify-end gap-4 mb-2 text-xs font-semibold text-gray-700">
        {filterType !== 'BORROW' && (
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-3 h-3 rounded-full bg-blue-500" /> จองห้อง
          </span>
        )}
        {filterType !== 'BOOKING' && (
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-3 h-3 rounded-full bg-emerald-500" /> ยืมอุปกรณ์
          </span>
        )}
      </div>

      {/* หัวตารางวัน */}
      <div className="grid grid-cols-7 text-center font-bold text-sm text-gray-600 mb-2">
        <div className="text-red-500 py-2">อา</div>
        <div className="py-2">จ</div>
        <div className="py-2">อ</div>
        <div className="py-2">พ</div>
        <div className="py-2">พฤ</div>
        <div className="py-2">ศ</div>
        <div className="text-blue-500 py-2">ส</div>
      </div>

      {/* ตารางแสดงผลปฏิทินแบบปลอดภัยไม่ล้นกรอบ */}
      <div className="border-t border-l border-gray-200 rounded-lg overflow-hidden">
        {calendarWeeks.map((week, weekIndex) => (
          <div key={`week-${weekIndex}`} className="grid grid-cols-7">
            {week.map((day) => {
              const dayEvents = events.filter(
                (e) => day.dateStr >= e.startDate && day.dateStr <= e.endDate
              )

              return (
                <div
                  key={day.dateStr}
                  onClick={() => setSelectedDay(day.dateStr)}
                  className={`cursor-pointer hover:!bg-blue-50 transition min-w-0 min-h-[64px] max-h-[64px] sm:min-h-[120px] sm:max-h-[120px] border-r border-b border-gray-200 p-1 sm:p-1.5 flex flex-col overflow-hidden ${
                    day.isCurrentMonth ? 'bg-white' : 'bg-gray-50/50 text-gray-300'
                  }`}
                >
                  <span
                    className={`text-xs font-semibold mb-1 shrink-0 ${
                      day.isCurrentMonth ? 'text-gray-700' : 'text-gray-300'
                    }`}
                  >
                    {day.date.getDate()}
                  </span>

                  {/* มือถือ: จุดสีแทนชื่อ กดช่องเพื่อดูรายละเอียด */}
                  <div className="flex flex-wrap gap-0.5 sm:hidden">
                    {dayEvents.slice(0, 6).map((event) => (
                      <span
                        key={event.id}
                        className={`w-2 h-2 rounded-full ${event.type === 'BOOKING' ? 'bg-blue-500' : 'bg-emerald-500'}`}
                      />
                    ))}
                    {dayEvents.length > 6 && (
                      <span className="text-[9px] leading-none text-gray-500">+{dayEvents.length - 6}</span>
                    )}
                  </div>

                  <div className="hidden sm:block flex-1 overflow-y-auto space-y-1 pr-0.5 custom-scrollbar">
                    {dayEvents.map((event) => (
                      <div
                        key={`${event.id}-${day.dateStr}`}
                        className={`px-1.5 py-0.5 text-[10px] font-medium rounded truncate cursor-pointer transition hover:opacity-80 shadow-2xs ${
                          event.type === 'BOOKING'
                            ? 'bg-blue-100 text-blue-900 border border-blue-200'
                            : 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                        }`}
                        title={`${event.title} (${event.timeText})`}
                      >
                        {event.title}
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        ))}
      </div>

      {/* Modal แสดงรายการทั้งหมดของวันที่เลือก */}
      {selectedDay && (
        <div
          className="fixed inset-0 bg-black/40 flex items-center justify-center z-[100] p-4"
          onClick={() => setSelectedDay(null)}
        >
          <div
            className="bg-white rounded-xl max-w-lg w-full max-h-[85vh] flex flex-col shadow-lg border border-gray-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center gap-3 p-4 sm:p-5 border-b border-gray-100">
              <h3 className="min-w-0 truncate text-base sm:text-lg font-bold text-gray-800">
                📅 {formatThaiDate(selectedDay)} ({selectedDayEvents.length} รายการ)
              </h3>
              <button
                onClick={() => setSelectedDay(null)}
                className="shrink-0 w-10 h-10 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-3 overflow-y-auto">
              {selectedDayEvents.length === 0 ? (
                <p className="text-center text-sm text-gray-400 py-6">ไม่มีรายการในวันนี้</p>
              ) : (
                selectedDayEvents.map((event) => (
                  <div
                    key={event.id}
                    className={`rounded-lg border p-3 text-sm text-gray-600 space-y-1 ${
                      event.type === 'BOOKING'
                        ? 'bg-blue-50 border-blue-200'
                        : 'bg-emerald-50 border-emerald-200'
                    }`}
                  >
                    <p className="font-bold text-gray-800">{event.title}</p>
                    <p>
                      <span className="font-semibold">{event.type === 'BOOKING' ? 'ผู้จอง' : 'ผู้ยืม'}:</span>{' '}
                      {event.details?.requesterName}
                      {event.details?.department && ` (${event.details.department})`}
                    </p>
                    <p>⏰ {event.details?.timeInfo}</p>
                    {event.details?.purpose && (
                      <p>
                        <span className="font-semibold">วัตถุประสงค์:</span> {event.details.purpose}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}