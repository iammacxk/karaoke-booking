import React, { useState, useEffect, useCallback } from 'react';
import { 
  Users, Clock, Phone, User, 
  X, XCircle, PlayCircle, CheckCircle 
} from 'lucide-react';

// --- Types (Export เพื่อให้ไฟล์อื่นเรียกใช้ได้) ---
export type RoomStatus = 'AVAILABLE' | 'BOOKED' | 'OCCUPIED';

export interface BookingData {
  bookingId?: number;  // ID จาก Backend สำหรับ check-in / cancel
  customerName: string;
  customerPhone: string;
  numPeople: number;
  durationHours: number;
  startTime: string; 
  endTime: string;   
  bookedAtTimestamp: number;
}

export interface Room {
  id: string;
  backendId: number;  // ID จริงจาก Backend (rooms table)
  number: string;
  floor: number;
  type: 'SMALL' | 'LARGE';
  capacity: number;
  status: RoomStatus;
  booking?: BookingData;
}

interface BookingModalProps {
  isOpen: boolean;
  selectedRoom: Room | null;
  formData: Partial<BookingData>;
  setFormData: (data: Partial<BookingData>) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onCheckIn: () => void;
  onCancel: () => void;
  onWalkIn: () => void;
}

// --- Helper Function ---
const calculateEndTime = (startTime: string, duration: number) => {
  if (!startTime) return '';
  const [hours, minutes] = startTime.split(':').map(Number);
  const date = new Date();
  date.setHours(hours);
  date.setMinutes(minutes);
  date.setHours(date.getHours() + duration);
  return date.toTimeString().slice(0, 5);
};

export default function BookingModal({
  isOpen,
  selectedRoom,
  formData,
  setFormData,
  onClose,
  onSubmit,
  onCheckIn,
  onCancel,
  onWalkIn
}: BookingModalProps) {
  
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isOpen && selectedRoom) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMounted(true);
      // Trigger enter animation on next frame
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setVisible(true);
        });
      });
    } else {
      // Trigger exit animation
      setVisible(false);
      const timer = setTimeout(() => setMounted(false), 250);
      return () => clearTimeout(timer);
    }
  }, [isOpen, selectedRoom]);

  const handleClose = useCallback(() => {
    setVisible(false);
    setTimeout(() => onClose(), 250);
  }, [onClose]);

  // 👇 ฟังก์ชันจัดรูปแบบเบอร์โทรศัพท์ (000-000-0000)
  const handlePhoneInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    // 1. ลบตัวอักษรที่ไม่ใช่ตัวเลขออกให้หมด
    const rawValue = e.target.value.replace(/\D/g, '');
    
    // 2. จำกัดความยาวไม่เกิน 10 หลัก
    const limitedValue = rawValue.slice(0, 10);

    // 3. จัด Format ใส่ขีด (-)
    let formattedValue = limitedValue;
    if (limitedValue.length > 6) {
        formattedValue = `${limitedValue.slice(0, 3)}-${limitedValue.slice(3, 6)}-${limitedValue.slice(6)}`;
    } else if (limitedValue.length > 3) {
        formattedValue = `${limitedValue.slice(0, 3)}-${limitedValue.slice(3)}`;
    }

    setFormData({ ...formData, customerPhone: formattedValue });
  };

  if (!mounted || !selectedRoom) return null;

  return (
    // Backdrop Fade In/Out
    <div 
      className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 transition-opacity duration-250 ease-out ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
      onClick={handleClose}
    >
      <div 
        className={`bg-white dark:bg-slate-900 rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-700 transition-all duration-250 ease-out ${
          visible 
            ? 'opacity-100 scale-100 translate-y-0' 
            : 'opacity-0 scale-95 translate-y-4'
        }`}
        onClick={e => e.stopPropagation()}
      >
        
        {/* Modal Header */}
        <div className={`px-6 py-4 border-b flex justify-between items-center transition-colors duration-300 ${
          selectedRoom.status === 'AVAILABLE' ? 'bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-100 dark:border-emerald-900' :
          selectedRoom.status === 'BOOKED' ? 'bg-amber-50/50 dark:bg-amber-950/30 border-amber-100 dark:border-amber-900' :
          'bg-rose-50/50 dark:bg-rose-950/30 border-rose-100 dark:border-rose-900'
        }`}>
          <div>
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">ห้อง {selectedRoom.number}</h2>
            <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`w-2 h-2 rounded-full transition-colors duration-300 ${
                    selectedRoom.status === 'AVAILABLE' ? 'bg-emerald-500' :
                    selectedRoom.status === 'BOOKED' ? 'bg-amber-500' : 'bg-rose-500'
                }`}></span>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 capitalize">{selectedRoom.status.toLowerCase()}</span>
            </div>
          </div>
          <button onClick={handleClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="p-6">
          {/* AVAILABLE FORM */}
          {selectedRoom.status === 'AVAILABLE' && (
            <form onSubmit={onSubmit} className="space-y-5 animate-in slide-in-from-bottom-2 fade-in duration-300 delay-100">
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4">
                    <InputGroup icon={<User size={16} />} label="ชื่อลูกค้า">
                        <input required type="text" placeholder="ระบุชื่อลูกค้า" className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:border-black dark:focus:border-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none transition-all placeholder:text-slate-300 dark:placeholder:text-slate-500"
                            value={formData.customerName} onChange={e => setFormData({...formData, customerName: e.target.value})}
                        />
                    </InputGroup>
                    <InputGroup icon={<Phone size={16} />} label="เบอร์โทรศัพท์">
                        <input 
                            type="tel" 
                            placeholder="0xx-xxx-xxxx" 
                            className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:border-black dark:focus:border-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none transition-all placeholder:text-slate-300 dark:placeholder:text-slate-500"
                            value={formData.customerPhone || ''} 
                            onChange={handlePhoneInput}
                            maxLength={12} // 10 numbers + 2 dashes
                        />
                    </InputGroup>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <InputGroup icon={<Users size={16} />} label="จำนวนคน">
                        <input type="number" min="1" className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:border-black dark:focus:border-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none transition-all"
                            value={formData.numPeople} onChange={e => setFormData({...formData, numPeople: Number(e.target.value)})}
                        />
                    </InputGroup>
                    <InputGroup icon={<Clock size={16} />} label="ระยะเวลา (ชม.)">
                        <input type="number" min="1" className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:border-black dark:focus:border-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none transition-all"
                            value={formData.durationHours} onChange={e => setFormData({...formData, durationHours: Number(e.target.value)})}
                        />
                    </InputGroup>
                </div>
                <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wide">เวลาเริ่มจอง</label>
                    <input required type="time" className="w-full px-3 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg text-sm font-bold text-slate-800 dark:text-slate-100 focus:border-black dark:focus:border-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none hover:border-slate-300 dark:hover:border-slate-500 transition-colors"
                        value={formData.startTime} onChange={e => setFormData({...formData, startTime: e.target.value})}
                    />
                    {formData.startTime && (
                        <div className="mt-2 text-right animate-in fade-in duration-300">
                            <span className="text-xs font-medium text-slate-400 mr-2">สิ้นสุดเวลา:</span>
                            <span className="text-sm font-bold text-emerald-600">{calculateEndTime(formData.startTime!, Number(formData.durationHours))}</span>
                        </div>
                    )}
                </div>
              </div>
              
              <div className="pt-2 flex gap-3">
                 <button type="button" onClick={onWalkIn} className="flex-1 border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 font-bold py-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-500 transition-all text-sm active:scale-[0.98]">
                    Walk-in (เปิดเลย)
                 </button>
                 <button type="submit" className="flex-1 bg-black dark:bg-white text-white dark:text-black font-bold py-3 rounded-lg hover:bg-slate-800 dark:hover:bg-slate-200 transition-all shadow-md text-sm active:scale-[0.98]">
                    ยืนยันการจอง
                 </button>
              </div>
            </form>
          )}

          {/* BOOKED / OCCUPIED VIEWS */}
          {selectedRoom.status !== 'AVAILABLE' && (
            <div className="space-y-5 animate-in slide-in-from-bottom-2 fade-in duration-300 delay-100">
              <div className={`p-5 rounded-xl border space-y-3 ${
                  selectedRoom.status === 'BOOKED' ? 'bg-amber-50/50 dark:bg-amber-950/30 border-amber-100 dark:border-amber-900' : 'bg-rose-50/50 dark:bg-rose-950/30 border-rose-100 dark:border-rose-900'
              }`}>
                 <InfoRow label="ผู้จอง" value={formData.customerName} />
                 <InfoRow label="เบอร์โทร" value={formData.customerPhone} />
                 <div className="border-t border-black/5 dark:border-white/10 my-2 pt-2"></div>
                 {selectedRoom.status === 'BOOKED' ? (
                    <InfoRow label="เวลาจอง" value={`${formData.startTime} - ${formData.endTime}`} highlight />
                 ) : (
                    <div className="text-center">
                        <p className="text-xs font-bold text-rose-400 uppercase tracking-wider mb-1.5">สิ้นสุดเวลา</p>
                        <p className="text-4xl font-black text-rose-600 tracking-tight">{formData.endTime}</p>
                    </div>
                 )}
              </div>

              <div className="flex gap-3">
                 {selectedRoom.status === 'BOOKED' && (
                    <button onClick={onCancel} className="flex-1 flex items-center justify-center gap-2 border border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400 font-bold py-3 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950 hover:text-rose-600 hover:border-rose-200 dark:hover:border-rose-800 transition-all text-sm active:scale-[0.98]">
                       <XCircle size={16} /> ยกเลิกการจอง
                    </button>
                 )}
                 {selectedRoom.status === 'OCCUPIED' && (
                    <button onClick={onCancel} className="flex-1 flex items-center justify-center gap-2 bg-emerald-500 text-white font-bold py-3 rounded-lg hover:bg-emerald-600 transition-all shadow-md text-sm active:scale-[0.98]">
                       <CheckCircle size={16} /> เช็คเอาท์ / ปิดห้อง
                    </button>
                 )}
                 {selectedRoom.status === 'BOOKED' && (
                    <button onClick={onCheckIn} className="flex-2 flex items-center justify-center gap-2 bg-emerald-500 text-white font-bold py-3 rounded-lg hover:bg-emerald-600 transition-all shadow-md text-sm active:scale-[0.98]">
                        <PlayCircle size={16} /> เปิดห้อง
                    </button>
                 )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// --- Sub Components for Modal ---
const InputGroup = ({ icon, label, children }: { icon: React.ReactNode, label: string, children: React.ReactNode }) => (
    <div className="space-y-1.5">
        <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{label}</label>
        <div className="relative">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500">{icon}</div>
            {children}
        </div>
    </div>
);

const InfoRow = ({ label, value, highlight = false }: { label: string, value?: string, highlight?: boolean }) => (
    <div className="flex justify-between items-baseline">
        <span className="text-[11px] font-bold text-black/60 dark:text-white/60 uppercase tracking-wide">{label}</span>
        <span className={`text-sm font-bold ${highlight ? 'text-slate-900 dark:text-slate-100 text-base' : 'text-slate-700 dark:text-slate-300'}`}>{value || '-'}</span>
    </div>
);