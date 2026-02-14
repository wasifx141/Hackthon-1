import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { visionAnalysis, parseJsonResponse } from "@/lib/ai";

interface SnapResult {
    name: string;
    confidence: number;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    healthScore: number;
    allergenWarnings: string[];
    healthNote: string;
    suggestion: string;
}

// POST — analyze a food image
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

        // Fetch user profile for allergen checking
        const { data: profile } = await supabase
            .from("profiles")
            .select("allergies, diet, health_goal, daily_calories")
            .eq("id", user.id)
            .single();

        const userAllergies = profile?.allergies?.join(", ") || "None";
        const imageUrl = imageBase64.startsWith("data:")
            ? imageBase64
            : `data:image/jpeg;base64,${imageBase64}`;

        const systemPrompt = `You are NutriAI, an expert food recognition and nutrition analysis AI. You analyze food images to provide accurate nutritional information.

USER CONTEXT:
- Allergies: ${userAllergies}
- Diet: ${profile?.diet || "No preference"}
- Health goal: ${profile?.health_goal || "Maintain"}
- Daily calorie target: ${profile?.daily_calories || 2000} cal

YOUR TASK:
1. Identify the food item in the image as specifically as possible
2. Estimate nutritional content per typical serving
3. Check if ANY ingredient in this food could trigger the user's allergies (${userAllergies})
4. Give a health score from 1-10 based on nutritional value
5. Provide a brief, encouraging health note
6. Suggest a healthier alternative if applicable

IMPORTANT RULES FOR ACCURATE ANALYSIS:
- Look carefully at the image: identify the specific dish, cooking method, and portion size
- Consider regional/cultural food variations
- Be realistic with calorie estimates — don't underestimate
- If the image is unclear, state your best guess with lower confidence
- Allergen check must be thorough — consider hidden ingredients (e.g., butter in naan = dairy)`;

        const userPrompt = `Analyze this food image. Return ONLY valid JSON with this exact structure, no other text:
{
  "name": "Specific Food Name",
  "confidence": 85,
  "calories": 450,
  "protein": 25,
  "carbs": 40,
  "fat": 18,
  "fiber": 3,
  "healthScore": 7,
  "allergenWarnings": ["Dairy - contains butter"],
  "healthNote": "Good source of protein. Consider pairing with vegetables for more fiber.",
  "suggestion": "Try grilled chicken salad for a lighter alternative with similar protein."
}

Important: confidence should be 0-100, healthScore should be 1-10, allergenWarnings should list ONLY allergies that match the user's allergies (${userAllergies}). Return empty array [] if no allergen concerns.`;

        const raw = await visionAnalysis(systemPrompt, userPrompt, imageUrl, {
            temperature: 0.3,
            maxTokens: 1000,
        });

        const result = parseJsonResponse<SnapResult>(raw);

        // Upload image to Supabase Storage
        let storedImageUrl = "";
        try {
            const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "");
            const buffer = Buffer.from(base64Data, "base64");
            const fileName = `${user.id}/${Date.now()}.jpg`;

            const { data: uploadData } = await supabase.storage
                .from("snap-images")
                .upload(fileName, buffer, {
                    contentType: "image/jpeg",
                    upsert: false,
                });

            if (uploadData) {
                const { data: urlData } = supabase.storage
                    .from("snap-images")
                    .getPublicUrl(uploadData.path);
                storedImageUrl = urlData.publicUrl;
            }
        } catch {
            // Storage upload is optional — continue even if it fails
            console.warn("Image upload to storage failed, continuing without stored URL");
        }

        // Save scan to database
        await supabase.from("snap_scans").insert({
            user_id: user.id,
            image_url: storedImageUrl || "local-upload",
            result,
        });

        return NextResponse.json({ ...result, imageUrl: storedImageUrl });
    } catch (error) {
        console.error("Snap analysis error:", error);
        return NextResponse.json(
            { error: "Failed to analyze food image. Please try again with a clearer photo." },
            { status: 500 }
        );
    }
}
