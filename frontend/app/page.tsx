/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState } from 'react';
// ลบ next/navigation ออกเพื่อแก้ปัญหา Preview ใน Canvas
// ในโปรเจกต์จริงสามารถใช้ import { useRouter } from 'next/navigation'; ได้
import { User, Lock, Loader2, AlertCircle, LogIn, Sun, Moon } from 'lucide-react';

// แก้ไข Path ให้เป็น Relative Path เพื่อให้หาไฟล์เจอในสภาพแวดล้อมนี้
import { useTheme } from '../components/ThemeProvider'; 

const API_URL = 'http://localhost:3000'; // URL Backend

export default function LoginPage() {
  // เรียกใช้ Hook จาก Provider ที่มึงมีอยู่แล้ว
  const { isDark, toggleTheme } = useTheme(); 
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      // 1. ยิง Request ไปที่ Backend
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      // 2. ตรวจสอบ Response
      if (!response.ok) {
        // พยายามอ่าน error message จาก Backend
        let message = 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง';
        try {
          const data = await response.json();
          if (data.message) message = data.message;
        } catch {
          // Backend ไม่ได้ตอบ JSON กลับมา ใช้ message default
        }
        setError(message);
        setIsLoading(false);
        return;
      }

      const data = await response.json();

      // 3. Login สำเร็จ! เก็บ Token และข้อมูล
      localStorage.setItem('token', data.accessToken);
      
      // เก็บชื่อ User (ถ้ามี) หรือใช้ชื่อ Default
      const displayName = data.user?.name || formData.username;
      localStorage.setItem('username', displayName);
      
      if (data.user?.role) {
        localStorage.setItem('role', data.user.role);
      }

      // 4. เปลี่ยนหน้าไปที่ /booking
      window.location.href = '/booking';

    } catch {
      // Network error หรือ Backend ไม่ตอบ
      setError("ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#18181b] flex flex-col items-center justify-center p-4 font-sans text-slate-900 dark:text-slate-100 transition-colors duration-300">
      
      {/* Dark mode toggle */}
      <button
        onClick={toggleTheme}
        className="fixed top-5 right-5 w-10 h-10 flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-amber-500 dark:hover:text-amber-400 transition-all active:scale-95 shadow-sm z-10"
        title={isDark ? 'สลับเป็น Light Mode' : 'สลับเป็น Dark Mode'}
      >
        {isDark ? <Sun size={20} /> : <Moon size={20} />}
      </button>

      <div className="w-full max-w-sm">
        
        {/* Logo Section */}
        <div className="flex flex-col items-center mb-10">
          <div className="w-40 h-40 mb-6 flex items-center justify-center">
            <img 
              src="/preview.png" 
              alt="Logo" 
              className="w-full h-full object-contain"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                e.currentTarget.parentElement!.innerHTML = '<div class="text-slate-200 font-bold text-4xl select-none">LOGO</div>';
              }}
            />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white text-center">
            Karaoke Room Booking
          </h1>
        </div>

        {/* Login Form */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-8 shadow-sm transition-colors duration-300">
          {error && (
            <div className="mb-6 flex items-center gap-2 bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 p-3 rounded-lg text-sm border border-red-100 dark:border-red-900 font-medium animate-pulse">
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase ml-0.5 tracking-wider">
                Username
              </label>
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500">
                  <User size={18} />
                </div>
                <input 
                  type="text" 
                  required 
                  value={formData.username}
                  onChange={(e) => setFormData({...formData, username: e.target.value})}
                  placeholder="กรอกชื่อผู้ใช้"
                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl pl-11 pr-4 py-3 text-base text-slate-900 dark:text-slate-100 outline-none focus:border-black dark:focus:border-white focus:ring-1 focus:ring-black dark:focus:ring-white transition-all placeholder:text-slate-300 dark:placeholder:text-slate-500"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase ml-0.5 tracking-wider">
                Password
              </label>
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500">
                  <Lock size={18} />
                </div>
                <input 
                  type="password" 
                  required 
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                  placeholder="กรอกรหัสผ่าน"
                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl pl-11 pr-4 py-3 text-base text-slate-900 dark:text-slate-100 outline-none focus:border-black dark:focus:border-white focus:ring-1 focus:ring-black dark:focus:ring-white transition-all placeholder:text-slate-300 dark:placeholder:text-slate-500"
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full bg-black dark:bg-white text-white dark:text-black font-bold py-4 rounded-xl mt-2 hover:bg-slate-800 dark:hover:bg-slate-200 active:bg-slate-900 dark:active:bg-slate-300 disabled:opacity-70 transition-colors flex items-center justify-center gap-2 text-base shadow-lg shadow-slate-100 dark:shadow-none active:scale-[0.98]"
            >
              {isLoading ? (
                <Loader2 className="animate-spin" size={20} />
              ) : (
                <>
                  <LogIn size={20} />
                  เข้าสู่ระบบ
                </>
              )}
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}