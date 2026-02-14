import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { chatCompletion, parseJsonResponse } from "@/lib/ai";

interface MealSlot {
    period: string;
    name: string;
    cal: number;
    protein: number;
    time: string;
}

interface GroceryItem {
    name: string;
    qty: string;
}

interface MealPlanResult {
    plan: Record<string, MealSlot[]>;
    groceryNeed: GroceryItem[];
    groceryHave: string[];
}

// POST — generate a meal plan using AI
export async function POST(req: NextRequest) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const body = await req.json();
        const { duration, meals: mealTypes, tastes } = body;

        // Fetch user profile
        const { data: profile } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .single();

        // Fetch food store items
        const { data: foodStore } = await supabase
            .from("food_store_items")
            .select("name, qty, category")
            .eq("user_id", user.id);

        // Fetch recent feedback
        const { data: feedback } = await supabase
            .from("meal_feedback")
            .select("rating, notes, meals(name)")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
            .limit(10);

        const foodStoreList = foodStore?.map((i) => `${i.name} (${i.qty})`).join(", ") || "None";
        const allergyList = profile?.allergies?.join(", ") || "None";
        const cuisineList = profile?.cuisines?.join(", ") || "Any";
        const days = duration || 7;
        const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].slice(0, days);

        const feedbackContext = feedback?.map((f) => {
            const mealData = f.meals as { name: string } | null;
            return `${mealData?.name || "Unknown"}: ${f.rating}/5 ${f.notes ? `- "${f.notes}"` : ""}`;
        }).join("\n") || "No previous feedback";

        const systemPrompt = `You are NutriAI, an expert nutritionist. Generate a complete ${days}-day meal plan.

USER PROFILE:
- Diet: ${profile?.diet || "No preference"}
- Allergies: ${allergyList}
- Favorite cuisines: ${cuisineList}
- Daily calorie target: ${profile?.daily_calories || 2000} cal
- Daily protein target: ${profile?.daily_protein || 150}g
- Health goal: ${profile?.health_goal || "Maintain"}

FOOD STORE:
${foodStoreList}

RECENT FEEDBACK:
${feedbackContext}

MEAL PREFERENCES:
- Include these meal types: ${mealTypes?.join(", ") || "Breakfast, Lunch, Dinner"}
- Taste preferences: ${tastes?.join(", ") || "Any"}

RULES:
1. NEVER include allergens (${allergyList})
2. Respect dietary restrictions (${profile?.diet || "None"})
3. Aim for daily total of ~${profile?.daily_calories || 2000} calories
4. Vary meals across days — avoid repetition
5. Use ingredients from food store when possible
6. Generate a grocery list of items NOT in the food store
7. Include cooking time estimates`;

        const userPrompt = `Generate a ${days}-day meal plan. Return ONLY valid JSON with this exact structure:
{
  "plan": {
    ${dayNames.map(d => `"${d}": [
      { "period": "Breakfast", "name": "Meal Name", "cal": 400, "protein": 20, "time": "15 min" },
      { "period": "Lunch", "name": "Meal Name", "cal": 550, "protein": 35, "time": "30 min" },
      { "period": "Dinner", "name": "Meal Name", "cal": 600, "protein": 40, "time": "45 min" }
    ]`).join(",\n    ")}
  },
  "groceryNeed": [
    { "name": "Item Name", "qty": "1 kg" }
  ],
  "groceryHave": ["Item1", "Item2"]
}

The groceryHave array should list food store items that will be used.
The groceryNeed array should list items to BUY that are NOT in the food store.`;

        const raw = await chatCompletion(systemPrompt, userPrompt, {
            temperature: 0.7,
            maxTokens: 4000,
        });

        const result = parseJsonResponse<MealPlanResult>(raw);

        // Save to database
        await supabase.from("meal_plans").insert({
            user_id: user.id,
            plan_data: result.plan,
            grocery_have: result.groceryHave,
            grocery_need: result.groceryNeed,
            duration: days,
            preferences: { meals: mealTypes, tastes },
        });

        return NextResponse.json(result);
    } catch (error) {
        console.error("Meal plan generation error:", error);
        return NextResponse.json(
            { error: "Failed to generate meal plan. Please try again." },
            { status: 500 }
        );
    }
}
