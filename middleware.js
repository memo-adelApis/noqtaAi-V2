import { getToken } from "next-auth/jwt";
import { NextResponse } from "next/server";
import { logger } from "./logger";

export async function middleware(req) {
    // تسجيل الطلب في الـ terminal
    logger.info({ method: req.method, url: req.url }, "Incoming request");

    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    const { pathname } = req.nextUrl;

    // console.log("token", token);

    const publicRoutes = ["/", "/login", "/register"];
    const subscriberRoutes = ["/subscriber/dashboard", "/subscriber/employees", "/subscriber/branches"];
    const subuserRoutes = ["/subuser/home", "/subuser/invoices", "/subuser/customers", "/subuser/suppliers"];

    if (!token) {
        if (publicRoutes.includes(pathname)) return NextResponse.next();
        const loginUrl = new URL("/login", req.url);
        loginUrl.searchParams.set("callbackUrl", pathname);
        return NextResponse.redirect(loginUrl);
    }

    const role = token.role;
    const isSubscriber = role === 'subscriber' || role === 'subscription';
    const isSubuser = role === 'employee' || role === 'manager';

    if (publicRoutes.includes(pathname) || pathname === '/dashboard') {
        let redirectUrl = "/";
        if (isSubscriber) redirectUrl = '/subscriber/dashboard';
        else if (isSubuser) redirectUrl = '/subuser/home';
        return NextResponse.redirect(new URL(redirectUrl, req.url));
    }

    const isAccessingSubscriberRoute = subscriberRoutes.some(route => pathname.startsWith(route));
    const isAccessingSubuserRoute = subuserRoutes.some(route => pathname.startsWith(route));

    if (isSubscriber && isAccessingSubuserRoute) {
        return NextResponse.redirect(new URL("/subscriber/dashboard", req.url));
    }

    if (isSubuser && isAccessingSubscriberRoute) {
        return NextResponse.redirect(new URL("/subuser/home", req.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ['/((?!api|_next/static|_next/image|favicon.ico|assets|images|manifest.json).*)'],
};
