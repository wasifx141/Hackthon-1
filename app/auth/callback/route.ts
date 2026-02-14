import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Handle the OAuth callback from providers like Google
export async function GET(request: Request) {
    const requestUrl = new URL(request.url);
    const code = requestUrl.searchParams.get("code");
    const next = requestUrl.searchParams.get("next") ?? "/dashboard";

    if (code) {
        const supabase = await createClient();
        const { error } = await supabase.auth.exchangeCodeForSession(code);

        if (!error) {
            // Check if user has a profile (completed onboarding)
            const {
                data: { user },
            } = await supabase.auth.getUser();

            if (user) {
                const { data: profile } = await supabase
                    .from("profiles")
                    .select("id")
                    .eq("id", user.id)
                    .single();

                // If no profile, redirect to onboarding
                if (!profile) {
                    return NextResponse.redirect(
                        new URL("/onBoarding", requestUrl.origin)
                    );
                }
            }

            return NextResponse.redirect(new URL(next, requestUrl.origin));
        }
    }

    // Something went wrong, redirect to sign-in with error
    return NextResponse.redirect(
        new URL("/Sign-in?error=auth_callback_error", requestUrl.origin)
    );
}
