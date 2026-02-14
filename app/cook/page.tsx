"use client";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import {
    ChevronLeft, Sparkles, ChefHat, Plus, X, Clock, Flame, Dumbbell,
    UtensilsCrossed, ShoppingCart, Check, RefreshCw, Loader2, Lightbulb,
    CookingPot, ArrowRight
} from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import FeedbackModal from "@/components/FeedbackModal";
import { toast } from "sonner";

type CookMode = null | "ingredients" | "ai";
type Phase = "input" | "searching" | "result";

interface RecipeIngredient {
    name: string;
    amount: string;
    available: boolean;
}

interface Recipe {
    name: string;
    emoji: string;
    description: string;
    complexity: string;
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

const searchingMessages = [
    "Analyzing your ingredients...",
    "Checking your preferences...",
    "Crafting the perfect recipe...",
    "Almost done..."
];

const mealTypes = ["Any", "Breakfast", "Lunch", "Dinner", "Snack"];

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const fadeUp = {
    hidden: { opacity: 0, y: 16 },
    show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" as const } },
};

export default function Cook() {
    const router = useRouter();
    const [mode, setMode] = useState<CookMode>(null);
    const [phase, setPhase] = useState<Phase>("input");
    const [ingredients, setIngredients] = useState<string[]>([]);
    const [inputVal, setInputVal] = useState("");
    const [mealType, setMealType] = useState("Any");
    const [recipe, setRecipe] = useState<Recipe | null>(null);
    const [msgIdx, setMsgIdx] = useState(0);
    const [feedbackOpen, setFeedbackOpen] = useState(false);
    const [savedMealId, setSavedMealId] = useState<string | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // Searching animation
    useEffect(() => {
        if (phase !== "searching") return;
        const interval = setInterval(() => {
            setMsgIdx((prev) => (prev + 1) % searchingMessages.length);
        }, 2200);
        return () => clearInterval(interval);
    }, [phase]);

    const addIngredient = () => {
        const trimmed = inputVal.trim();
        if (trimmed && !ingredients.includes(trimmed)) {
            setIngredients((prev) => [...prev, trimmed]);
            setInputVal("");
            inputRef.current?.focus();
        }
    };

    const removeIngredient = (item: string) => {
        setIngredients((prev) => prev.filter((i) => i !== item));
    };

    const handleGenerate = async (excludePrevious = false) => {
        setPhase("searching");
        setMsgIdx(0);
        try {
            const res = await fetch("/api/cook/generate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ingredients: mode === "ingredients" ? ingredients : [],
                    mealType: mealType === "Any" ? null : mealType,
                    mode: mode || "ai",
                    excludePrevious,
                }),
            });

            if (!res.ok) {
                throw new Error("Failed to generate recipe");
            }

            const data = await res.json();
            setRecipe(data);
            setPhase("result");
        } catch {
            toast.error("Failed to generate recipe. Please try again.");
            setPhase("input");
        }
    };

    const handleCookIt = async () => {
        if (!recipe) return;
        try {
            const res = await fetch("/api/meals", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: recipe.name,
                    calories: recipe.calories,
                    protein: recipe.protein,
                    carbs: recipe.carbs,
                    fat: recipe.fat,
                    fiber: recipe.fiber,
                    meal_type: mealType === "Any" ? "Lunch" : mealType,
                    source: "cook",
                    recipe_data: recipe,
                }),
            });

            if (res.ok) {
                const meal = await res.json();
                setSavedMealId(meal.id);
                toast.success("Meal logged! How was it?");
                setFeedbackOpen(true);
            }
        } catch {
            toast.error("Failed to log meal");
        }
    };

    // ── Mode Selection ──
    if (mode === null) {
        return (
            <AppLayout>
                <div className="px-5 py-6 lg:px-12 lg:py-10 max-w-3xl mx-auto">
                    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-8">
                        <motion.div variants={fadeUp} className="flex items-center gap-3">
                            <button onClick={() => router.push("/dashboard")} className="btn-ghost p-2"><ChevronLeft size={22} /></button>
                            <div>
                                <h1 className="text-2xl lg:text-3xl font-display font-bold text-foreground flex items-center gap-2">
                                    <div className="icon-box-sm"><ChefHat size={20} className="text-primary" strokeWidth={1.5} /></div>
                                    Cook
                                </h1>
                                <p className="text-muted-foreground text-sm mt-1 ml-[52px]">What are you cooking today?</p>
                            </div>
                        </motion.div>

                        <motion.button variants={fadeUp} whileTap={{ scale: 0.98 }}
                            onClick={() => setMode("ingredients")}
                            className="glass-card-static w-full p-6 lg:p-8 text-left space-y-3 group hover:border-primary/20 transition-all">
                            <div className="icon-box" style={{ background: "rgba(16,185,129,0.1)", borderColor: "rgba(16,185,129,0.2)" }}>
                                <UtensilsCrossed size={24} className="text-primary" strokeWidth={1.5} />
                            </div>
                            <h3 className="text-lg font-bold text-foreground">I have ingredients</h3>
                            <p className="text-sm text-muted-foreground">Tell us what you have and we&apos;ll find the perfect recipe</p>
                        </motion.button>

                        <motion.button variants={fadeUp} whileTap={{ scale: 0.98 }}
                            onClick={() => setMode("ai")}
                            className="glass-card-static w-full p-6 lg:p-8 text-left space-y-3 group hover:border-primary/20 transition-all">
                            <div className="icon-box" style={{ background: "rgba(16,185,129,0.1)", borderColor: "rgba(16,185,129,0.2)" }}>
                                <Sparkles size={24} className="text-primary" strokeWidth={1.5} />
                            </div>
                            <h3 className="text-lg font-bold text-foreground">Let AI decide</h3>
                            <p className="text-sm text-muted-foreground">We&apos;ll pick from your food store and suggest the best meal</p>
                        </motion.button>
                    </motion.div>
                </div>
            </AppLayout>
        );
    }

    // ── Searching Phase ──
    if (phase === "searching") {
        return (
            <AppLayout>
                <div className="px-5 py-6 lg:px-12 lg:py-10 max-w-3xl mx-auto flex items-center justify-center min-h-[60vh]">
                    <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center space-y-8">
                        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 3, ease: "linear" }}>
                            <div className="icon-box-lg mx-auto" style={{ background: "rgba(16,185,129,0.12)", borderColor: "rgba(16,185,129,0.25)" }}>
                                <CookingPot size={32} className="text-primary" strokeWidth={1.5} />
                            </div>
                        </motion.div>
                        <AnimatePresence mode="wait">
                            <motion.p key={msgIdx} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                                className="text-lg font-medium text-muted-foreground">
                                {searchingMessages[msgIdx]}
                            </motion.p>
                        </AnimatePresence>
                    </motion.div>
                </div>
            </AppLayout>
        );
    }

    // ── Result Phase ──
    if (phase === "result" && recipe) {
        return (
            <AppLayout>
                <div className="px-5 py-6 lg:px-12 lg:py-10 max-w-3xl mx-auto">
                    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6">
                        {/* Header */}
                        <motion.div variants={fadeUp} className="flex items-center gap-3">
                            <button onClick={() => { setPhase("input"); setRecipe(null); }} className="btn-ghost p-2"><ChevronLeft size={22} /></button>
                            <div className="flex-1 min-w-0">
                                <h1 className="text-2xl lg:text-3xl font-display font-bold text-foreground truncate">
                                    {recipe.emoji} {recipe.name}
                                </h1>
                                <p className="text-sm text-muted-foreground mt-1">{recipe.description}</p>
                            </div>
                        </motion.div>

                        {/* Stats */}
                        <motion.div variants={fadeUp} className="grid grid-cols-4 gap-2.5">
                            {[
                                { label: "Calories", value: `${recipe.calories}`, icon: Flame },
                                { label: "Protein", value: `${recipe.protein}g`, icon: Dumbbell },
                                { label: "Time", value: recipe.time, icon: Clock },
                                { label: "Level", value: recipe.complexity, icon: ChefHat },
                            ].map((s, i) => (
                                <div key={i} className="glass-card text-center p-3 space-y-1">
                                    <s.icon size={18} className="text-primary mx-auto" strokeWidth={1.5} />
                                    <p className="text-lg font-bold text-foreground stat-number">{s.value}</p>
                                    <p className="text-[11px] text-muted-foreground">{s.label}</p>
                                </div>
                            ))}
                        </motion.div>

                        {/* Ingredients */}
                        <motion.div variants={fadeUp} className="glass-card-static p-5 space-y-4">
                            <h3 className="text-sm font-bold text-foreground uppercase tracking-wider flex items-center gap-2">
                                <ShoppingCart size={16} className="text-primary" strokeWidth={1.5} /> Ingredients
                            </h3>
                            <div className="space-y-2.5">
                                {recipe.ingredients.map((ing, i) => (
                                    <div key={i} className="flex items-center gap-3 py-1.5">
                                        <div className={`w-2 h-2 rounded-full ${ing.available ? "bg-primary" : "bg-accent"}`} />
                                        <span className="text-sm text-foreground flex-1">{ing.name}</span>
                                        <span className="text-xs text-muted-foreground">{ing.amount}</span>
                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${ing.available
                                                ? "bg-primary/15 text-primary"
                                                : "bg-accent/15 text-accent"
                                            }`}>
                                            {ing.available ? "✓ Have" : "Buy"}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </motion.div>

                        {/* Steps */}
                        <motion.div variants={fadeUp} className="glass-card-static p-5 space-y-4">
                            <h3 className="text-sm font-bold text-foreground uppercase tracking-wider flex items-center gap-2">
                                <CookingPot size={16} className="text-primary" strokeWidth={1.5} /> Steps
                            </h3>
                            <div className="space-y-4">
                                {recipe.steps.map((step, i) => (
                                    <div key={i} className="flex gap-3">
                                        <div className="w-7 h-7 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 mt-0.5">
                                            <span className="text-xs font-bold text-primary">{i + 1}</span>
                                        </div>
                                        <p className="text-sm text-muted-foreground leading-relaxed">{step}</p>
                                    </div>
                                ))}
                            </div>
                        </motion.div>

                        {/* Tips */}
                        {recipe.tips && (
                            <motion.div variants={fadeUp} className="glass-card-static p-4 space-y-2"
                                style={{ background: "rgba(16,185,129,0.03)" }}>
                                <div className="flex items-center gap-2">
                                    <Lightbulb size={16} className="text-primary" strokeWidth={1.5} />
                                    <span className="text-xs font-bold text-primary">Pro Tip</span>
                                </div>
                                <p className="text-sm text-muted-foreground leading-relaxed">{recipe.tips}</p>
                            </motion.div>
                        )}

                        {/* Actions */}
                        <motion.div variants={fadeUp} className="flex gap-3">
                            <motion.button whileTap={{ scale: 0.97 }}
                                onClick={() => handleGenerate(true)}
                                className="btn-secondary flex-1 py-3.5 text-sm font-medium flex items-center justify-center gap-2">
                                <RefreshCw size={18} strokeWidth={1.5} /> New Recipe
                            </motion.button>
                            <motion.button whileTap={{ scale: 0.97 }}
                                onClick={handleCookIt}
                                className="btn-primary flex-1 py-3.5 text-sm font-bold flex items-center justify-center gap-2">
                                <ChefHat size={18} strokeWidth={1.5} /> I&apos;m Cooking It!
                            </motion.button>
                        </motion.div>
                    </motion.div>
                </div>

                <FeedbackModal
                    isOpen={feedbackOpen}
                    onClose={() => setFeedbackOpen(false)}
                    mealName={recipe.name}
                    mealId={savedMealId}
                />
            </AppLayout>
        );
    }

    // ── Input Phase ──
    return (
        <AppLayout>
            <div className="px-5 py-6 lg:px-12 lg:py-10 max-w-3xl mx-auto">
                <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6">
                    <motion.div variants={fadeUp} className="flex items-center gap-3">
                        <button onClick={() => setMode(null)} className="btn-ghost p-2"><ChevronLeft size={22} /></button>
                        <div>
                            <h1 className="text-2xl font-display font-bold text-foreground">
                                {mode === "ingredients" ? "Your Ingredients" : "AI-Powered Recipe"}
                            </h1>
                            <p className="text-muted-foreground text-sm mt-1">
                                {mode === "ingredients" ? "Add what you have, we'll find the recipe" : "We'll pick from your food store"}
                            </p>
                        </div>
                    </motion.div>

                    {/* Meal Type */}
                    <motion.div variants={fadeUp} className="space-y-2">
                        <label className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Meal Type</label>
                        <div className="flex gap-2 flex-wrap">
                            {mealTypes.map((t) => (
                                <motion.button key={t} whileTap={{ scale: 0.95 }} onClick={() => setMealType(t)}
                                    className={`chip text-sm py-2 px-4 ${mealType === t ? "chip-selected" : ""}`}>
                                    {t}
                                </motion.button>
                            ))}
                        </div>
                    </motion.div>

                    {/* Ingredient Input (only for "ingredients" mode) */}
                    {mode === "ingredients" && (
                        <motion.div variants={fadeUp} className="space-y-3">
                            <div className="flex gap-2">
                                <input
                                    ref={inputRef}
                                    value={inputVal}
                                    onChange={(e) => setInputVal(e.target.value)}
                                    onKeyDown={(e) => { if (e.key === "Enter") addIngredient(); }}
                                    placeholder="Type an ingredient..."
                                    className="input-glass flex-1 text-sm"
                                />
                                <motion.button whileTap={{ scale: 0.95 }} onClick={addIngredient}
                                    className="btn-primary px-4 py-2.5"><Plus size={20} /></motion.button>
                            </div>

                            {ingredients.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                    {ingredients.map((ing) => (
                                        <motion.span key={ing} layout initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                                            className="chip chip-selected text-sm py-2 px-3 flex items-center gap-1.5">
                                            {ing}
                                            <button onClick={() => removeIngredient(ing)}><X size={14} /></button>
                                        </motion.span>
                                    ))}
                                </div>
                            )}
                        </motion.div>
                    )}

                    {/* AI Mode Info */}
                    {mode === "ai" && (
                        <motion.div variants={fadeUp} className="glass-card-static p-5 space-y-2"
                            style={{ background: "rgba(16,185,129,0.03)" }}>
                            <div className="flex items-center gap-2">
                                <Sparkles size={16} className="text-primary" strokeWidth={1.5} />
                                <span className="text-sm font-bold text-primary">AI Chef Mode</span>
                            </div>
                            <p className="text-sm text-muted-foreground leading-relaxed">
                                NutriAI will check your food store, consider your dietary preferences and past feedback, and generate the perfect meal for you.
                            </p>
                        </motion.div>
                    )}

                    {/* Generate Button */}
                    <motion.div variants={fadeUp}>
                        <motion.button whileTap={{ scale: 0.97 }}
                            onClick={() => handleGenerate()}
                            disabled={mode === "ingredients" && ingredients.length === 0}
                            className="btn-primary w-full py-4 text-base font-bold flex items-center justify-center gap-2.5 disabled:opacity-40">
                            <Sparkles size={20} strokeWidth={1.5} /> Generate Recipe
                            <ArrowRight size={18} strokeWidth={1.5} />
                        </motion.button>
                    </motion.div>
                </motion.div>
            </div>
        </AppLayout>
    );
}
