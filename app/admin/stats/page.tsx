'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

export default function AdminStatsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  // ตรวจว่าเป็นจอมือถือ เพื่อปรับขนาดกราฟและป้ายข้อความ
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const pieLabel = ({ name, percent }: { name?: string; percent?: number }) =>
    isMobile
      ? `${((percent || 0) * 100).toFixed(0)}%`
      : `${name || ''} (${((percent || 0) * 100).toFixed(0)}%)`;
  const shortName = (v: any) => {
    const t = String(v ?? '');
    return isMobile && t.length > 9 ? `${t.slice(0, 9)}…` : t;
  };

  // เก็บข้อมูลดิบทั้งหมด
  const [rawBookings, setRawBookings] = useState<any[]>([]);
  const [rawBorrows, setRawBorrows] = useState<any[]>([]);

  // ข้อมูลที่ประมวลผลแล้วตามการกรอง
  const [roomStats, setRoomStats] = useState<any[]>([]);
  const [borrowStats, setBorrowStats] = useState<any[]>([]);

  // State สำหรับเลือกมุมมองกราฟ ('pie' หรือ 'bar')
  const [roomChartType, setRoomChartType] = useState<'pie' | 'bar'>('pie');
  const [borrowChartType, setBorrowChartType] = useState<'bar' | 'pie'>('bar');

  // State สำหรับกรองเดือน/ปี
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
  const [showAll, setShowAll] = useState<boolean>(true);

  const generateYearsList = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let y = currentYear - 3; y <= currentYear + 3; y++) {
      years.push(y);
    }
    return years;
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  useEffect(() => {
    processStatsData();
  }, [rawBookings, rawBorrows, selectedYear, selectedMonth, showAll]);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      // 1. ดึงข้อมูลการจองห้อง
      const { data: bookings, error: bookingError } = await supabase
        .from('booking_requests')
        .select('*, rooms(name)');

      if (bookingError) throw bookingError;
      setRawBookings(bookings || []);

      // 2. ดึงข้อมูลการยืมอุปกรณ์
      const { data: borrows, error: borrowError } = await supabase
        .from('borrow_requests')
        .select('*, resources(name)');

      if (borrowError) throw borrowError;
      setRawBorrows(borrows || []);

    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const processStatsData = () => {
    // กรองข้อมูลการจองห้องตามเดือน/ปี
    const filteredBookings = rawBookings.filter((item: any) => {
      if (showAll) return true;
      const dateStr = item.booking_date || item.created_at;
      if (!dateStr) return false;
      const [bYear, bMonth] = dateStr.split('T')[0].split('-').map(Number);
      return bYear === selectedYear && bMonth === selectedMonth;
    });

    const roomCounts: { [key: string]: number } = {};
    filteredBookings.forEach((item: any) => {
      const roomName = item.rooms?.name || item.room_name || 'ไม่ระบุห้อง';
      roomCounts[roomName] = (roomCounts[roomName] || 0) + 1;
    });

    setRoomStats(
      Object.keys(roomCounts).map((name) => ({
        name,
        value: roomCounts[name],
        count: roomCounts[name],
      }))
    );

    // กรองข้อมูลการยืมอุปกรณ์ตามเดือน/ปี
    const filteredBorrows = rawBorrows.filter((item: any) => {
      if (showAll) return true;
      const dateStr = item.borrow_date || item.created_at;
      if (!dateStr) return false;
      const [bYear, bMonth] = dateStr.split('T')[0].split('-').map(Number);
      return bYear === selectedYear && bMonth === selectedMonth;
    });

    const borrowCounts: { [key: string]: number } = {};
    filteredBorrows.forEach((item: any) => {
      const equipmentName = item.resources?.name || item.resource_name || item.equipment_name || 'ไม่ระบุอุปกรณ์';
      borrowCounts[equipmentName] = (borrowCounts[equipmentName] || 0) + (item.quantity || 1);
    });

    setBorrowStats(
      Object.keys(borrowCounts).map((name) => ({
        name,
        value: borrowCounts[name],
        count: borrowCounts[name],
      }))
    );
  };

  return (
    <div className="min-h-dvh bg-gray-100 p-3 sm:p-6 text-gray-900">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 sm:mb-6 bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-gray-200 gap-3 sm:gap-4">
          <div>
            <h1 className="whitespace-nowrap text-base sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
              📊 สถิติการใช้งานทรัพยากรโรงเรียน
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-gray-700 mt-1">
              สรุปข้อมูลภาพรวมการจองห้องและการยืมใช้งานอุปกรณ์ พร้อมตัวเลือกกรองตามช่วงเวลา
            </p>
          </div>
          <button
            onClick={() => router.push('/admin')}
            className="w-full sm:w-auto px-5 py-2.5 bg-gray-800 text-white font-bold rounded-xl hover:bg-gray-900 transition shadow-sm text-sm"
          >
            ← กลับหน้าแดชบอร์ดหลัก
          </button>
        </div>

        {/* แถบเครื่องมือกรองเดือน / ปี / ทั้งหมด */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-200 mb-4 sm:mb-8 flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center justify-between gap-3 sm:gap-4">
          <div className="text-sm font-bold text-gray-800 flex items-center gap-2">
            📅 กรองสถิติตามช่วงเวลา:
          </div>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => {
                setShowAll(true);
                setSelectedMonth(null);
                setSelectedYear(null);
              }}
              className={`col-span-2 sm:col-span-1 px-4 py-2 rounded-xl text-sm font-bold transition shadow-sm ${
                showAll
                  ? 'bg-blue-600 text-white shadow'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300'
              }`}
            >
              📋 ทั้งหมด (รวมทุกช่วงเวลา)
            </button>

            <select
              value={selectedMonth ?? ''}
              onChange={(e) => {
                setSelectedMonth(e.target.value ? Number(e.target.value) : null);
                if (selectedYear) setShowAll(false);
              }}
              className="w-full sm:w-auto border border-gray-300 rounded-xl px-3 py-2 text-sm bg-white text-gray-800 font-bold outline-none cursor-pointer focus:ring-2 focus:ring-blue-500"
            >
              <option value="" disabled>-- เลือกเดือน --</option>
              <option value={1}>มกราคม</option>
              <option value={2}>กุมภาพันธ์</option>
              <option value={3}>มีนาคม</option>
              <option value={4}>เมษายน</option>
              <option value={5}>พฤษภาคม</option>
              <option value={6}>มิถุนายน</option>
              <option value={7}>กรกฎาคม</option>
              <option value={8}>สิงหาคม</option>
              <option value={9}>กันยายน</option>
              <option value={10}>ตุลาคม</option>
              <option value={11}>พฤศจิกายน</option>
              <option value={12}>ธันวาคม</option>
            </select>

            <select
              value={selectedYear ?? ''}
              onChange={(e) => {
                setSelectedYear(e.target.value ? Number(e.target.value) : null);
                if (selectedMonth) setShowAll(false);
              }}
              className="w-full sm:w-auto border border-gray-300 rounded-xl px-3 py-2 text-sm bg-white text-gray-800 font-bold outline-none cursor-pointer focus:ring-2 focus:ring-blue-500"
            >
              <option value="" disabled>-- เลือกปี --</option>
              {generateYearsList().map((y) => (
                <option key={y} value={y}>
                  พ.ศ. {y + 543}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-20 text-lg font-bold text-gray-800 bg-white rounded-2xl shadow-sm border border-gray-200">
            ⏳ กำลังประมวลผลข้อมูลสถิติ...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-8">
            
            {/* 1. สถิติห้องประชุม */}
            <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-gray-200 flex flex-col justify-between min-w-0">
              <div>
                <div className="flex justify-between items-center gap-3 border-b border-gray-200 pb-4 mb-4">
                  <div className="min-w-0">
                    <h2 className="whitespace-nowrap text-base sm:text-lg font-bold text-gray-900 flex items-center gap-2">
                      🏫 สถิติการจองห้อง
                    </h2>
                    <p className="truncate text-xs font-semibold text-gray-600 mt-0.5">จำแนกตามห้องที่ถูกใช้งานบ่อยที่สุด</p>
                  </div>
                  {/* ปุ่มสลับกราฟ */}
                  <div className="shrink-0 flex bg-gray-100 p-1 rounded-xl border border-gray-200">
                    <button
                      onClick={() => setRoomChartType('pie')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                        roomChartType === 'pie' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      วงกลม
                    </button>
                    <button
                      onClick={() => setRoomChartType('bar')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                        roomChartType === 'bar' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      แท่ง
                    </button>
                  </div>
                </div>
              </div>

              {roomStats.length === 0 ? (
                <div className="text-center text-gray-500 font-bold py-14 sm:py-20">ยังไม่มีข้อมูลการจองห้องในช่วงเวลานี้</div>
              ) : (
                <div className="h-80 sm:h-96 flex flex-col justify-center items-center">
                  <ResponsiveContainer width="100%" height="100%">
                    {roomChartType === 'pie' ? (
                      <PieChart>
                        <Pie
                          data={roomStats}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={isMobile ? 78 : 105}
                          innerRadius={isMobile ? 28 : 40}
                          paddingAngle={3}
                          label={pieLabel}
                          labelLine={!isMobile}
                        >
                          {roomStats.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{ backgroundColor: '#111827', borderRadius: '12px', color: '#ffffff', fontWeight: 'bold', border: 'none' }}
                          formatter={(value: any) => [`${value} ครั้ง`, 'จำนวนการจอง']}
                        />
                        <Legend formatter={(value) => <span className="text-xs sm:text-sm font-bold text-gray-900">{value}</span>} />
                      </PieChart>
                    ) : (
                      <BarChart data={roomStats} margin={{ top: 20, right: isMobile ? 8 : 20, left: 0, bottom: isMobile ? 10 : 20 }}>
                        <XAxis dataKey="name" interval={0} tickFormatter={shortName} angle={isMobile ? -35 : 0} textAnchor={isMobile ? 'end' : 'middle'} height={isMobile ? 70 : 30} tick={{ fill: '#111827', fontSize: isMobile ? 10 : 12, fontWeight: 'bold' }} />
                        <YAxis allowDecimals={false} width={isMobile ? 28 : 60} tick={{ fill: '#111827', fontSize: isMobile ? 10 : 12, fontWeight: 'bold' }} />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#111827', borderRadius: '12px', color: '#ffffff', fontWeight: 'bold', border: 'none' }}
                          formatter={(value: any) => [`${value} ครั้ง`, 'จำนวนการจอง']}
                        />
                        <Bar dataKey="value" name="จำนวนการจอง" fill="#2563eb" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    )}
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* 2. สถิติอุปกรณ์ */}
            <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-gray-200 flex flex-col justify-between min-w-0">
              <div>
                <div className="flex justify-between items-center gap-3 border-b border-gray-200 pb-4 mb-4">
                  <div className="min-w-0">
                    <h2 className="whitespace-nowrap text-base sm:text-lg font-bold text-gray-900 flex items-center gap-2">
                      💻 สถิติการยืมอุปกรณ์
                    </h2>
                    <p className="truncate text-xs font-semibold text-gray-600 mt-0.5">จำแนกตามอุปกรณ์ที่ถูกใช้งานมากที่สุด</p>
                  </div>
                  {/* ปุ่มสลับกราฟ */}
                  <div className="shrink-0 flex bg-gray-100 p-1 rounded-xl border border-gray-200">
                    <button
                      onClick={() => setBorrowChartType('bar')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                        borrowChartType === 'bar' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      แท่ง
                    </button>
                    <button
                      onClick={() => setBorrowChartType('pie')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                        borrowChartType === 'pie' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      วงกลม
                    </button>
                  </div>
                </div>
              </div>

              {borrowStats.length === 0 ? (
                <div className="text-center text-gray-500 font-bold py-14 sm:py-20">ยังไม่มีข้อมูลการยืมอุปกรณ์ในช่วงเวลานี้</div>
              ) : (
                <div className="h-80 sm:h-96 flex flex-col justify-center items-center">
                  <ResponsiveContainer width="100%" height="100%">
                    {borrowChartType === 'bar' ? (
                      <BarChart data={borrowStats} margin={{ top: 20, right: isMobile ? 8 : 20, left: 0, bottom: isMobile ? 10 : 20 }}>
                        <XAxis dataKey="name" interval={0} tickFormatter={shortName} angle={isMobile ? -35 : 0} textAnchor={isMobile ? 'end' : 'middle'} height={isMobile ? 70 : 30} tick={{ fill: '#111827', fontSize: isMobile ? 10 : 12, fontWeight: 'bold' }} />
                        <YAxis allowDecimals={false} width={isMobile ? 28 : 60} tick={{ fill: '#111827', fontSize: isMobile ? 10 : 12, fontWeight: 'bold' }} />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#111827', borderRadius: '12px', color: '#ffffff', fontWeight: 'bold', border: 'none' }}
                          formatter={(value: any) => [`${value} ชิ้น/ครั้ง`, 'จำนวนการยืม']}
                        />
                        <Bar dataKey="count" name="จำนวนอุปกรณ์ที่ยืม" fill="#10b981" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    ) : (
                      <PieChart>
                        <Pie
                          data={borrowStats}
                          dataKey="count"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={isMobile ? 78 : 105}
                          innerRadius={isMobile ? 28 : 40}
                          paddingAngle={3}
                          label={pieLabel}
                          labelLine={!isMobile}
                        >
                          {borrowStats.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{ backgroundColor: '#111827', borderRadius: '12px', color: '#ffffff', fontWeight: 'bold', border: 'none' }}
                          formatter={(value: any) => [`${value} ชิ้น/ครั้ง`, 'จำนวนการยืม']}
                        />
                        <Legend formatter={(value) => <span className="text-xs sm:text-sm font-bold text-gray-900">{value}</span>} />
                      </PieChart>
                    )}
                  </ResponsiveContainer>
                </div>
              )}
            </div>

          </div>
        )}
      </div>
    </div>
  );
}