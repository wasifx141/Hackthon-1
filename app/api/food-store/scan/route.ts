import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { visionAnalysis, parseJsonResponse } from "@/lib/ai";

interface ScannedItem {
    name: string;
    qty: string;
    category: "dairy" | "fruits_veg" | "pantry";
}

// POST — scan an image to detect food items via AI Vision
export async function POST(req: NextRequest) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const body = await req.json();
        const { imageBase64 } = body;

        if (!imageBase64) {
            return NextResponse.json({ error: "Image data is required" }, { status: 400 });
        }

        // Build a data URL for the vision API
        const imageUrl = imageBase64.startsWith("data:")
            ? imageBase64
            : `data:image/jpeg;base64,${imageBase64}`;

        const systemPrompt = `You are an expert food and grocery recognition AI. Your job is to identify ALL visible food items, groceries, and ingredients in the image.

IMPORTANT RULES:
- Be very specific with item names (e.g. "Whole Milk" not just "Milk")
- Estimate reasonable quantities based on what you see
- Assign each item to exactly ONE category:
  - "dairy": milk, cheese, yogurt, butter, cream, eggs
  - "fruits_veg": any fresh fruit, vegetable, herb, salad
  - "pantry": everything else (grains, canned goods, snacks, bread, meat, fish, spices, oils, sauces, beverages, frozen items)
- If you cannot clearly identify an item, make your best guess
- Return an empty array [] if no food items are visible`;

        const userPrompt = `Identify all food items in this image. Return ONLY a JSON array with this exact format, no other text:
[
  { "name": "Item Name", "qty": "1 kg", "category": "pantry" }
]

Be thorough — list every food item you can see.`;

        const raw = await visionAnalysis(systemPrompt, userPrompt, imageUrl, {
            temperature: 0.2,
            maxTokens: 1500,
        });

        const items = parseJsonResponse<ScannedItem[]>(raw);

        // Validate categories
        const validCategories = ["dairy", "fruits_veg", "pantry"];
        const validatedItems = items.map((item) => ({
            name: item.name || "Unknown Item",
            qty: item.qty || "1",
            category: validCategories.includes(item.category) ? item.category : "pantry",
        }));

        return NextResponse.json({ items: validatedItems });
    } catch (error) {
        console.error("Food scan error:", error);
        return NextResponse.json(
            { error: "Failed to analyze image. Please try again." },
            { status: 500 }
        );
    }
}
