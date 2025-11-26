// المسار: app/dashboard/invoices/[id]/page.jsx

import { getInvoiceDetails } from "@/app/actions/invoiceActions";
import { notFound } from "next/navigation";
import InvoicePrintButton from "@/components/invoices/InvoicePrintButton"; // سنقوم بإنشائه

export default async function InvoiceDetailPage({ params }) {
    const { id } = params;
    const result = await getInvoiceDetails(id);

    if (!result.success || !result.data) {
        notFound(); // عرض صفحة 404
    }

    const invoice = result.data;

    return (
        <div className="container mx-auto p-4">
            <div className="flex justify-between items-center mb-4">
                <h1 className="text-2xl font-bold">تفاصيل الفاتورة: {invoice.invoiceNumber}</h1>
                
                {/* مكون الطباعة (Client Component) */}
                <InvoicePrintButton invoice={invoice} />
            </div>

            {/* هنا ستقوم بعرض تفاصيل الفاتورة */}
            {/* يمكنك إنشاء مكون <InvoiceDisplay invoice={invoice} /> لعرضها */}
            <div className="bg-white p-6 rounded-lg shadow-md">
                <p><strong>العميل:</strong> {invoice.customerId?.name || 'N/A'}</p>
                <p><strong>المبلغ الإجمالي:</strong> {invoice.totalInvoice} {invoice.currencyCode}</p>
                <p><strong>الحالة:</strong> {invoice.status}</p>
                
                <h3 className="text-lg font-semibold mt-4">الأصناف</h3>
                <ul className="list-disc pl-5">
                    {invoice.items.map((item, index) => (
                        <li key={index}>
                            {item.name} (الكمية: {item.quantity} - السعر: {item.price})
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}