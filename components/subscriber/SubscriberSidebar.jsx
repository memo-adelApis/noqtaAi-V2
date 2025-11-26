"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  Home, Users, Settings, Building, LayoutDashboard, FileText, Truck, UserCheck, X , StoreIcon
} from "lucide-react";

// مكون الرابط الداخلي
function NavLink({ href, icon: Icon, children }) {
  const pathname = usePathname();
  const isActive = pathname === href || (pathname.startsWith(href) && href !== "/");

  return (
    <Link
      href={href}
      className={`
        flex items-center px-4 py-3 mb-1 mx-2 rounded-lg transition-all duration-200 group
        ${isActive 
          ? "bg-blue-600 text-white shadow-md shadow-blue-500/20" 
          : "text-gray-400 hover:bg-gray-800 hover:text-white"
        }
      `}
    >
      <Icon size={20} className={`ml-3 transition-colors ${isActive ? "text-white" : "group-hover:text-white"}`} />
      <span className="font-medium text-sm">{children}</span>
    </Link>
  );
}

export default function SubscriberSidebar({ isOpen, isMobile, onClose }) {
  return (
    <aside
      className={`
        fixed top-0 right-0 h-full w-64 bg-gray-900 border-l border-gray-800 shadow-2xl z-50
        transform transition-transform duration-300 ease-in-out
        ${isOpen ? "translate-x-0" : "translate-x-full"}
      `}
    >
      {/* رأس القائمة */}
      <div className="flex items-center justify-between h-16 px-6 border-b border-gray-800">
        <span className="text-xl font-bold text-white tracking-wide">
          لوجو <span className="text-blue-500">المشترك</span>
        </span>
        {/* زر إغلاق يظهر فقط في الموبايل */}
        {isMobile && (
          <button 
            onClick={onClose}
            className="p-1 rounded-md text-gray-400 hover:text-white hover:bg-gray-800"
          >
            <X size={20} />
          </button>
        )}
      </div>

      {/* روابط القائمة */}
      <nav className="flex-1 overflow-y-auto py-4 custom-scrollbar">
        <div className="px-4 mb-2">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">الرئيسية</p>
        </div>
        <NavLink href="/subscriber/dashboard" icon={LayoutDashboard}>لوحة التحكم</NavLink>

        <div className="px-4 mt-6 mb-2">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">الإدارة</p>
        </div>
        <NavLink href="/subscriber/employees" icon={Users}>المستخدمين</NavLink>
        <NavLink href="/subscriber/invoice" icon={FileText}>الفواتير</NavLink>
        <NavLink href="/subscriber/dashboard/branches" icon={Building}>الفروع</NavLink>
        <NavLink href="/subscriber/dashboard/suppliers" icon={Truck}>الموردين</NavLink>
        <NavLink href="/subscriber/dashboard/stores/analytics" icon={StoreIcon}>مخازني</NavLink>


        <div className="px-4 mt-6 mb-2">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">النظام</p>
        </div>
        <NavLink href="/subscriber/settings" icon={Settings}>الإعدادات</NavLink>
        <NavLink href="/subscriber/profile" icon={UserCheck}>الملف الشخصي</NavLink>
      </nav>

      {/* تذييل القائمة (اختياري) */}
      <div className="p-4 border-t border-gray-800">
        <div className="bg-gray-800/50 rounded-lg p-3">
          <p className="text-xs text-center text-gray-500">الإصدار 1.0.0</p>
        </div>
      </div>
    </aside>
  );
}