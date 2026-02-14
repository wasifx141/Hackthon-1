import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { chatCompletion, parseJsonResponse } from "@/lib/ai";

interface RecipeIngredient {
    name: string;
    amount: string;
    available: boolean;
}

interface Recipe {
    name: string;
    emoji: string;
    description: string;
    complexity: "Easy" | "Medium" | "Hard";
    time: string;
    servings: number;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    ingredients: RecipeIngredient[];
    steps: string[];
    tips: string;
}

// POST — generate a recipe using AI
export async function POST(req: NextRequest) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const body = await req.json();
        const { ingredients, mealType, mode, excludePrevious } = body;
        // mode: "ingredients" (user provided) or "ai" (AI decides from food store)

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

        // Fetch recent feedback for context
        const { data: feedback } = await supabase
            .from("meal_feedback")
            .select("rating, notes, meals(name)")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
            .limit(10);

        // Fetch recent meals to avoid repetition
        const { data: recentMeals } = await supabase
            .from("meals")
            .select("name")
            .eq("user_id", user.id)
            .order("logged_at", { ascending: false })
            .limit(5);

        const foodStoreList = foodStore?.map((i) => `${i.name} (${i.qty})`).join(", ") || "No items";
        const allergyList = profile?.allergies?.join(", ") || "None";
        const cuisineList = profile?.cuisines?.join(", ") || "Any";
        const recentMealNames = recentMeals?.map((m) => m.name).join(", ") || "None";

        const feedbackContext = feedback?.map((f) => {
            const mealData = f.meals as { name: string } | null;
            return `${mealData?.name || "Unknown"}: ${f.rating}/5 ${f.notes ? `- "${f.notes}"` : ""}`;
        }).join("\n") || "No previous feedback";

        const ingredientContext = mode === "ai"
            ? `Use ingredients available in the food store: ${foodStoreList}`
            : `User wants to cook with these ingredients: ${ingredients?.join(", ") || "Any"}. Food store has: ${foodStoreList}`;

        const systemPrompt = `You are NutriAI, an expert nutritionist and chef. Generate a single recipe based on the user's preferences and available ingredients.

USER PROFILE:
- Diet: ${profile?.diet || "No preference"}
- Allergies: ${allergyList}
- Favorite cuisines: ${cuisineList}
- Daily calorie target: ${profile?.daily_calories || 2000} cal
- Health goal: ${profile?.health_goal || "Maintain"}

FOOD STORE INVENTORY:
${foodStoreList}

RECENT MEALS (avoid repeating these${excludePrevious ? " — generate something DIFFERENT" : ""}):
${recentMealNames}

USER FEEDBACK ON PAST MEALS:
${feedbackContext}

RULES:
1. NEVER include ingredients the user is allergic to (${allergyList})
2. Respect dietary restrictions (${profile?.diet || "None"})
3. For each ingredient, mark "available: true" if it's in the food store, "available: false" if not
4. Keep calories reasonable for one serving (aim for ${Math.round((profile?.daily_calories || 2000) / 3)} cal per meal)
5. Use feedback to learn preferences (high-rated = more similar, low-rated = avoid)
6. Steps should be clear and numbered
7. Provide an emoji that represents the dish`;

        const userPrompt = `${ingredientContext}
Meal type: ${mealType || "Any"}

Generate a recipe. Return ONLY valid JSON with this exact structure, no other text:
{
  "name": "Recipe Name",
  "emoji": "🍛",
  "description": "Brief one-line description",
  "complexity": "Easy",
  "time": "30 min",
  "servings": 2,
  "calories": 450,
  "protein": 30,
  "carbs": 40,
  "fat": 15,
  "fiber": 5,
  "ingredients": [
    { "name": "Chicken breast", "amount": "200g", "available": true },
    { "name": "Olive oil", "amount": "1 tbsp", "available": false }
  ],
  "steps": [
    "Step 1 description",
    "Step 2 description"
  ],
  "tips": "A helpful cooking tip or variation"
}`;

        const raw = await chatCompletion(systemPrompt, userPrompt, {
            temperature: 0.8,
            maxTokens: 2000,
        });

        const recipe = parseJsonResponse<Recipe>(raw);

        // Cross-check ingredients against food store for accuracy
        if (foodStore && foodStore.length > 0) {
            const storeNames = foodStore.map((i) => i.name.toLowerCase());
            recipe.ingredients = recipe.ingredients.map((ing) => ({
                ...ing,
                available: storeNames.some(
                    (s) => s.includes(ing.name.toLowerCase()) || ing.name.toLowerCase().includes(s)
                ),
            }));
        }

        return NextResponse.json(recipe);
    } catch (error) {
        console.error("Recipe generation error:", error);
        return NextResponse.json(
            { error: "Failed to generate recipe. Please try again." },
            { status: 500 }
        );
    }
}
