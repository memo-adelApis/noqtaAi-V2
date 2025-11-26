"use client";

import { useSession } from "next-auth/react";
import { redirect } from 'next/navigation';
import SubscriberSidebar from '@/components/subscriber/SubscriberSidebar';
import Header from '@/components/subuser/Header'; 
import { useState, useEffect } from 'react';
import Footer from "@/components/subscriber/Footer";
import { MoonLoader } from "react-spinners";

export default function SubscriberLayout({ children }) {
  // الحالة الافتراضية: مغلق للموبايل، وسيتم فتحه تلقائياً للشاشات الكبيرة عبر useEffect
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(true);

  // التأكد من حجم الشاشة عند التحميل
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) { // 1024px هو نقطة التغيير (lg)
        setIsMobile(false);
        setIsSidebarOpen(true); // فتح تلقائي للديسك توب
      } else {
        setIsMobile(true);
        setIsSidebarOpen(false); // إغلاق تلقائي للموبايل
      }
    };

    // تشغيل الدالة عند البدء وعند تغيير حجم الشاشة
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  const { data: session, status } = useSession();

  // خلفية شاشة التحميل داكنة جداً
  if (status === "loading") return (
    <div className="flex h-screen items-center justify-center bg-[#0f111a] text-gray-200">
      <MoonLoader color="#ffffff" size={40} />

    </div>
  );

  if (!session) redirect('/login');

  return (
    // الخلفية الرئيسية للصفحة أصبحت داكنة جداً (#0f111a) بدلاً من الرمادي الفاتح
    <div className="min-h-screen bg-[#0f111a] text-gray-100" dir="rtl">
      
      {/* 1. الشريط الجانبي */}
      <SubscriberSidebar 
        isOpen={isSidebarOpen} 
        isMobile={isMobile}
        onClose={() => setIsSidebarOpen(false)} 
      />

      {/* 2. حاوية المحتوى الرئيسي */}
      <div 
        className={`
          flex flex-col min-h-screen transition-all duration-300 ease-in-out
          ${!isMobile && isSidebarOpen ? 'mr-64' : 'mr-0'} 
        `}
      >
        {/* الهيدر */}
        <Header 
          user={session.user} 
          onSidebarToggle={toggleSidebar} 
        />

        {/* محتوى الصفحة */}
        {/* تم تثبيت الخلفية هنا لتكون داكنة (#14161f)
           وهذا يوفر تبايناً بسيطاً وجميلاً مع الخلفية الرئيسية (#0f111a) 
        */}
        <main className="flex-1 bg-[#14161f] p-4 md:p-0 text-gray-200 overflow-x-hidden">
          {children}
        </main>
        <Footer />

      </div>

      {/* 3. طبقة التعتيم (Overlay) للموبايل فقط */}
      {isMobile && isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/70 z-40 backdrop-blur-sm"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

    </div>
  );
}