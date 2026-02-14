"use client";
import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
    Camera, Warehouse, Flame, CalendarDays, Plus, Star, BrainCircuit, ChevronRight,
    UtensilsCrossed, ScanLine, Clock, Sparkles, Dumbbell, Droplets, MessageSquare, Loader2,
    CheckCircle2
} from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import FeedbackModal from "@/components/FeedbackModal";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const fadeUp = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" as const } }
};

function CountUp({ target, duration = 1500 }: { target: number; duration?: number; }) {
    const [val, setVal] = useState(0);
    useEffect(() => {
        const start = Date.now();
        const step = () => {
            const p = Math.min((Date.now() - start) / duration, 1);
            setVal(Math.floor((1 - Math.pow(1 - p, 3)) * target));
            if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    }, [target, duration]);
    return <span className="stat-number">{val.toLocaleString()}</span>;
}

function AnimatedRing({ percent, size = 200 }: { percent: number; size?: number; }) {
    const strokeWidth = 12;
    const r = (size - strokeWidth) / 2;
    const circ = 2 * Math.PI * r;
    return (
        <svg width={size} height={size} className="transform -rotate-90">
            <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.03)" strokeWidth={strokeWidth} fill="none" />
            <motion.circle
                cx={size / 2} cy={size / 2} r={r} stroke="url(#ringGrad)" strokeWidth={strokeWidth} fill="none"
                strokeLinecap="round"
                initial={{ strokeDashoffset: circ }}
                animate={{ strokeDashoffset: circ * (1 - Math.min(percent, 1)) }}
                transition={{ duration: 1.8, ease: "easeOut" }}
                strokeDasharray={circ} />
            <defs>
                <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="hsl(160, 84%, 39%)" />
                    <stop offset="100%" stopColor="hsl(171, 77%, 50%)" />
                </linearGradient>
            </defs>
        </svg>
    );
}

function MacroBar({ label, icon: Icon, current, target, color }: { label: string; icon: React.ElementType; current: number; target: number; color: string; }) {
    const pct = Math.min(current / target * 100, 100);
    return (
        <div className="space-y-2">
            <div className="flex justify-between text-sm">
                <span className="text-muted-foreground flex items-center gap-1.5"><Icon size={14} strokeWidth={1.5} />{label}</span>
                <span className="text-foreground font-semibold">{current}g / {target}g</span>
            </div>
            <div className="h-3 rounded-full bg-white/[0.03] overflow-hidden">
                <motion.div
                    className={`h-full rounded-full ${color}`}
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 1.2, ease: "easeOut", delay: 0.3 }} />
            </div>
        </div>
    );
}

type Meal = {
    id: string;
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    logged_at: string;
    status: string;
    source: string;
};

type Profile = {
    name: string;
    daily_calories: number;
    daily_protein: number;
    daily_carbs: number;
    daily_fat: number;
};

const quickActions = [
    { icon: ScanLine, title: "Snap & Know", sub: "Scan any food instantly", to: "/Snap", gradient: "from-emerald-500/8 to-teal-500/8", glow: "group-hover:shadow-[0_0_40px_rgba(16,185,129,0.12)]" },
    { icon: Warehouse, title: "Food Store", sub: "Manage your ingredients", to: "/food-store", gradient: "from-teal-500/8 to-cyan-500/8", glow: "group-hover:shadow-[0_0_40px_rgba(45,212,191,0.12)]" },
    { icon: UtensilsCrossed, title: "Cook Now", sub: "AI-powered recipes", to: "/cook", gradient: "from-amber-500/8 to-orange-500/8", glow: "group-hover:shadow-[0_0_40px_rgba(245,158,11,0.12)]" },
    { icon: CalendarDays, title: "Meal Plan", sub: "Weekly nutrition plan", to: "/meal-plan", gradient: "from-purple-500/8 to-pink-500/8", glow: "group-hover:shadow-[0_0_40px_rgba(168,85,247,0.12)]" },
];

export default function Dashboard() {
    const router = useRouter();
    const supabase = createClient();
    const hour = new Date().getHours();
    const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

    const [loading, setLoading] = useState(true);
    const [profile, setProfile] = useState<Profile | null>(null);
    const [meals, setMeals] = useState<Meal[]>([]);
    const [feedbackOpen, setFeedbackOpen] = useState(false);
    const [feedbackMeal, setFeedbackMeal] = useState("");
    const [feedbackMealId, setFeedbackMealId] = useState<string | null>(null);

    const fetchData = useCallback(async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) { router.push("/Sign-in"); return; }

            // Fetch profile
            const { data: profileData } = await supabase
                .from("profiles")
                .select("name, daily_calories, daily_protein, daily_carbs, daily_fat")
                .eq("id", user.id)
                .single();

            if (profileData) setProfile(profileData);

            // Fetch today's meals
            const todayStart = new Date();
            todayStart.setHours(0, 0, 0, 0);

            const { data: mealsData } = await supabase
                .from("meals")
                .select("*")
                .eq("user_id", user.id)
                .gte("logged_at", todayStart.toISOString())
                .order("logged_at", { ascending: true });

            if (mealsData) setMeals(mealsData);
        } catch {
            console.error("Failed to fetch dashboard data");
        } finally {
            setLoading(false);
        }
    }, [supabase, router]);

    useEffect(() => { fetchData(); }, [fetchData]);

    // Only count EATEN and REVIEWED meals for calorie/macro totals (not planned)
    const eatenMeals = meals.filter(m => m.status === "eaten" || m.status === "reviewed");
    const consumed = eatenMeals.reduce((sum, m) => sum + (m.calories || 0), 0);
    const proteinConsumed = Math.round(eatenMeals.reduce((sum, m) => sum + (m.protein || 0), 0));
    const carbsConsumed = Math.round(eatenMeals.reduce((sum, m) => sum + (m.carbs || 0), 0));
    const fatConsumed = Math.round(eatenMeals.reduce((sum, m) => sum + (m.fat || 0), 0));

    const dailyCal = profile?.daily_calories || 2000;
    const remaining = Math.max(dailyCal - consumed, 0);

    const openFeedback = (name: string, id: string) => {
        setFeedbackMeal(name);
        setFeedbackMealId(id);
        setFeedbackOpen(true);
    };

    const handleMarkEaten = async (mealId: string, mealName: string) => {
        try {
            const res = await fetch("/api/meals", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: mealId, status: "eaten" }),
            });
            if (res.ok) {
                toast.success(`${mealName} marked as eaten!`);
                await fetchData();
                // Open feedback after a short delay
                setTimeout(() => openFeedback(mealName, mealId), 600);
            }
        } catch {
            toast.error("Failed to update meal");
        }
    };

    if (loading) {
        return (
            <AppLayout>
                <div className="min-h-[60vh] flex items-center justify-center">
                    <Loader2 size={32} className="animate-spin text-primary" />
                </div>
            </AppLayout>
        );
    }

    return (
        <AppLayout>
            <div className="px-5 py-6 lg:px-12 lg:py-10 max-w-6xl mx-auto">
                <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-7 lg:space-y-10">
                    {/* Greeting */}
                    <motion.div variants={fadeUp} className="flex items-center justify-between">
                        <div>
                            <h1 className="text-2xl lg:text-3xl font-display font-bold text-foreground tracking-tight">
                                {greeting}, {profile?.name?.split(" ")[0] || "there"}
                            </h1>
                            <p className="text-sm text-muted-foreground mt-1">Let&apos;s check your nutrition today</p>
                        </div>
                        <Link href="/profile" className="w-12 h-12 lg:w-14 lg:h-14 rounded-full bg-gradient-to-br from-primary to-teal-400 flex items-center justify-center text-base font-bold text-foreground shadow-lg shadow-primary/20">
                            {profile?.name?.[0]?.toUpperCase() || "U"}
                        </Link>
                    </motion.div>

                    {/* Progress */}
                    <motion.div variants={fadeUp} className="glass-card-static p-6 lg:p-8">
                        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-5">Today&apos;s Progress</h2>
                        <div className="lg:flex lg:items-center lg:gap-10">
                            <div className="flex flex-col items-center lg:shrink-0">
                                <div className="relative">
                                    <AnimatedRing percent={consumed / dailyCal} />
                                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                                        <span className="text-4xl lg:text-5xl font-bold text-foreground stat-number"><CountUp target={consumed} /></span>
                                        <span className="text-sm text-muted-foreground mt-1">/ {dailyCal.toLocaleString()} cal</span>
                                    </div>
                                </div>
                                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} className="text-base text-primary font-semibold mt-4">
                                    {remaining.toLocaleString()} remaining
                                </motion.p>
                            </div>
                            <div className="flex-1 space-y-4 mt-6 lg:mt-0">
                                <MacroBar label="Protein" icon={Dumbbell} current={proteinConsumed} target={profile?.daily_protein || 150} color="bg-primary" />
                                <MacroBar label="Carbs" icon={Sparkles} current={carbsConsumed} target={profile?.daily_carbs || 200} color="bg-teal-400" />
                                <MacroBar label="Fat" icon={Droplets} current={fatConsumed} target={profile?.daily_fat || 67} color="bg-cyan-400" />
                            </div>
                        </div>
                    </motion.div>

                    {/* Today's Meals */}
                    <motion.div variants={fadeUp} className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-display font-semibold text-foreground">Today&apos;s Meals</h2>
                            <button onClick={() => router.push("/cook")} className="btn-ghost text-sm flex items-center gap-1.5"><Plus size={16} /> Add</button>
                        </div>

                        {meals.length === 0 ? (
                            <div className="glass-card-static p-8 text-center space-y-3">
                                <UtensilsCrossed size={36} className="text-muted-foreground mx-auto" strokeWidth={1} />
                                <p className="text-sm text-muted-foreground">No meals logged today</p>
                                <div className="flex gap-3 justify-center">
                                    <motion.button whileTap={{ scale: 0.97 }} onClick={() => router.push("/cook")}
                                        className="btn-primary px-5 py-2.5 text-sm font-bold flex items-center gap-2">
                                        <UtensilsCrossed size={16} /> Cook
                                    </motion.button>
                                    <motion.button whileTap={{ scale: 0.97 }} onClick={() => router.push("/Snap")}
                                        className="btn-secondary px-5 py-2.5 text-sm font-medium flex items-center gap-2">
                                        <Camera size={16} /> Snap
                                    </motion.button>
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {meals.map((m, i) => {
                                    const time = new Date(m.logged_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
                                    const isPlanned = m.status === "planned";
                                    const isEaten = m.status === "eaten";
                                    const hasReview = m.status === "reviewed";
                                    return (
                                        <motion.div
                                            key={m.id}
                                            initial={{ opacity: 0, y: 12 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: 0.2 + i * 0.08, duration: 0.4 }}
                                            className={`glass-card py-4 px-5 ${isPlanned ? "border-dashed border-border/50" : ""}`}
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className={`icon-box-sm ${isPlanned ? "opacity-50" : ""}`}>
                                                    <UtensilsCrossed size={20} className="text-primary" strokeWidth={1.5} />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-semibold text-foreground truncate">{m.name}</p>
                                                    <p className="text-xs text-muted-foreground mt-0.5">
                                                        {time} · {m.calories} cal · {m.protein}g protein
                                                        {isPlanned && " · Planned"}
                                                    </p>
                                                </div>
                                                {/* Action buttons based on status */}
                                                {isPlanned && (
                                                    <motion.button
                                                        whileTap={{ scale: 0.9 }}
                                                        onClick={() => handleMarkEaten(m.id, m.name)}
                                                        className="flex items-center gap-1.5 text-xs font-bold py-2 px-3.5 rounded-full bg-primary/15 border border-primary/25 text-primary hover:bg-primary/25 transition-colors"
                                                    >
                                                        <CheckCircle2 size={14} strokeWidth={2} /> Ate It
                                                    </motion.button>
                                                )}
                                                {isEaten && (
                                                    <motion.button
                                                        whileTap={{ scale: 0.9 }}
                                                        onClick={() => openFeedback(m.name, m.id)}
                                                        className="chip text-xs py-2 px-3 flex items-center gap-1"
                                                    >
                                                        <MessageSquare size={12} /> Feedback
                                                    </motion.button>
                                                )}
                                                {hasReview && (
                                                    <div className="flex gap-0.5">
                                                        {Array.from({ length: 5 }).map((_, j) => (
                                                            <Star key={j} size={12} className="fill-amber-400 text-amber-400" />
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </motion.div>
                                    );
                                })}
                            </div>
                        )}
                    </motion.div>

                    {/* Quick Actions */}
                    <motion.div variants={fadeUp} className="space-y-4">
                        <h2 className="text-lg font-display font-semibold text-foreground">Quick Actions</h2>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                            {quickActions.map((a, i) => (
                                <motion.button
                                    key={i}
                                    whileHover={{ scale: 1.03, y: -3 }}
                                    whileTap={{ scale: 0.97 }}
                                    onClick={() => router.push(a.to)}
                                    className={`group glass-card text-left bg-gradient-to-br ${a.gradient} space-y-3 p-5 lg:p-6 ${a.glow} transition-shadow duration-500`}
                                >
                                    <div className="icon-box">
                                        <a.icon size={22} className="text-primary" strokeWidth={1.5} />
                                    </div>
                                    <p className="text-base font-bold text-foreground">{a.title}</p>
                                    <p className="text-xs text-muted-foreground leading-relaxed">{a.sub}</p>
                                </motion.button>
                            ))}
                        </div>
                    </motion.div>

                </motion.div>
            </div>

            <FeedbackModal
                isOpen={feedbackOpen}
                onClose={() => { setFeedbackOpen(false); fetchData(); }}
                mealName={feedbackMeal}
                mealId={feedbackMealId}
            />
        </AppLayout>
    );
}