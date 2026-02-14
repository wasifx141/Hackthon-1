import OpenAI from "openai";

// ──────────────────────────────────────────────
// AI Provider — OpenAI GPT-4o-mini
// Supports both text generation AND vision (image analysis)
// ──────────────────────────────────────────────

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY!,
    // No baseURL needed — defaults to https://api.openai.com/v1
});

const TEXT_MODEL = "gpt-4o-mini";
const VISION_MODEL = "gpt-4o-mini"; // gpt-4o-mini supports vision natively

// Text generation (recipes, meal plans, insights)
export async function chatCompletion(
    systemPrompt: string,
    userPrompt: string,
    options?: { temperature?: number; maxTokens?: number }
): Promise<string> {
    const response = await openai.chat.completions.create({
        model: TEXT_MODEL,
        messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
        ],
        temperature: options?.temperature ?? 0.7,
        max_tokens: options?.maxTokens ?? 2000,
    });

    return response.choices[0]?.message?.content ?? "";
}

// Vision analysis — GPT-4o-mini supports images natively!
export async function visionAnalysis(
    systemPrompt: string,
    userPrompt: string,
    imageUrl: string,
    options?: { temperature?: number; maxTokens?: number }
): Promise<string> {
    const response = await openai.chat.completions.create({
        model: VISION_MODEL,
        messages: [
            { role: "system", content: systemPrompt },
            {
                role: "user",
                content: [
                    { type: "text", text: userPrompt },
                    {
                        type: "image_url",
                        image_url: { url: imageUrl, detail: "high" },
                    },
                ],
            },
        ],
        temperature: options?.temperature ?? 0.3,
        max_tokens: options?.maxTokens ?? 1500,
    });

    return response.choices[0]?.message?.content ?? "";
}

// Parse JSON from LLM response (handles markdown code blocks)
export function parseJsonResponse<T>(raw: string): T {
    let cleaned = raw.trim();
    if (cleaned.startsWith("```json")) {
        cleaned = cleaned.slice(7);
    } else if (cleaned.startsWith("```")) {
        cleaned = cleaned.slice(3);
    }
    if (cleaned.endsWith("```")) {
        cleaned = cleaned.slice(0, -3);
    }
    cleaned = cleaned.trim();

    return JSON.parse(cleaned) as T;
}
