"use client";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import {
    ChevronLeft, Check, Copy, Share2, Sparkles, Flame, Clock, Dumbbell,
    CalendarDays, ShoppingCart, Heart, Zap, UtensilsCrossed, ScanSearch,
    Coffee, Sun, Moon, Cookie, Loader2
} from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import { toast } from "sonner";

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const fadeUp = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" as const } } };

const mealOptions = [
    { label: "Breakfast", icon: Coffee },
    { label: "Lunch", icon: Sun },
    { label: "Snacks", icon: Cookie },
    { label: "Dinner", icon: Moon },
];

const durationOptions = [
    { label: "1 Day", value: 1 },
    { label: "3 Days", value: 3 },
    { label: "1 Week", value: 7 },
];

const tasteOptions = [
    { label: "Spicy", icon: Flame },
    { label: "Healthy", icon: Heart },
    { label: "Quick", icon: Zap },
    { label: "High Protein", icon: Dumbbell },
];

const searchingMessages = [
    "Analyzing your preferences...",
    "Balancing nutrition goals...",
    "Crafting daily meals...",
    "Building grocery list...",
    "Finalizing your plan...",
];

const periodIcons: Record<string, React.ElementType> = {
    Breakfast: Sparkles,
    Lunch: Flame,
    Dinner: Clock,
    Snacks: Cookie,
};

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

type Phase = "setup" | "generating" | "plan";

export default function MealPlan() {
    const router = useRouter();
    const [phase, setPhase] = useState<Phase>("setup");
    const [tab, setTab] = useState<"plan" | "grocery">("plan");
    const [cooked, setCooked] = useState<Record<string, boolean>>({});

    // Setup state
    const [selectedMeals, setSelectedMeals] = useState<string[]>(["Breakfast", "Lunch", "Dinner"]);
    const [selectedDuration, setSelectedDuration] = useState(7);
    const [selectedTastes, setSelectedTastes] = useState<string[]>([]);
    const [searchMsgIdx, setSearchMsgIdx] = useState(0);

    // Result state
    const [plan, setPlan] = useState<Record<string, MealSlot[]>>({});
    const [groceryHave, setGroceryHave] = useState<string[]>([]);
    const [groceryNeed, setGroceryNeed] = useState<GroceryItem[]>([]);
    const [selectedDay, setSelectedDay] = useState("Mon");

    const days = Object.keys(plan).length > 0 ? Object.keys(plan) : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].slice(0, selectedDuration);

    const toggleMeal = (label: string) =>
        setSelectedMeals((prev) => prev.includes(label) ? prev.filter((m) => m !== label) : [...prev, label]);

    const toggleTaste = (label: string) =>
        setSelectedTastes((prev) => prev.includes(label) ? prev.filter((t) => t !== label) : [...prev, label]);

    const toggleCooked = (key: string) => setCooked((prev) => ({ ...prev, [key]: !prev[key] }));

    // Animated search messages
    useEffect(() => {
        if (phase !== "generating") return;
        const interval = setInterval(() => {
            setSearchMsgIdx((prev) => (prev + 1) % searchingMessages.length);
        }, 2200);
        return () => clearInterval(interval);
    }, [phase]);

    const handleGenerate = async () => {
        setPhase("generating");
        setSearchMsgIdx(0);

        try {
            const res = await fetch("/api/meal-plan/generate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    duration: selectedDuration,
                    meals: selectedMeals,
                    tastes: selectedTastes,
                }),
            });

            if (!res.ok) throw new Error("Failed");

            const data = await res.json();
            setPlan(data.plan || {});
            setGroceryHave(data.groceryHave || []);
            setGroceryNeed(data.groceryNeed || []);
            setSelectedDay(Object.keys(data.plan || {})[0] || "Mon");
            setPhase("plan");
        } catch {
            toast.error("Failed to generate meal plan. Please try again.");
            setPhase("setup");
        }
    };

    const handleBack = () => {
        if (phase === "plan") {
            setPhase("setup");
        } else {
            router.push("/dashboard");
        }
    };

    const dayMeals = plan[selectedDay] || [];
    const dayTotal = dayMeals.reduce((s, m) => s + m.cal, 0);
    const dayProtein = dayMeals.reduce((s, m) => s + m.protein, 0);

    return (
        <AppLayout>
            <div className="px-5 py-6 lg:px-12 lg:py-10 max-w-4xl mx-auto">
                <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6">
                    {/* Header */}
                    <motion.div variants={fadeUp} className="flex items-center gap-3">
                        <button onClick={handleBack} className="btn-ghost p-2"><ChevronLeft size={22} /></button>
                        <div className="flex-1">
                            <h1 className="text-2xl lg:text-3xl font-display font-bold text-foreground flex items-center gap-3">
                                <div className="icon-box-sm"><CalendarDays size={20} className="text-primary" strokeWidth={1.5} /></div>
                                Meal Plan
                            </h1>
                            <p className="text-muted-foreground text-sm mt-1 ml-[52px]">Plan your meals with AI</p>
                        </div>
                    </motion.div>

                    <AnimatePresence mode="wait">
                        {/* Setup Phase */}
                        {phase === "setup" && (
                            <motion.div key="setup" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.5 }} className="space-y-6">
                                <p className="text-muted-foreground text-sm font-medium">Configure your AI-generated meal plan</p>

                                {/* Include Meals */}
                                <div className="glass-card-static p-6 space-y-4">
                                    <label className="text-sm font-bold text-foreground flex items-center gap-2">
                                        <UtensilsCrossed size={16} className="text-primary" strokeWidth={1.5} /> Include Meals
                                    </label>
                                    <div className="flex flex-wrap gap-2.5">
                                        {mealOptions.map(({ label, icon: Icon }) => (
                                            <motion.button key={label} whileTap={{ scale: 0.93 }} onClick={() => toggleMeal(label)}
                                                className={`chip text-sm py-2.5 px-5 flex items-center gap-2 ${selectedMeals.includes(label) ? "chip-selected" : ""}`}>
                                                <Icon size={14} strokeWidth={1.5} /> {label}
                                            </motion.button>
                                        ))}
                                    </div>
                                </div>

                                {/* Duration */}
                                <div className="glass-card-static p-6 space-y-4">
                                    <label className="text-sm font-bold text-foreground flex items-center gap-2">
                                        <CalendarDays size={16} className="text-primary" strokeWidth={1.5} /> Plan Duration
                                    </label>
                                    <div className="flex flex-wrap gap-2.5">
                                        {durationOptions.map(({ label, value }) => (
                                            <motion.button key={value} whileTap={{ scale: 0.93 }} onClick={() => setSelectedDuration(value)}
                                                className={`chip text-sm py-2.5 px-5 ${selectedDuration === value ? "chip-selected" : ""}`}>
                                                {label}
                                            </motion.button>
                                        ))}
                                    </div>
                                </div>

                                {/* Taste Preferences */}
                                <div className="glass-card-static p-6 space-y-4">
                                    <label className="text-sm font-bold text-foreground flex items-center gap-2">
                                        <Heart size={16} className="text-primary" strokeWidth={1.5} /> Food Taste
                                    </label>
                                    <div className="flex flex-wrap gap-2.5">
                                        {tasteOptions.map(({ label, icon: Icon }) => (
                                            <motion.button key={label} whileTap={{ scale: 0.93 }} onClick={() => toggleTaste(label)}
                                                className={`chip text-sm py-2.5 px-5 flex items-center gap-2 ${selectedTastes.includes(label) ? "chip-selected" : ""}`}>
                                                <Icon size={14} strokeWidth={1.5} /> {label}
                                            </motion.button>
                                        ))}
                                    </div>
                                </div>

                                {/* Generate */}
                                <motion.button whileTap={{ scale: 0.97 }} onClick={handleGenerate} disabled={selectedMeals.length === 0}
                                    className="btn-primary w-full py-4 text-base font-bold flex items-center justify-center gap-2.5 disabled:opacity-30 disabled:pointer-events-none">
                                    <Sparkles size={18} strokeWidth={1.5} /> Generate Meal Plan with AI
                                </motion.button>
                            </motion.div>
                        )}

                        {/* Generating Phase */}
                        {phase === "generating" && (
                            <motion.div key="generating" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                className="flex flex-col items-center justify-center py-20 space-y-8">
                                <div className="relative w-36 h-36">
                                    <motion.div animate={{ rotate: 360 }} transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                                        className="absolute inset-0 rounded-full"
                                        style={{
                                            border: "2px solid transparent",
                                            background: "conic-gradient(from 0deg, hsl(160,84%,39%), hsl(171,77%,50%), transparent 50%) border-box",
                                            WebkitMask: "linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0)",
                                            WebkitMaskComposite: "xor",
                                            maskComposite: "exclude",
                                        }} />
                                    <motion.div animate={{ scale: [1, 1.12, 1] }} transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
                                        className="absolute inset-5 rounded-full bg-primary/10 flex items-center justify-center border border-primary/15">
                                        <ScanSearch size={38} className="text-primary" strokeWidth={1.5} />
                                    </motion.div>
                                    <motion.div animate={{ opacity: [0.15, 0.5, 0.15] }} transition={{ duration: 2.5, repeat: Infinity }}
                                        className="absolute inset-0 rounded-full" style={{ boxShadow: "0 0 50px rgba(16,185,129,0.3)" }} />
                                </div>
                                <AnimatePresence mode="wait">
                                    <motion.p key={searchMsgIdx} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                                        className="text-muted-foreground text-sm font-medium">
                                        {searchingMessages[searchMsgIdx]}
                                    </motion.p>
                                </AnimatePresence>
                            </motion.div>
                        )}

                        {/* Plan Phase */}
                        {phase === "plan" && (
                            <motion.div key="plan" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="space-y-6">
                                {/* Tabs */}
                                <div className="flex gap-3">
                                    <motion.button whileTap={{ scale: 0.95 }} onClick={() => setTab("plan")}
                                        className={`chip text-sm py-2.5 px-5 flex items-center gap-2 ${tab === "plan" ? "chip-selected" : ""}`}>
                                        <CalendarDays size={16} strokeWidth={1.5} /> Plan View
                                    </motion.button>
                                    <motion.button whileTap={{ scale: 0.95 }} onClick={() => setTab("grocery")}
                                        className={`chip text-sm py-2.5 px-5 flex items-center gap-2 ${tab === "grocery" ? "chip-selected" : ""}`}>
                                        <ShoppingCart size={16} strokeWidth={1.5} /> Grocery List
                                    </motion.button>
                                </div>

                                {tab === "plan" ? (
                                    <>
                                        {/* Day selector */}
                                        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
                                            {days.map((d) => (
                                                <motion.button key={d} whileTap={{ scale: 0.95 }} onClick={() => setSelectedDay(d)}
                                                    className={`chip text-sm py-2.5 px-4 flex items-center gap-1.5 ${selectedDay === d ? "chip-selected" : ""}`}>
                                                    {d}
                                                </motion.button>
                                            ))}
                                        </div>

                                        {/* Meal cards */}
                                        <div className="space-y-4 lg:grid lg:grid-cols-3 lg:gap-5 lg:space-y-0">
                                            {dayMeals.map((meal, i) => {
                                                const key = `${selectedDay}-${i}`;
                                                const PeriodIcon = periodIcons[meal.period] || Sparkles;
                                                return (
                                                    <motion.div key={key} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                                                        transition={{ delay: i * 0.1 }} className="glass-card space-y-3 p-5 lg:p-6">
                                                        <div className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
                                                            <PeriodIcon size={16} strokeWidth={1.5} /> {meal.period}
                                                        </div>
                                                        <h3 className="text-base font-bold text-foreground">{meal.name}</h3>
                                                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                                            <span className="flex items-center gap-1"><Flame size={13} strokeWidth={1.5} /> {meal.cal} cal</span>
                                                            <span className="flex items-center gap-1"><Dumbbell size={13} strokeWidth={1.5} /> {meal.protein}g</span>
                                                            <span className="flex items-center gap-1"><Clock size={13} strokeWidth={1.5} /> {meal.time}</span>
                                                        </div>
                                                        <div className="flex gap-3 pt-1">
                                                            <motion.button whileTap={{ scale: 0.95 }} onClick={() => toggleCooked(key)}
                                                                className={`chip text-xs py-2 ${cooked[key] ? "chip-selected" : ""}`}>
                                                                {cooked[key] ? <><Check size={14} /> Cooked</> : "Mark Cooked"}
                                                            </motion.button>
                                                        </div>
                                                    </motion.div>
                                                );
                                            })}
                                        </div>

                                        {/* Daily summary */}
                                        <div className="glass-card-static bg-primary/[0.02] space-y-3 p-5">
                                            <div className="flex justify-between text-sm">
                                                <span className="text-muted-foreground font-medium">{selectedDay}</span>
                                                <span className="text-foreground font-bold">{dayTotal} cal · {dayProtein}g protein</span>
                                            </div>
                                            <div className="h-3 rounded-full bg-white/[0.03] overflow-hidden">
                                                <motion.div className="h-full bg-gradient-to-r from-primary to-teal-400 rounded-full"
                                                    initial={{ width: 0 }} animate={{ width: `${Math.min(dayTotal / 2000 * 100, 100)}%` }}
                                                    transition={{ duration: 1 }} />
                                            </div>
                                        </div>
                                    </>
                                ) : (
                                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 lg:grid lg:grid-cols-2 lg:gap-6 lg:space-y-0">
                                        <div className="glass-card-static space-y-3 p-5 lg:p-6">
                                            <h3 className="text-sm font-bold text-primary flex items-center gap-2"><Check size={16} />Already in Your Food Store</h3>
                                            <div className="flex flex-wrap gap-2">
                                                {groceryHave.length > 0 ? groceryHave.map((item, i) => (
                                                    <span key={i} className="chip text-sm chip-selected py-2">{item}</span>
                                                )) : (
                                                    <p className="text-sm text-muted-foreground">No matching items in your store</p>
                                                )}
                                            </div>
                                        </div>
                                        <div className="glass-card-static space-y-3 p-5 lg:p-6">
                                            <h3 className="text-sm font-bold text-foreground flex items-center gap-2"><ShoppingCart size={16} strokeWidth={1.5} /> Need to Buy</h3>
                                            {groceryNeed.length > 0 ? groceryNeed.map((item, i) => (
                                                <div key={i} className="flex justify-between text-sm py-2 border-b border-white/[0.03] last:border-0">
                                                    <span className="text-foreground">{item.name}</span>
                                                    <span className="text-muted-foreground font-medium">{item.qty}</span>
                                                </div>
                                            )) : (
                                                <p className="text-sm text-muted-foreground">You have everything you need!</p>
                                            )}
                                        </div>
                                        <div className="flex gap-3 lg:col-span-2">
                                            <motion.button whileTap={{ scale: 0.97 }} onClick={() => {
                                                const text = groceryNeed.map(i => `${i.name} — ${i.qty}`).join("\n");
                                                navigator.clipboard.writeText(text);
                                                toast.success("Grocery list copied!");
                                            }} className="btn-secondary flex-1 py-3.5 text-sm font-medium flex items-center justify-center gap-2">
                                                <Copy size={16} strokeWidth={1.5} />Copy
                                            </motion.button>
                                            <motion.button whileTap={{ scale: 0.97 }} className="btn-secondary flex-1 py-3.5 text-sm font-medium flex items-center justify-center gap-2">
                                                <Share2 size={16} strokeWidth={1.5} />Share
                                            </motion.button>
                                        </div>
                                    </motion.div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </motion.div>
            </div>
        </AppLayout>
    );
}