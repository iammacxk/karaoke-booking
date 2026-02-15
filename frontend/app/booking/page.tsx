/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { 
  Users, Clock, User, 
  LogOut, X, Bell, Sun, Moon 
} from 'lucide-react';
import BookingModal, { Room, BookingData } from '@/components/BookingModal';
import { useTheme } from '@/components/ThemeProvider';
import {
  fetchRooms,
  fetchBookings,
  createBooking,
  checkInBooking,
  cancelBooking,
  checkoutBooking,
  fetchCurrentUser,
  BackendRoom,
  BackendBooking,
} from '@/src/services/api';

// --- Helper: แปลงข้อมูล Backend → Frontend Room ---
function mapBackendToRoom(
  backendRoom: BackendRoom,
  activeBooking?: BackendBooking
): Room {
  const room: Room = {
    id: `f${backendRoom.floor}-${backendRoom.roomNumber.toLowerCase()}`,
    backendId: backendRoom.id,
    number: backendRoom.roomNumber,
    floor: backendRoom.floor,
    type: backendRoom.roomType as 'SMALL' | 'LARGE',
    capacity: backendRoom.capacity,
    status: backendRoom.status as 'AVAILABLE' | 'BOOKED' | 'OCCUPIED',
  };

  if (activeBooking) {
    const startDate = new Date(activeBooking.startTime);
    const startHHMM = startDate.toTimeString().slice(0, 5);
    const endDate = new Date(startDate);
    endDate.setHours(endDate.getHours() + activeBooking.durationHours);
    const endHHMM = endDate.toTimeString().slice(0, 5);

    room.booking = {
      bookingId: activeBooking.id,
      customerName: activeBooking.customerName,
      customerPhone: activeBooking.customerPhone || '-',
      numPeople: activeBooking.numPeople,
      durationHours: activeBooking.durationHours,
      startTime: startHHMM,
      endTime: endHHMM,
      bookedAtTimestamp: startDate.getTime(),
    };
  }

  return room;
}

export default function BookingPage() {
  const { isDark, toggleTheme } = useTheme();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [currentUser, setCurrentUser] = useState("Loading...");
  const [isLoading, setIsLoading] = useState(true);
  
  // State for Navigation & UI
  const [currentFloor, setCurrentFloor] = useState(1);
  const [displayFloor, setDisplayFloor] = useState(1);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [notifications, setNotifications] = useState<{msg: string, type: 'warn'|'info'}[]>([]);

  // Modal State
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Form State
  const [formData, setFormData] = useState<Partial<BookingData>>({
    customerName: '',
    customerPhone: '',
    numPeople: 1,
    durationHours: 2,
    startTime: '',
  });

  // --- Helpers ---
  const getCurrentTime = () => new Date().toTimeString().slice(0, 5);

  // --- โหลดข้อมูลจาก Backend ---
  const loadRoomsFromBackend = useCallback(async () => {
    try {
      const [backendRooms, backendBookings] = await Promise.all([
        fetchRooms(),
        fetchBookings(),
      ]);

      // สร้าง map ของ active bookings (BOOKED / ยังไม่ CANCELLED) แยกตาม room id
      const activeBookingsByRoom = new Map<number, BackendBooking>();
      for (const b of backendBookings) {
        if (b.status !== 'CANCELLED' && b.room) {
          // เอาอันล่าสุดของแต่ละห้อง
          const existing = activeBookingsByRoom.get(b.room.id);
          if (!existing || new Date(b.createdAt) > new Date(existing.createdAt)) {
            activeBookingsByRoom.set(b.room.id, b);
          }
        }
      }

      const mappedRooms = backendRooms.map(r =>
        mapBackendToRoom(r, activeBookingsByRoom.get(r.id))
      );

      setRooms(mappedRooms);
    } catch {
      // ถ้า 401 จะ redirect ไปหน้า login จาก api.ts แล้ว
    } finally {
      setIsLoading(false);
    }
  }, []);

  // --- Effects ---
  useEffect(() => {
    // ดึงชื่อ user จาก backend
    fetchCurrentUser()
      .then((user) => setCurrentUser(user.name))
      .catch(() => {
        // fallback ถ้าดึงไม่ได้
        setCurrentUser(localStorage.getItem('username') || 'Admin');
      });
    loadRoomsFromBackend();
  }, [loadRoomsFromBackend]);

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const currentTimestamp = now.getTime();

      rooms.forEach(room => {
        if (room.status === 'BOOKED' && room.booking) {
          const [h, m] = room.booking.startTime.split(':').map(Number);
          const bookTime = new Date();
          bookTime.setHours(h, m, 0, 0);
          
          const diffMinutes = Math.floor((bookTime.getTime() - currentTimestamp) / 60000);

          if (diffMinutes === 10 || diffMinutes === 5) {
            const msg = `ห้อง ${room.number} ใกล้ถึงเวลาจองในอีก ${diffMinutes} นาที (${room.booking.customerPhone})`;
            setNotifications(prev => {
              if (!prev.some(n => n.msg === msg)) return [...prev, { msg, type: 'warn' }];
              return prev;
            });
          }
        }
      });
    }, 30000);
    return () => clearInterval(interval);
  }, [rooms]);

  // --- Actions ---
  const handleRoomClick = (room: Room) => {
    setSelectedRoom(room);
    if (room.status === 'AVAILABLE') {
      setFormData({
        customerName: '',
        customerPhone: '',
        numPeople: room.capacity,
        durationHours: 2,
        startTime: getCurrentTime(),
      });
    } else if (room.booking) {
      setFormData(room.booking);
    }
    setIsModalOpen(true);
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoom || !formData.durationHours) return;

    try {
      await createBooking({
        roomId: selectedRoom.backendId,
        customerName: formData.customerName || 'Unknown',
        customerPhone: formData.customerPhone || '-',
        numPeople: Number(formData.numPeople),
        durationHours: Number(formData.durationHours),
      });

      setIsModalOpen(false);
      await loadRoomsFromBackend(); // รีโหลดข้อมูลจาก DB
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'เกิดข้อผิดพลาด';
      alert(message);
    }
  };

  const handleWalkIn = async () => {
    if (!selectedRoom || !formData.customerName || !formData.durationHours) {
      alert("กรุณากรอกชื่อลูกค้าและระยะเวลา");
      return;
    }

    try {
      // สร้างการจองก่อน แล้วเช็คอินทันที
      const booking = await createBooking({
        roomId: selectedRoom.backendId,
        customerName: formData.customerName,
        customerPhone: formData.customerPhone || '-',
        numPeople: Number(formData.numPeople),
        durationHours: Number(formData.durationHours),
      });

      // เช็คอินเลย (เปลี่ยนสถานะเป็น OCCUPIED)
      await checkInBooking(booking.id);

      setIsModalOpen(false);
      await loadRoomsFromBackend();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'เกิดข้อผิดพลาด';
      alert(message);
    }
  };

  const handleCheckIn = async () => {
    if (!selectedRoom?.booking?.bookingId) return;

    try {
      await checkInBooking(selectedRoom.booking.bookingId);
      setIsModalOpen(false);
      await loadRoomsFromBackend();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'เกิดข้อผิดพลาด';
      alert(message);
    }
  };

  const handleCancelOrCheckout = async () => {
    if (!selectedRoom?.booking?.bookingId) return;

    try {
      if (selectedRoom.status === 'OCCUPIED') {
        // ลูกค้าใช้เสร็จ → COMPLETED
        await checkoutBooking(selectedRoom.booking.bookingId);
      } else {
        // ยกเลิกการจอง → CANCELLED
        await cancelBooking(selectedRoom.booking.bookingId);
      }
      setIsModalOpen(false);
      await loadRoomsFromBackend();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'เกิดข้อผิดพลาด';
      alert(message);
    }
  };

  const handleFloorChange = (floor: number) => {
    if (floor === currentFloor) return;
    setCurrentFloor(floor);
    setIsTransitioning(true);
    setTimeout(() => {
        setDisplayFloor(floor);
        setIsTransitioning(false);
    }, 300);
  };

  const removeNotification = (index: number) => {
    setNotifications(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#18181b] font-sans text-slate-900 dark:text-slate-100 overflow-x-hidden flex flex-col transition-colors duration-300">
      
      {/* Notifications */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none">
        {notifications.map((notif, idx) => (
          <div key={idx} className="bg-white dark:bg-slate-800 border-l-4 border-amber-500 shadow-xl p-3 rounded-r-lg pointer-events-auto flex items-start gap-3 animate-in slide-in-from-right duration-500 fade-in max-w-sm">
            <Bell className="text-amber-500 shrink-0 mt-0.5 animate-bounce" size={16} />
            <div>
              <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">แจ้งเตือน</p>
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200">{notif.msg}</p>
            </div>
            <button onClick={() => removeNotification(idx)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 ml-2 hover:scale-110 transition-transform">
              <X size={14} />
            </button>
          </div>
        ))}
      </div>

      {/* Header */}
      <header className="border-b border-slate-200 dark:border-slate-700 px-6 py-3 sticky top-0 z-10 flex justify-between items-center shadow-sm backdrop-blur-md bg-white/90 dark:bg-slate-900/90 transition-colors duration-300">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 flex items-center justify-center">
             <img src="/preview.png" alt="Logo" className="w-full h-full object-contain" 
                onError={(e) => { e.currentTarget.style.display='none'; }}
             />
          </div>
          <h1 className="text-lg font-bold tracking-tight text-slate-800 dark:text-slate-100">Karaoke Room Booking</h1>
        </div>
        
        <div className="flex items-center gap-5">
            <div className="text-right hidden sm:block">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Logged in as</p>
                <div className="flex items-center gap-2 justify-end">
                    <User size={16} className="text-emerald-500" />
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{currentUser}</p>
                </div>
            </div>
            <div className="h-8 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block"></div>
            <button
              onClick={toggleTheme}
              className="w-9 h-9 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-amber-500 dark:hover:text-amber-400 transition-all active:scale-95"
              title={isDark ? 'สลับเป็น Light Mode' : 'สลับเป็น Dark Mode'}
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button onClick={() => window.location.href='/'} className="flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-rose-600 transition-all px-4 py-2 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950 active:scale-95 border border-slate-100 dark:border-slate-700">
                <LogOut size={16} /> <span>ออกจากระบบ</span>
            </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 max-w-7xl mx-auto w-full">
        
        {isLoading ? (
          <div className="flex flex-col items-center gap-3 text-slate-400">
            <div className="w-8 h-8 border-2 border-slate-300 dark:border-slate-600 border-t-black dark:border-t-white rounded-full animate-spin"></div>
            <p className="text-sm font-medium">กำลังโหลดข้อมูลห้อง...</p>
          </div>
        ) : (
        <>
        {/* Floor Tabs */}
        <div className="flex justify-center mb-8 animate-in fade-in slide-in-from-top-4 duration-700">
           <div className="relative bg-white dark:bg-slate-800 p-1 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 inline-flex">
              <div 
                className={`absolute top-1 bottom-1 left-1 w-28 bg-black dark:bg-white rounded-lg shadow-md transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                  currentFloor === 2 ? 'translate-x-full' : 'translate-x-0'
                }`}
              />
              {[1, 2].map(floor => (
                <button 
                  key={floor}
                  onClick={() => handleFloorChange(floor)}
                  className={`relative z-10 w-28 py-2.5 rounded-lg text-sm font-bold transition-colors duration-300 ${
                    currentFloor === floor ? 'text-white dark:text-black' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                  }`}
                >
                  ชั้น {floor}
                </button>
              ))}
           </div>
        </div>

        {/* Room Grid */}
        <div 
          className={`flex justify-center gap-10 md:gap-20 lg:gap-28 transition-all duration-300 ease-in-out transform ${
             isTransitioning ? 'opacity-0 translate-y-4 blur-sm' : 'opacity-100 translate-y-0 blur-0'
          }`}
        >
          {/* Left Column */}
          <div className="flex flex-col gap-5">
            {rooms.filter(r => r.floor === displayFloor && ['S1','S2','S3','S4'].includes(r.number)).map((room) => (
              <RoomCard key={room.id} room={room} onClick={() => handleRoomClick(room)} />
            ))}
          </div>

          {/* Center Corridor */}
          <div className="flex flex-col justify-center items-center opacity-80">
             <div className="h-full w-px bg-linear-to-b from-transparent via-slate-200 dark:via-slate-700 to-transparent relative">
                <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#FAFAFA] dark:bg-[#18181b] py-6 text-slate-300 dark:text-slate-600 font-bold uppercase tracking-[0.4em] text-[10px] [writing-mode:vertical-rl] select-none whitespace-nowrap">
                  CORRIDOR
                </span>
             </div>
          </div>

          {/* Right Column */}
          <div className="flex flex-col gap-5">
             {displayFloor === 1 && rooms.filter(r => r.floor === 1 && ['S5','S6','S7','S8'].includes(r.number)).map((room) => (
                <RoomCard key={room.id} room={room} onClick={() => handleRoomClick(room)} />
             ))}

             {displayFloor === 2 && rooms.filter(r => r.floor === 2 && ['L1','L2'].includes(r.number)).map((room) => (
                <RoomCard key={room.id} room={room} onClick={() => handleRoomClick(room)} />
             ))}
          </div>
        </div>

        {/* Legend */}
        <div className="mt-10 flex justify-center gap-8 border-t border-slate-100 dark:border-slate-800 pt-6 animate-in fade-in duration-1000 delay-300">
           <StatusIndicator color="bg-emerald-500" label="ว่าง" />
           <StatusIndicator color="bg-amber-400" label="จองแล้ว" />
           <StatusIndicator color="bg-rose-500" label="ใช้งานอยู่" />
        </div>
        </>
        )}

      </main>

      {/* Booking Modal Component */}
      <BookingModal 
        isOpen={isModalOpen}
        selectedRoom={selectedRoom}
        formData={formData}
        setFormData={setFormData}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleBookingSubmit}
        onCheckIn={handleCheckIn}
        onCancel={handleCancelOrCheckout}
        onWalkIn={handleWalkIn}
      />
    </div>
  );
}

// --- Local Components (RoomCard, StatusIndicator) ---
function RoomCard({ room, onClick }: { room: Room, onClick: () => void }) {
  const isLarge = room.type === 'LARGE';
  
  const statusStyles = {
    AVAILABLE: 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-emerald-400 dark:hover:border-emerald-500 hover:shadow-lg hover:-translate-y-1',
    BOOKED: 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 hover:border-amber-400 hover:shadow-lg hover:-translate-y-1',
    OCCUPIED: 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 hover:border-rose-400 hover:shadow-lg hover:-translate-y-1'
  };

  const indicatorColors = {
    AVAILABLE: 'bg-emerald-500',
    BOOKED: 'bg-amber-400',
    OCCUPIED: 'bg-rose-500'
  };

  const statusText = {
    AVAILABLE: 'ว่าง',
    BOOKED: 'จอง',
    OCCUPIED: 'ใช้งาน'
  };

  const displayCount = (room.booking && room.status !== 'AVAILABLE') 
    ? room.booking.numPeople 
    : room.capacity;

  return (
    <button 
      onClick={onClick}
      className={`relative w-36 ${isLarge ? 'h-61' : 'h-28'} border rounded-xl p-3 flex flex-col items-center justify-center gap-2 transition-all duration-300 ease-out active:scale-[0.95] shadow-sm ${statusStyles[room.status]}`}
    >
      <span className="text-2xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">{room.number}</span>
      
      <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded transition-colors group-hover:bg-slate-100 ${
        room.status !== 'AVAILABLE' ? 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 font-bold' : 'text-slate-400 bg-slate-50/50 dark:bg-slate-700/50'
      }`}>
        <Users size={12} />
        <span className="text-xs font-bold">{displayCount} {room.status !== 'AVAILABLE' ? 'คน' : ''}</span>
      </div>

      <div className="flex items-center gap-1.5">
        <div className={`w-2 h-2 rounded-full transition-all duration-500 ${indicatorColors[room.status]} ${room.status === 'BOOKED' ? 'animate-pulse scale-125' : ''}`}></div>
        <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
            {statusText[room.status]}
        </span>
      </div>

      {room.booking && room.status !== 'AVAILABLE' && (
         <div className="absolute top-2 right-2 opacity-50 animate-in fade-in duration-500">
            {room.status === 'BOOKED' && <Clock size={14} className="text-amber-600" />}
            {room.status === 'OCCUPIED' && <Users size={14} className="text-rose-600" />}
         </div>
      )}
    </button>
  );
}

const StatusIndicator = ({ color, label }: { color: string, label: string }) => (
    <div className="flex items-center gap-2.5 hover:scale-105 transition-transform cursor-default">
        <div className={`w-3 h-3 rounded-full shadow-sm ${color}`}></div>
        <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{label}</span>
    </div>
);