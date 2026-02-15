const API_URL = "http://localhost:3000";

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

function authHeaders(): HeadersInit {
  const token = getToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// ---------- Types ที่ Backend ตอบกลับมา ----------

export interface BackendRoom {
  id: number;
  roomNumber: string;
  floor: number;
  roomType: "SMALL" | "LARGE";
  capacity: number;
  basePrice: number;
  status: "AVAILABLE" | "BOOKED" | "OCCUPIED";
}

export interface BackendBooking {
  id: number;
  bookingNo: string | null;
  customerName: string;
  customerPhone: string;
  numPeople: number;
  durationHours: number;
  startTime: string;
  totalPrice: number;
  status: string;
  createdAt: string;
  room: BackendRoom;
}

export interface CreateBookingPayload {
  roomId: number;
  customerName: string;
  customerPhone?: string;
  numPeople: number;
  durationHours: number;
}

export interface CurrentUser {
  id: number;
  username: string;
  name: string;
  role: string;
}

// ---------- API Functions ----------

/** ดึงข้อมูล User ที่ Login อยู่ */
export async function fetchCurrentUser(): Promise<CurrentUser> {
  const res = await fetch(`${API_URL}/auth/me`, {
    headers: authHeaders(),
  });
  if (!res.ok) {
    if (res.status === 401) {
      window.location.href = "/";
      throw new Error("Unauthorized");
    }
    throw new Error("Failed to fetch current user");
  }
  return res.json();
}

/** ดึงห้องทั้งหมดจาก Backend */
export async function fetchRooms(): Promise<BackendRoom[]> {
  const res = await fetch(`${API_URL}/rooms`, {
    headers: authHeaders(),
  });
  if (!res.ok) {
    if (res.status === 401) {
      window.location.href = "/";
      throw new Error("Unauthorized");
    }
    throw new Error("Failed to fetch rooms");
  }
  return res.json();
}

/** ดึงรายการจองทั้งหมด */
export async function fetchBookings(): Promise<BackendBooking[]> {
  const res = await fetch(`${API_URL}/bookings`, {
    headers: authHeaders(),
  });
  if (!res.ok) {
    if (res.status === 401) {
      window.location.href = "/";
      throw new Error("Unauthorized");
    }
    throw new Error("Failed to fetch bookings");
  }
  return res.json();
}

/** สร้างรายการจองใหม่ (จองล่วงหน้า หรือ walk-in) */
export async function createBooking(
  payload: CreateBookingPayload,
): Promise<BackendBooking> {
  const res = await fetch(`${API_URL}/bookings`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || "Failed to create booking");
  }
  return res.json();
}

/** เช็คอิน (เปิดห้อง) - เปลี่ยน BOOKED → OCCUPIED */
export async function checkInBooking(
  bookingId: number,
): Promise<{ message: string; roomStatus: string }> {
  const res = await fetch(`${API_URL}/bookings/${bookingId}/checkin`, {
    method: "PATCH",
    headers: authHeaders(),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || "Failed to check in");
  }
  return res.json();
}

/** ยกเลิกการจอง - เปลี่ยนสถานะเป็น CANCELLED */
export async function cancelBooking(
  bookingId: number,
): Promise<{ message: string; roomStatus: string }> {
  const res = await fetch(`${API_URL}/bookings/${bookingId}/cancel`, {
    method: "PATCH",
    headers: authHeaders(),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || "Failed to cancel booking");
  }
  return res.json();
}

/** เช็คเอาท์ (ลูกค้าใช้เสร็จ) - เปลี่ยนสถานะเป็น COMPLETED */
export async function checkoutBooking(
  bookingId: number,
): Promise<{ message: string; roomStatus: string }> {
  const res = await fetch(`${API_URL}/bookings/${bookingId}/checkout`, {
    method: "PATCH",
    headers: authHeaders(),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || "Failed to checkout booking");
  }
  return res.json();
}
