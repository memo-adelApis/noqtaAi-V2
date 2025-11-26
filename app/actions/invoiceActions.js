"use server";

import { getCurrentUser } from "@/app/lib/auth";
import Invoice from "@/models/Invoices";
import Product from "@/models/Product"; // ✅ ضروري جداً: استيراد موديل المنتج
import { connectToDB } from "@/utils/database";
import { unstable_noStore as noStore } from "next/cache";



export async function createInvoiceAction(data) {
    try {
        const currentUser = await getCurrentUser();
        if (!currentUser) throw new Error("401 - غير مصرح به");

        await connectToDB();

        const securedInvoiceData = {
            ...data,
            userId: currentUser.mainAccountId,
            branchId: currentUser.branchId,
            invoiceNumber: data.invoiceNumber || `INV-${Date.now()}`
        };

        const processedItems = [];

        if (data.items && data.items.length > 0) {
            for (const item of data.items) {
                const cleanName = item.name.trim();
                const itemQty = Number(item.quantity);
                const itemPrice = Number(item.price);

                if (!item.storeId) throw new Error(`يجب تحديد المخزن للصنف: ${cleanName}`);

                let product = await Product.findOne({ 
                    name: cleanName, 
                    storeId: item.storeId,
                    branchId: currentUser.branchId 
                });

                // =================================================
                // 🟥 سيناريو البيع (Revenue) -> خصم الكمية وتحديث القيمة
                // =================================================
                if (data.type === 'revenue') {
                    if (!product) throw new Error(`الصنف "${cleanName}" غير موجود بالمخزن.`);
                    if (product.quantity < itemQty) throw new Error(`الرصيد غير كافٍ للصنف "${cleanName}". المتوفر: ${product.quantity}`);
                    
                    // 1. خصم الكمية
                    product.quantity -= itemQty;

                    // 2. ✅ تحديث القيمة المالية للمتبقي (تلقائياً)
                    // القيمة الجديدة = الكمية الجديدة × متوسط التكلفة
                    product.inventoryValue = product.quantity * product.averageCost;

                    await product.save();
                } 
                
                // =================================================
                // 🟩 سيناريو الشراء (Expense) -> زيادة الكمية وتحديث القيمة
                // =================================================
                else if (data.type === 'expense') {
                    if (product) {
                        // حساب متوسط التكلفة الجديد
                        const oldTotalValue = product.quantity * product.averageCost;
                        const newItemsValue = itemQty * itemPrice;
                        const totalQty = product.quantity + itemQty;
                        
                        // تحديث المتوسط
                        product.averageCost = (oldTotalValue + newItemsValue) / totalQty;
                        
                        // تحديث الكمية
                        product.quantity = totalQty;

                        // 3. ✅ تحديث القيمة المالية الإجمالية للمخزون
                        product.inventoryValue = product.quantity * product.averageCost;
                        
                        await product.save();
                    } else {
                        // إنشاء منتج جديد
                        const initialValue = itemQty * itemPrice;
                        product = await Product.create({
                            name: cleanName,
                            sku: cleanName,
                            quantity: itemQty,
                            averageCost: itemPrice,
                            // ✅ تعيين القيمة الأولية
                            inventoryValue: initialValue, 
                            price: itemPrice,
                            sellingPrice: itemPrice * 1.2,
                            storeId: item.storeId,
                            branchId: currentUser.branchId,
                            userId: currentUser.mainAccountId,
                            unit: item.unit || null
                        });
                    }
                }

                processedItems.push({ ...item, productId: product._id });
            }
        }

        securedInvoiceData.items = processedItems;
        const newInvoice = new Invoice(securedInvoiceData);
        await newInvoice.save();

        return {
            success: true,
            message: "تم حفظ الفاتورة وتحديث قيمة المخزون بنجاح",
            data: JSON.parse(JSON.stringify(newInvoice)),
        };

    } catch (error) {
        return { success: false, error: error.message || "حدث خطأ غير متوقع" };
    }
}

// --- دالة جلب الفواتير (getBranchInvoices) ---
// (التعديلات هنا طفيفة لتحسين البحث والأداء)
export async function getBranchInvoices({ 
    page = 1, 
    limit = 10, 
    status = "", 
    type = "", 
    paymentType = "",
    invoiceKind = "",
    dateFrom = "", 
    dateTo = "",
    searchQuery = "" 
}) {
    noStore();
    try {
        const currentUser = await getCurrentUser();
        if (!currentUser) throw new Error("401 - غير مصرح به");

        await connectToDB();

        const pageNum = Math.max(1, parseInt(page, 10)); // ضمان أن الصفحة لا تقل عن 1
        const limitNum = parseInt(limit, 10);
        const skip = (pageNum - 1) * limitNum;

        const query = {
            userId: currentUser.mainAccountId,
            branchId: currentUser.branchId,
        };

        // الفلاتر
        if (status && status !== "all") query.status = status;
        if (type && type !== "all") query.type = type;
        if (paymentType && paymentType !== "all") query.paymentType = paymentType;
        if (invoiceKind && invoiceKind !== "all") query.invoiceKind = invoiceKind;

        // التاريخ
        if (dateFrom || dateTo) {
            query.createdAt = {};
            if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
            if (dateTo) {
                const endDate = new Date(dateTo);
                endDate.setHours(23, 59, 59, 999); // نهاية اليوم
                query.createdAt.$lte = endDate;
            }
        }

        // البحث (رقم الفاتورة أو اسم العميل)
        if (searchQuery) {
            // ملاحظة: البحث في customerId يحتاج logic مختلف (Aggregate)
            // هنا سنبحث في رقم الفاتورة فقط لتبسيط الكود، أو يمكنك البحث في الـ populated fields لاحقاً
            query.invoiceNumber = { $regex: searchQuery, $options: "i" };
        }
        
        const invoices = await Invoice.find(query)
            .populate("customerId", "name")
            .populate("supplierId", "name")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limitNum)
            .lean();

        const totalInvoices = await Invoice.countDocuments(query);

        return {
            success: true,
            data: {
                invoices: JSON.parse(JSON.stringify(invoices)),
                totalPages: Math.ceil(totalInvoices / limitNum),
                currentPage: pageNum,
                totalCount: totalInvoices,
            },
        };

    } catch (error) {
        // console.error("Get Branch Invoices Error:", error);
        return {
            success: false,
            error: error.message || "حدث خطأ أثناء جلب الفواتير",
        };
    }
}

// --- دالة جلب التفاصيل (getInvoiceDetails) ---
export async function getInvoiceDetails(invoiceId) {
    noStore();
    try {
        const currentUser = await getCurrentUser();
        if (!currentUser) throw new Error("401 - غير مصرح به");

        await connectToDB();

        if (!invoiceId) throw new Error("رقم الفاتورة غير موجود");

        const invoice = await Invoice.findOne({
            _id: invoiceId,
            userId: currentUser.mainAccountId,
            // ملاحظة: إذا كنت تريد السماح للمدير برؤية فواتير كل الفروع، يمكنك إزالة شرط branchId
            // branchId: currentUser.branchId, 
        })
        .populate("customerId", "name email phone address")
        .populate("supplierId", "name email phone address")
        .populate("branchId", "name location") // مفيد لعرض اسم الفرع في الطباعة
        .populate("items.unit", "name")
        // إذا كنت تستخدم storeId في الأصناف
        // .populate("items.storeId", "name") 
        .lean(); // استخدام lean للأداء

        if (!invoice) {
            return { success: false, error: "404 - الفاتورة غير موجودة أو لا تملك صلاحية" };
        }

        return {
            success: true,
            data: JSON.parse(JSON.stringify(invoice)),
        };

    } catch (error) {
        // console.error("Get Invoice Details Error:", error);
        return {
            success: false,
            error: error.message || "حدث خطأ أثناء جلب تفاصيل الفاتورة",
        };
    }
}

export async function searchProducts(query) {
    try {
        const currentUser = await getCurrentUser();
        if (!currentUser) return [];

        await connectToDB();

        const products = await Product.find({
            userId: currentUser.mainAccountId,
            $or: [
                { name: { $regex: query, $options: "i" } },
                { sku: { $regex: query, $options: "i" } }
            ]
        })
        .select("name price quantity sku storeId unit") 
        .limit(10)
        .lean();

        // ✅ الحل هنا: تحويل جميع الـ ObjectIds إلى String يدوياً
        const plainProducts = products.map(p => ({
            ...p,
            _id: p._id.toString(),
            storeId: p.storeId ? p.storeId.toString() : null, // تحويل storeId
            unit: p.unit ? p.unit.toString() : null,          // تحويل unit
        }));

        return plainProducts;

    } catch (error) {
        // console.error("Product Search Error:", error);
        return [];
    }
}