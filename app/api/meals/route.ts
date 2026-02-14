import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// GET — fetch meals for the current user (today by default, or by date range)
export async function GET(req: NextRequest) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const period = searchParams.get("period") || "today";

    let query = supabase
        .from("meals")
        .select("*")
        .eq("user_id", user.id)
        .order("logged_at", { ascending: false });

    if (period === "today") {
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        query = query.gte("logged_at", todayStart.toISOString());
    } else if (period === "week") {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        query = query.gte("logged_at", weekAgo.toISOString());
    }

    const { data, error } = await query;

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
}

// POST — log a new meal (defaults to "planned" status — calories don't count until eaten)
export async function POST(req: NextRequest) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { name, calories, protein, carbs, fat, fiber, meal_type, source, recipe_data, image_url, status } = body;

    if (!name) {
        return NextResponse.json({ error: "Meal name is required" }, { status: 400 });
    }

    const { data, error } = await supabase
        .from("meals")
        .insert({
            user_id: user.id,
            name,
            calories: calories || 0,
            protein: protein || 0,
            carbs: carbs || 0,
            fat: fat || 0,
            fiber: fiber || 0,
            meal_type: meal_type || null,
            source: source || "manual",
            recipe_data: recipe_data || null,
            image_url: image_url || null,
            status: status || "planned",
        })
        .select()
        .single();

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
}

// PATCH — update meal status (e.g. planned → eaten)
export async function PATCH(req: NextRequest) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { id, status } = body;

    if (!id || !status) {
        return NextResponse.json({ error: "ID and status are required" }, { status: 400 });
    }

    const { data, error } = await supabase
        .from("meals")
        .update({ status })
        .eq("id", id)
        .eq("user_id", user.id)
        .select()
        .single();

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
}
