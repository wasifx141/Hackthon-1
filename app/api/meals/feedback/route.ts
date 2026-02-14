import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// POST — submit feedback for a meal
export async function POST(req: NextRequest) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { meal_id, rating, notes } = body;

    if (!meal_id || !rating) {
        return NextResponse.json({ error: "Meal ID and rating are required" }, { status: 400 });
    }

    // Save feedback
    const { error: feedbackError } = await supabase
        .from("meal_feedback")
        .insert({
            user_id: user.id,
            meal_id,
            rating,
            notes: notes || null,
        });

    if (feedbackError) {
        return NextResponse.json({ error: feedbackError.message }, { status: 500 });
    }

    // Update meal status to "reviewed"
    await supabase
        .from("meals")
        .update({ status: "reviewed" })
        .eq("id", meal_id)
        .eq("user_id", user.id);

    return NextResponse.json({ success: true });
}

// GET — fetch recent feedback for AI context
export async function GET() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data, error } = await supabase
        .from("meal_feedback")
        .select("*, meals(name)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20);

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
}
