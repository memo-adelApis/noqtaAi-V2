import { connectToDB } from "@/utils/database";
import { NextResponse } from "next/server";
import Invoice from "@/models/Invoices";


export async function GET() {
    try {
        await connectToDB();
        const invoices = await Invoice.find({});
        return NextResponse.json(invoices);
    } catch (error) {
        return new NextResponse("خطأ في جلب الفواتير", { status: 500 });
                
    }
}


