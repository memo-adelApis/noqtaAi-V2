// src/app/admin/users/InviteSubuserForm.jsx

"use client";

import { useState, useEffect } from "react";
import { inviteSubuser } from "@/app/actions/userActions";
import { getBranchesForMainUser } from "@/app/actions/settingsActions";

const ROLES = [
    { value: "managerRev", label: "مدير الإيرادات" },
    { value: "managerEx", label: "مدير المصروفات" },
    { value: "manager", label: "مدير عام" },
    { value: "reporter", label: "مُصدر تقارير" },
];

export default function InviteSubuserForm() {
    const [status, setStatus] = useState(null);
    const [branches, setBranches] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // جلب قائمة الأفرع عند تحميل المكون
        async function loadBranches() {
            const result = await getBranchesForMainUser();
            if (result.data) {
                setBranches(result.data);
            } else {
                setStatus({ type: 'error', message: "فشل في تحميل الأفرع: " + result.error });
            }
            setLoading(false);
        }
        loadBranches();
    }, []);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setStatus(null);
        
        const formData = new FormData(event.target);
        
        const result = await inviteSubuser(formData);

        if (result.error) {
            setStatus({ type: 'error', message: result.error });
        } else if (result.success) {
            setStatus({ type: 'success', message: result.success });
            event.target.reset(); // مسح النموذج بعد النجاح
        }
    };

    if (loading) {
        return <div className="p-4 text-center">جاري تحميل البيانات...</div>;
    }

    return (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-bold mb-4">دعوة مستخدم فرعي جديد</h2>
            
            {status && (
                <div className={`p-3 mb-4 rounded ${status.type === 'error' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                    {status.message}
                </div>
            )}

            <div className="mb-4">
                <label htmlFor="email" className="block text-sm font-medium text-gray-700">البريد الإلكتروني</label>
                <input
                    type="email"
                    name="email"
                    required
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                />
            </div>

            <div className="mb-4">
                <label htmlFor="role" className="block text-sm font-medium text-gray-700">الدور</label>
                <select
                    name="role"
                    required
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 bg-white"
                >
                    <option value="">اختر الدور</option>
                    {ROLES.map(r => (
                        <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                </select>
            </div>

            <div className="mb-4">
                <label htmlFor="branchId" className="block text-sm font-medium text-gray-700">الفرع المرتبط</label>
                <select
                    name="branchId"
                    required
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 bg-white"
                    disabled={branches.length === 0}
                >
                    <option value="">اختر الفرع</option>
                    {branches.map(b => (
                        <option key={b._id} value={b._id}>{b.name}</option>
                    ))}
                </select>
                {branches.length === 0 && (
                    <p className="text-red-500 text-xs mt-1">يجب إضافة أفرع أولاً!</p>
                )}
            </div>

            <button
                type="submit"
                className="w-full py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
                إرسال دعوة
            </button>
        </form>
    );
}