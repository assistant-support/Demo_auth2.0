import { NextResponse } from "next/server";

export const authConfig = {
    providers: [],

    pages: {
        signIn: "/login",
        error: "/auth/error",
    },

    callbacks: {
        authorized({ auth, request }) {
            const { nextUrl } = request;
            const isLoggedIn = !!auth?.user;
            const path = nextUrl.pathname;

            if (
                path.startsWith("/api") ||      
                path.startsWith("/_next/") ||
                path === "/favicon.ico" ||
                path === "/robots.txt" ||
                path === "/sitemap.xml" ||
                path === "/manifest.webmanifest" ||
                path === "/login" ||                 
                path.startsWith("/auth/")        
            ) {
                return true;
            }

            if (isLoggedIn) return true;

            const loginUrl = new URL("/login", nextUrl);
            loginUrl.searchParams.set("callbackUrl", nextUrl.href);
            return NextResponse.redirect(loginUrl);
        },
    },
};
