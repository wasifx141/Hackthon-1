import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

// ──────────────────────────────────────────────
// Next.js 16 proxy — lightweight auth session refresh + route protection
// This replaces middleware.ts in Next.js 16
// ──────────────────────────────────────────────

const PUBLIC_ROUTES = ["/", "/Sign-in", "/Sign-up"];
const AUTH_ROUTES = ["/Sign-in", "/Sign-up"]; // Redirect to dashboard if already logged in

export async function middleware(request: NextRequest) {
    let supabaseResponse = NextResponse.next({ request });

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll();
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value }) =>
                        request.cookies.set(name, value)
                    );
                    supabaseResponse = NextResponse.next({ request });
                    cookiesToSet.forEach(({ name, value, options }) =>
                        supabaseResponse.cookies.set(name, value, options)
                    );
                },
            },
        }
    );

    // Refresh the auth session (important for server components)
    const {
        data: { user },
    } = await supabase.auth.getUser();

    const pathname = request.nextUrl.pathname;

    // If not logged in and trying to access a protected route → redirect to sign-in
    if (!user && !PUBLIC_ROUTES.includes(pathname)) {
        const url = request.nextUrl.clone();
        url.pathname = "/Sign-in";
        return NextResponse.redirect(url);
    }

    // If logged in and on auth pages → redirect to dashboard
    if (user && AUTH_ROUTES.includes(pathname)) {
        const url = request.nextUrl.clone();
        url.pathname = "/dashboard";
        return NextResponse.redirect(url);
    }

    return supabaseResponse;
}

export const config = {
    matcher: [
        /*
         * Match all request paths except:
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon)
         * - public files (images, etc.)
         */
        "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
    ],
};
