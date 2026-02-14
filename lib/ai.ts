import OpenAI from "openai";

// ──────────────────────────────────────────────
// AI Provider Abstraction
// Currently: DeepSeek for text, DeepSeek for vision (with robust prompts)
// Swap to GPT by changing OPENAI_BASE_URL and model names
// ──────────────────────────────────────────────

// DeepSeek uses OpenAI-compatible API
const deepseek = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY!,
    baseURL: "https://api.deepseek.com",
});

// Text generation (recipes, meal plans, insights)
export async function chatCompletion(
    systemPrompt: string,
    userPrompt: string,
    options?: { temperature?: number; maxTokens?: number }
): Promise<string> {
    const response = await deepseek.chat.completions.create({
        model: "deepseek-chat",  // Swap to "gpt-4o-mini" when switching to OpenAI
        messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
        ],
        temperature: options?.temperature ?? 0.7,
        max_tokens: options?.maxTokens ?? 2000,
    });

    return response.choices[0]?.message?.content ?? "";
}

// Vision analysis (food recognition, OCR)
// DeepSeek vision needs very explicit prompts for food recognition
export async function visionAnalysis(
    systemPrompt: string,
    userPrompt: string,
    imageUrl: string,
    options?: { temperature?: number; maxTokens?: number }
): Promise<string> {
    const response = await deepseek.chat.completions.create({
        model: "deepseek-chat",  // Swap to "gpt-4o-mini" for better vision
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
    // Strip markdown code fences if present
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
