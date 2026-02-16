import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// ── Normalize category so UI always matches ──
function normalizeCategory(cat: string) {
  const c = cat.toLowerCase();

  if (c.includes("dairy")) return "dairy";
  if (c.includes("fruit") || c.includes("veg")) return "fruits_veg";
  return "pantry";
}

// ── GET — fetch items ──
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("food_store_items")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

// ── POST — add item ──
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { name, qty, category } = body;

  if (!name?.trim() || !category) {
    return NextResponse.json({ error: "Name and category required" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("food_store_items")
    .insert({
      user_id: user.id,
      name: name.trim(),
      qty: qty || "1",
      category: normalizeCategory(category),
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

// ── PUT — update item ──
export async function PUT(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { id, qty, name, category } = body;

  if (!id) {
    return NextResponse.json({ error: "Item ID required" }, { status: 400 });
  }

  const updateData: Record<string, string> = {};

  if (qty !== undefined) updateData.qty = qty;
  if (name !== undefined) updateData.name = name.trim();
  if (category !== undefined) updateData.category = normalizeCategory(category);

  const { data, error } = await supabase
    .from("food_store_items")
    .update(updateData)
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

// ── DELETE — remove item ──
export async function DELETE(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { id } = body;

  if (!id) {
    return NextResponse.json({ error: "Item ID required" }, { status: 400 });
  }

  const { error } = await supabase
    .from("food_store_items")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return new NextResponse(null, { status: 204 });
}
