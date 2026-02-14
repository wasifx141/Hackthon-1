// ──────────────────────────────────────────────
// Mifflin-St Jeor Equation for daily calorie needs
// The most accurate predictive equation for BMR
// ──────────────────────────────────────────────

type Gender = "Male" | "Female";
type ActivityLevel = "Sedentary" | "Light" | "Moderate" | "Very Active";
type HealthGoal = "Lose Weight" | "Maintain Weight" | "Gain Muscle";

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
    "Sedentary": 1.2,       // Little or no exercise
    "Light": 1.375,         // Light exercise 1-3 days/week
    "Moderate": 1.55,       // Moderate exercise 3-5 days/week
    "Very Active": 1.725,   // Hard exercise 6-7 days/week
};

const GOAL_ADJUSTMENTS: Record<HealthGoal, number> = {
    "Lose Weight": -500,    // ~0.5kg loss per week
    "Maintain Weight": 0,
    "Gain Muscle": 300,     // Lean surplus
};

export interface CalorieInput {
    gender: Gender;
    weightKg: number;
    heightCm: number;
    age: number;
    activityLevel: ActivityLevel;
    healthGoal: HealthGoal;
}

export interface CalorieResult {
    bmr: number;
    tdee: number;          // Total Daily Energy Expenditure
    dailyCalories: number; // After goal adjustment
    protein: number;       // grams
    carbs: number;         // grams
    fat: number;           // grams
}

export function calculateDailyCalories(input: CalorieInput): CalorieResult {
    // Mifflin-St Jeor: BMR
    // Male:   10 × weight(kg) + 6.25 × height(cm) − 5 × age + 5
    // Female: 10 × weight(kg) + 6.25 × height(cm) − 5 × age − 161
    const bmr =
        10 * input.weightKg +
        6.25 * input.heightCm -
        5 * input.age +
        (input.gender === "Male" ? 5 : -161);

    // Apply activity multiplier
    const tdee = Math.round(bmr * ACTIVITY_MULTIPLIERS[input.activityLevel]);

    // Apply goal adjustment
    const dailyCalories = Math.max(
        1200, // Safety floor — never go below 1200
        Math.round(tdee + GOAL_ADJUSTMENTS[input.healthGoal])
    );

    // Macro split (balanced approach)
    // Protein: 30%, Carbs: 40%, Fat: 30%
    const protein = Math.round((dailyCalories * 0.30) / 4);  // 4 cal per gram
    const carbs = Math.round((dailyCalories * 0.40) / 4);    // 4 cal per gram
    const fat = Math.round((dailyCalories * 0.30) / 9);      // 9 cal per gram

    return { bmr: Math.round(bmr), tdee, dailyCalories, protein, carbs, fat };
}

export function calculateBMI(weightKg: number, heightCm: number): number {
    const heightM = heightCm / 100;
    return Math.round((weightKg / (heightM * heightM)) * 10) / 10;
}

export function getBMICategory(bmi: number): string {
    if (bmi < 18.5) return "Underweight";
    if (bmi < 25) return "Normal";
    if (bmi < 30) return "Overweight";
    return "Obese";
}
