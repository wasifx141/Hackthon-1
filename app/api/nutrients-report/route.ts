import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { chatCompletion, parseJsonResponse } from "@/lib/ai";

interface DayCal {
    day: string;
    cal: number;
}

interface MacroAvg {
    label: string;
    avg: number;
    target: number;
    unit: string;
}

interface Insight {
    text: string;
    type: "positive" | "warning" | "tip";
}

interface DayConsistency {
    day: string;
    mealsLogged: number;
    mealsTarget: number;
}

interface WeeklyReport {
    weekRange: string;
    grade: string;
    gradeChange: string;
    avgCalories: number;
    targetCalories: number;
    dailyCals: DayCal[];
    macros: MacroAvg[];
    insights: Insight[];
    consistency: DayConsistency[];
    totalMealsLogged: number;
    totalMealsTarget: number;
    bestStreak: number;
}

// GET — fetch weekly report for a given week offset (0 = current, 1 = last week, etc.)
export async function GET(req: NextRequest) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const weekOffset = parseInt(req.nextUrl.searchParams.get("offset") || "0");

    try {
        // Fetch profile for targets
        const { data: profile } = await supabase
            .from("profiles")
            .select("daily_calories, daily_protein, daily_carbs, daily_fat, health_goal, diet, allergies")
            .eq("id", user.id)
            .single();

        // Calculate week range
        const now = new Date();
        const currentDay = now.getDay(); // 0=Sun, 1=Mon
        const mondayOffset = currentDay === 0 ? -6 : 1 - currentDay;

        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() + mondayOffset - (weekOffset * 7));
        weekStart.setHours(0, 0, 0, 0);

        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        weekEnd.setHours(23, 59, 59, 999);

        const weekRange = `${weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${weekEnd.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;

        // Fetch all meals for this week
        const { data: meals } = await supabase
            .from("meals")
            .select("*")
            .eq("user_id", user.id)
            .gte("logged_at", weekStart.toISOString())
            .lte("logged_at", weekEnd.toISOString())
            .order("logged_at", { ascending: true });

        const allMeals = meals || [];

        // Group meals by day
        const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
        const dailyCals: DayCal[] = [];
        const consistency: DayConsistency[] = [];

        let totalProtein = 0, totalCarbs = 0, totalFat = 0, totalCal = 0;
        let totalMealsLogged = 0;

        for (let i = 0; i < 7; i++) {
            const dayDate = new Date(weekStart);
            dayDate.setDate(weekStart.getDate() + i);
            const dayStr = dayDate.toISOString().split("T")[0];

            const dayMeals = allMeals.filter((m) => {
                const mealDate = new Date(m.logged_at).toISOString().split("T")[0];
                return mealDate === dayStr;
            });

            const dayCal = dayMeals.reduce((s, m) => s + (m.calories || 0), 0);
            dailyCals.push({ day: dayNames[i], cal: dayCal });

            totalProtein += dayMeals.reduce((s, m) => s + (m.protein || 0), 0);
            totalCarbs += dayMeals.reduce((s, m) => s + (m.carbs || 0), 0);
            totalFat += dayMeals.reduce((s, m) => s + (m.fat || 0), 0);
            totalCal += dayCal;

            const mealsCount = dayMeals.length;
            totalMealsLogged += mealsCount;

            consistency.push({
                day: dayNames[i],
                mealsLogged: Math.min(mealsCount, 3),
                mealsTarget: 3,
            });
        }

        const daysWithData = dailyCals.filter((d) => d.cal > 0).length || 1;
        const avgCalories = Math.round(totalCal / daysWithData);
        const avgProtein = Math.round(totalProtein / daysWithData);
        const avgCarbs = Math.round(totalCarbs / daysWithData);
        const avgFat = Math.round(totalFat / daysWithData);

        const targetCal = profile?.daily_calories || 2000;
        const targetProtein = profile?.daily_protein || 150;
        const targetCarbs = profile?.daily_carbs || 200;
        const targetFat = profile?.daily_fat || 67;

        const macros: MacroAvg[] = [
            { label: "Protein", avg: avgProtein, target: targetProtein, unit: "g" },
            { label: "Carbs", avg: avgCarbs, target: targetCarbs, unit: "g" },
            { label: "Fat", avg: avgFat, target: targetFat, unit: "g" },
        ];

        // Calculate best streak
        let bestStreak = 0, currentStreak = 0;
        for (const dc of dailyCals) {
            if (dc.cal > 0) {
                currentStreak++;
                bestStreak = Math.max(bestStreak, currentStreak);
            } else {
                currentStreak = 0;
            }
        }

        // Generate grade and AI insights
        const calRatio = avgCalories / targetCal;
        const proteinRatio = avgProtein / targetProtein;
        const mealsRatio = totalMealsLogged / 21;

        let grade = "C";
        if (mealsRatio >= 0.85 && calRatio >= 0.8 && calRatio <= 1.15 && proteinRatio >= 0.8) grade = "A";
        else if (mealsRatio >= 0.7 && calRatio >= 0.7 && calRatio <= 1.25) grade = "B+";
        else if (mealsRatio >= 0.5 && calRatio >= 0.6) grade = "B";
        else if (mealsRatio >= 0.3) grade = "C+";

        // AI insights (only if there's data)
        let insights: Insight[] = [];

        if (totalMealsLogged > 0) {
            try {
                const systemPrompt = `You are NutriAI, a nutrition analyst. Generate 3-4 personalized insights based on weekly meal data.
USER PROFILE: Goal: ${profile?.health_goal || "Maintain"}, Diet: ${profile?.diet || "None"}, Allergies: ${profile?.allergies?.join(", ") || "None"}
TARGETS: ${targetCal} cal/day, ${targetProtein}g protein, ${targetCarbs}g carbs, ${targetFat}g fat`;

                const userPrompt = `Weekly data:
- Average calories: ${avgCalories}/day (target: ${targetCal})
- Average protein: ${avgProtein}g (target: ${targetProtein}g)
- Average carbs: ${avgCarbs}g (target: ${targetCarbs}g)
- Average fat: ${avgFat}g (target: ${targetFat}g)
- Meals logged: ${totalMealsLogged}/21
- Best streak: ${bestStreak} days
- Daily calories: ${dailyCals.map(d => `${d.day}:${d.cal}`).join(", ")}

Return ONLY a JSON array of insights:
[{"text": "insight text", "type": "positive|warning|tip"}]
Keep each insight under 80 characters. Be specific to the data.`;

                const raw = await chatCompletion(systemPrompt, userPrompt, {
                    temperature: 0.7,
                    maxTokens: 500,
                });

                insights = parseJsonResponse<Insight[]>(raw);
            } catch {
                // Fallback insights
                insights = [
                    { text: `You logged ${totalMealsLogged} of 21 meals this week`, type: totalMealsLogged >= 15 ? "positive" : "warning" },
                    { text: `Average ${avgCalories} cal/day vs ${targetCal} target`, type: Math.abs(avgCalories - targetCal) < 200 ? "positive" : "tip" },
                ];
            }
        } else {
            insights = [
                { text: "No meals logged this week — start tracking to see insights!", type: "tip" },
            ];
        }

        const report: WeeklyReport = {
            weekRange,
            grade,
            gradeChange: "",
            avgCalories,
            targetCalories: targetCal,
            dailyCals,
            macros,
            insights,
            consistency,
            totalMealsLogged,
            totalMealsTarget: 21,
            bestStreak,
        };

        return NextResponse.json(report);
    } catch (error) {
        console.error("Weekly report error:", error);
        return NextResponse.json({ error: "Failed to generate report" }, { status: 500 });
    }
}
