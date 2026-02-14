"use client";
import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import {
    ChevronLeft, ChevronRight, BrainCircuit, Share2, Target, Trophy,
    AlertTriangle, Flame, Dumbbell, TrendingUp, CalendarDays, CheckCircle2,
    Droplets, Wheat, Beef, Apple, BarChart3, Zap, ArrowUpRight, ArrowDownRight,
    Loader2
} from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import { toast } from "sonner";

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const fadeUp = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" as const } } };

// ── Radial Ring SVG ──
function RadialRing({ pct, size = 120, stroke = 8, delay = 0, label, value }: {
    pct: number; size?: number; stroke?: number; delay?: number; label: string; value: string;
}) {
    const r = (size - stroke) / 2;
    const circ = 2 * Math.PI * r;
    return (
        <div className="flex flex-col items-center gap-2">
            <div className="relative" style={{ width: size, height: size }}>
                <svg width={size} height={size} className="-rotate-90">
                    <circle cx={size / 2} cy={size / 2} r={r} fill="none"
                        stroke="rgba(255,255,255,0.04)" strokeWidth={stroke} />
                    <motion.circle
                        cx={size / 2} cy={size / 2} r={r} fill="none"
                        stroke="url(#ringGrad)" strokeWidth={stroke} strokeLinecap="round"
                        strokeDasharray={circ}
                        initial={{ strokeDashoffset: circ }}
                        animate={{ strokeDashoffset: circ - (circ * Math.min(pct, 100)) / 100 }}
                        transition={{ duration: 1.2, ease: "easeOut", delay }}
                    />
                    <defs>
                        <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="hsl(160,84%,39%)" />
                            <stop offset="100%" stopColor="hsl(171,77%,50%)" />
                        </linearGradient>
                    </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-bold text-foreground stat-number">{value}</span>
                </div>
            </div>
            <span className="text-xs text-muted-foreground font-medium">{label}</span>
        </div>
    );
}

// ── Stat Mini Card ──
function StatCard({ icon: Icon, label, value, sub, trend }: {
    icon: React.ElementType; label: string; value: string; sub: string; trend?: "up" | "down";
}) {
    return (
        <div className="glass-card-static p-4 lg:p-5 space-y-2">
            <div className="flex items-center justify-between">
                <div className="icon-box-sm">
                    <Icon size={16} className="text-primary" strokeWidth={1.5} />
                </div>
                {trend && (
                    <span className={`text-xs font-semibold flex items-center gap-0.5 ${trend === "up" ? "text-primary" : "text-accent"}`}>
                        {trend === "up" ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                        {sub}
                    </span>
                )}
            </div>
            <p className="text-2xl font-bold text-foreground stat-number">{value}</p>
            <p className="text-xs text-muted-foreground font-medium">{label}</p>
        </div>
    );
}

// Types
interface DayCal { day: string; cal: number; }
interface MacroAvg { label: string; avg: number; target: number; unit: string; }
interface Insight { text: string; type: "positive" | "warning" | "tip"; }
interface DayConsistency { day: string; mealsLogged: number; mealsTarget: number; }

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

const macroIcons: Record<string, React.ElementType> = {
    Protein: Beef,
    Carbs: Wheat,
    Fat: Droplets,
    Fiber: Apple,
};

export default function NutrientsReport() {
    const router = useRouter();
    const [weekOffset, setWeekOffset] = useState(0);
    const [report, setReport] = useState<WeeklyReport | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchReport = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch(`/api/nutrients-report?offset=${weekOffset}`);
            if (res.ok) {
                const data = await res.json();
                setReport(data);
            }
        } catch {
            console.error("Failed to fetch report");
        } finally {
            setLoading(false);
        }
    }, [weekOffset]);

    useEffect(() => { fetchReport(); }, [fetchReport]);

    const maxCal = report ? Math.max(...report.dailyCals.map(d => d.cal), report.targetCalories + 200) : 2400;

    if (loading) {
        return (
            <AppLayout>
                <div className="min-h-[60vh] flex items-center justify-center">
                    <Loader2 size={32} className="animate-spin text-primary" />
                </div>
            </AppLayout>
        );
    }

    if (!report) {
        return (
            <AppLayout>
                <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-5">
                    <BarChart3 size={48} className="text-muted-foreground" strokeWidth={1} />
                    <p className="text-muted-foreground text-sm">Failed to load report</p>
                    <button onClick={fetchReport} className="btn-primary px-6 py-2.5 text-sm">Retry</button>
                </div>
            </AppLayout>
        );
    }

    const avgProtein = report.macros.find(m => m.label === "Protein");
    const avgCarbs = report.macros.find(m => m.label === "Carbs");
    const avgFat = report.macros.find(m => m.label === "Fat");
    const mealsPercent = Math.round((report.totalMealsLogged / report.totalMealsTarget) * 100);

    return (
        <AppLayout>
            <div className="px-5 py-6 lg:px-12 lg:py-10 max-w-5xl mx-auto">
                <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6 lg:space-y-8">

                    {/* Header */}
                    <motion.div variants={fadeUp} className="flex items-center gap-3">
                        <button onClick={() => router.push("/dashboard")} className="btn-ghost p-2"><ChevronLeft size={22} /></button>
                        <div className="flex-1">
                            <h1 className="text-2xl lg:text-3xl font-display font-bold text-foreground flex items-center gap-2">
                                <div className="icon-box-sm"><BarChart3 size={20} className="text-primary" strokeWidth={1.5} /></div>
                                Weekly Report
                            </h1>
                            <p className="text-muted-foreground text-sm mt-1 ml-[52px]">Your nutrition overview</p>
                        </div>
                    </motion.div>

                    {/* Week Selector */}
                    <motion.div variants={fadeUp} className="flex items-center justify-center gap-5">
                        <button onClick={() => setWeekOffset(weekOffset + 1)} className="btn-ghost p-2"><ChevronLeft size={18} /></button>
                        <span className="text-sm text-muted-foreground font-medium min-w-[200px] text-center">{report.weekRange}</span>
                        <button onClick={() => setWeekOffset(Math.max(0, weekOffset - 1))} disabled={weekOffset === 0} className="btn-ghost p-2 disabled:opacity-30"><ChevronRight size={18} /></button>
                    </motion.div>

                    {/* ── Score + Radial Rings ── */}
                    <motion.div variants={fadeUp} className="glass-card-static p-6 lg:p-8">
                        <div className="flex flex-col items-center gap-6">
                            {/* Grade */}
                            <div className="text-center space-y-1">
                                <motion.span
                                    initial={{ scale: 0, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    transition={{ type: "spring", stiffness: 180, damping: 14, delay: 0.3 }}
                                    className="text-6xl lg:text-7xl font-display font-bold gradient-text inline-block"
                                    style={{ filter: "drop-shadow(0 0 24px rgba(16,185,129,0.25))" }}
                                >
                                    {report.grade}
                                </motion.span>
                                {report.gradeChange && (
                                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }}
                                        className="text-sm text-primary font-semibold flex items-center justify-center gap-1.5">
                                        <TrendingUp size={15} strokeWidth={1.5} /> {report.gradeChange}
                                    </motion.p>
                                )}
                            </div>

                            {/* Rings */}
                            <div className="flex items-center justify-center gap-6 lg:gap-10 flex-wrap">
                                <RadialRing pct={(report.avgCalories / report.targetCalories) * 100} label="Calories" value={`${report.avgCalories}`} delay={0.3} />
                                {avgProtein && <RadialRing pct={(avgProtein.avg / avgProtein.target) * 100} label="Protein" value={`${avgProtein.avg}g`} delay={0.45} />}
                                {avgCarbs && <RadialRing pct={(avgCarbs.avg / avgCarbs.target) * 100} label="Carbs" value={`${avgCarbs.avg}g`} delay={0.6} />}
                                {avgFat && <RadialRing pct={(avgFat.avg / avgFat.target) * 100} label="Fat" value={`${avgFat.avg}g`} delay={0.75} />}
                            </div>
                        </div>
                    </motion.div>

                    {/* ── Quick Stats ── */}
                    <motion.div variants={fadeUp} className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        <StatCard icon={Flame} label="Avg Calories" value={`${report.avgCalories}`} sub="" />
                        <StatCard icon={Dumbbell} label="Avg Protein" value={`${avgProtein?.avg || 0}g`} sub="" />
                        <StatCard icon={Zap} label="Best Streak" value={`${report.bestStreak} days`} sub="" />
                        <StatCard icon={Trophy} label="Meals Logged" value={`${report.totalMealsLogged}/${report.totalMealsTarget}`} sub={`${mealsPercent}%`} trend={mealsPercent >= 70 ? "up" : "down"} />
                    </motion.div>

                    {/* ── Calorie Chart ── */}
                    <motion.div variants={fadeUp} className="glass-card-static p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                                <TrendingUp size={16} className="text-primary" strokeWidth={1.5} />
                                Daily Calories
                            </h3>
                            <span className="text-xs text-muted-foreground font-medium">Target: {report.targetCalories}/day</span>
                        </div>
                        <div className="flex items-end gap-2 h-40 relative pt-6">
                            {/* Target line */}
                            <div className="absolute left-0 right-0 border-t border-dashed border-primary/25"
                                style={{ bottom: `${(report.targetCalories / maxCal) * 100}%` }}>
                                <span className="text-[10px] text-primary/60 absolute -top-3.5 right-0">{report.targetCalories}</span>
                            </div>
                            {report.dailyCals.map((d, i) => {
                                const over = d.cal > report.targetCalories;
                                return (
                                    <motion.div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                                        <motion.div
                                            className={`w-full rounded-xl ${over
                                                ? "bg-gradient-to-t from-accent/60 to-accent"
                                                : "bg-gradient-to-t from-primary/50 to-primary"}`}
                                            initial={{ height: 0 }}
                                            animate={{ height: `${d.cal > 0 ? (d.cal / maxCal) * 150 : 4}px` }}
                                            transition={{ duration: 0.7, delay: 0.3 + i * 0.08, ease: "easeOut" }}
                                            style={{ minHeight: 4 }}
                                        />
                                        <span className="text-[11px] text-muted-foreground font-medium">{d.day}</span>
                                    </motion.div>
                                );
                            })}
                        </div>
                    </motion.div>

                    {/* ── Macro Breakdown ── */}
                    <motion.div variants={fadeUp} className="glass-card-static p-6 space-y-5">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <Dumbbell size={16} className="text-primary" strokeWidth={1.5} />
                            Macro Breakdown
                        </h3>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {report.macros.map((m, i) => {
                                const pct = m.target > 0 ? Math.round((m.avg / m.target) * 100) : 0;
                                const Icon = macroIcons[m.label] || Droplets;
                                return (
                                    <div key={i} className="flex items-center gap-4 p-3 rounded-2xl" style={{ background: "rgba(255,255,255,0.02)" }}>
                                        <div className="icon-box-sm shrink-0">
                                            <Icon size={16} className="text-primary" strokeWidth={1.5} />
                                        </div>
                                        <div className="flex-1 space-y-1.5">
                                            <div className="flex justify-between text-sm">
                                                <span className="text-foreground font-semibold">{m.label}</span>
                                                <span className="text-muted-foreground font-medium">{m.avg}{m.unit} / {m.target}{m.unit}</span>
                                            </div>
                                            <div className="h-2.5 rounded-full bg-white/[0.04] overflow-hidden">
                                                <motion.div
                                                    className="h-full rounded-full bg-gradient-to-r from-primary to-secondary"
                                                    initial={{ width: 0 }}
                                                    animate={{ width: `${Math.min(pct, 100)}%` }}
                                                    transition={{ duration: 1, ease: "easeOut", delay: 0.3 + i * 0.12 }}
                                                />
                                            </div>
                                        </div>
                                        <span className="text-sm font-bold text-primary stat-number w-12 text-right">{pct}%</span>
                                    </div>
                                );
                            })}
                        </div>
                    </motion.div>

                    {/* ── Consistency Grid ── */}
                    <motion.div variants={fadeUp} className="glass-card-static p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                                <CalendarDays size={16} className="text-primary" strokeWidth={1.5} />
                                Meal Consistency
                            </h3>
                            <span className="chip text-xs py-1.5 px-3 chip-selected">
                                {report.totalMealsLogged}/{report.totalMealsTarget} · {mealsPercent}%
                            </span>
                        </div>
                        <div className="grid grid-cols-7 gap-2.5">
                            {report.consistency.map((d, i) => (
                                <div key={i} className="text-center space-y-2">
                                    <p className="text-[11px] text-muted-foreground font-medium">{d.day}</p>
                                    <motion.div
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        transition={{ delay: 0.4 + i * 0.06 }}
                                        className={`aspect-square rounded-xl flex items-center justify-center text-xs font-bold ${d.mealsLogged >= d.mealsTarget
                                                ? "bg-primary/20 text-primary border border-primary/20"
                                                : d.mealsLogged > 0
                                                    ? "bg-accent/10 text-accent border border-accent/15"
                                                    : "bg-white/5 text-muted-foreground border border-border"
                                            }`}
                                    >
                                        {d.mealsLogged}/{d.mealsTarget}
                                    </motion.div>
                                </div>
                            ))}
                        </div>
                        {report.bestStreak > 0 && (
                            <p className="text-sm text-primary font-semibold flex items-center gap-1.5 pt-1">
                                <Flame size={16} strokeWidth={1.5} /> Best streak: {report.bestStreak} days straight!
                            </p>
                        )}
                    </motion.div>

                    {/* ── AI Insights ── */}
                    <motion.div variants={fadeUp} className="glass-card-static p-6 space-y-4">
                        <div className="flex items-center gap-2.5">
                            <div className="icon-box-sm" style={{ background: "rgba(16,185,129,0.1)", borderColor: "rgba(16,185,129,0.2)" }}>
                                <BrainCircuit size={18} className="text-primary" strokeWidth={1.5} />
                            </div>
                            <h3 className="text-sm font-bold text-foreground">AI Insights</h3>
                        </div>
                        <div className="space-y-2.5">
                            {report.insights.map((item, i) => (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 0.6 + i * 0.1 }}
                                    className="flex items-start gap-3 p-3 rounded-2xl"
                                    style={{ background: "rgba(255,255,255,0.02)" }}
                                >
                                    {item.type === "positive" && <CheckCircle2 size={16} className="text-primary shrink-0 mt-0.5" strokeWidth={1.5} />}
                                    {item.type === "warning" && <AlertTriangle size={16} className="text-accent shrink-0 mt-0.5" strokeWidth={1.5} />}
                                    {item.type === "tip" && <Target size={16} className="text-secondary shrink-0 mt-0.5" strokeWidth={1.5} />}
                                    <p className="text-sm text-muted-foreground leading-relaxed">{item.text}</p>
                                </motion.div>
                            ))}
                        </div>
                    </motion.div>

                    {/* ── Actions ── */}
                    <motion.div variants={fadeUp} className="flex gap-3">
                        <motion.button whileTap={{ scale: 0.97 }}
                            onClick={() => {
                                if (!report) return;
                                const text = `Weekly Report: ${report.weekRange}\nGrade: ${report.grade}\nAvg Calories: ${report.avgCalories}/day\nProtein: ${avgProtein?.avg || 0}g | Carbs: ${avgCarbs?.avg || 0}g | Fat: ${avgFat?.avg || 0}g\nMeals Logged: ${report.totalMealsLogged}/${report.totalMealsTarget} (${mealsPercent}%)`;
                                navigator.clipboard.writeText(text);
                                toast.success("Report copied!");
                            }}
                            className="btn-secondary flex-1 py-3.5 text-sm font-medium flex items-center justify-center gap-2">
                            <Share2 size={18} strokeWidth={1.5} /> Share Report
                        </motion.button>
                        <motion.button whileTap={{ scale: 0.97 }} onClick={() => router.push("/meal-plan")}
                            className="btn-primary flex-1 py-3.5 text-sm font-bold flex items-center justify-center gap-2">
                            <Target size={18} strokeWidth={1.5} /> Plan Next Week
                        </motion.button>
                    </motion.div>

                </motion.div>
            </div>
        </AppLayout>
    );
}
