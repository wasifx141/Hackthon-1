"use client";
import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import {
    ChevronLeft, Edit, LogOut, Trash2, Download, Settings, Activity,
    Target, Dumbbell, Flame, BarChart3, UtensilsCrossed, CalendarDays,
    TrendingUp, Loader2
} from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const fadeUp = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" as const } } };

function getBmiCategory(bmi: number): string {
    if (bmi < 18.5) return "Underweight";
    if (bmi < 25) return "Normal";
    if (bmi < 30) return "Overweight";
    return "Obese";
}

type ProfileData = {
    name: string;
    age: number;
    gender: string;
    weight_kg: number;
    height_cm: number;
    diet: string;
    allergies: string[];
    cuisines: string[];
    health_goal: string;
    activity_level: string;
    daily_calories: number;
    daily_protein: number;
    daily_carbs: number;
    daily_fat: number;
    bmi: number;
    created_at: string;
};

export default function Profile() {
    const router = useRouter();
    const supabase = createClient();
    const [loading, setLoading] = useState(true);
    const [profile, setProfile] = useState<ProfileData | null>(null);
    const [email, setEmail] = useState("");
    const [totalMeals, setTotalMeals] = useState(0);
    const [units, setUnits] = useState<"metric" | "imperial">("metric");

    const fetchProfile = useCallback(async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) { router.push("/Sign-in"); return; }
            setEmail(user.email || "");

            const { data } = await supabase
                .from("profiles")
                .select("*")
                .eq("id", user.id)
                .single();

            if (data) setProfile(data);

            // Count total meals
            const { count } = await supabase
                .from("meals")
                .select("*", { count: "exact", head: true })
                .eq("user_id", user.id);

            setTotalMeals(count || 0);
        } catch {
            console.error("Failed to load profile");
        } finally {
            setLoading(false);
        }
    }, [supabase, router]);

    useEffect(() => { fetchProfile(); }, [fetchProfile]);

    const handleSignOut = async () => {
        await supabase.auth.signOut();
        router.push("/");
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

    const healthStats = [
        { label: "BMI", value: profile?.bmi?.toFixed(1) || "—", sub: profile?.bmi ? getBmiCategory(profile.bmi) : "—", icon: Activity, color: "text-accent" },
        { label: "Daily Target", value: profile?.daily_calories?.toLocaleString() || "—", sub: "calories", icon: Flame, color: "text-primary" },
        { label: "Goal", value: profile?.health_goal || "—", sub: "Health Goal", icon: Target, color: "text-primary" },
        { label: "Activity", value: profile?.activity_level || "—", sub: "Level", icon: Dumbbell, color: "text-teal-400" },
    ];

    const memberSince = profile?.created_at
        ? new Date(profile.created_at).toLocaleDateString("en-US", { month: "short", year: "numeric" })
        : "—";

    return (
        <AppLayout>
            <div className="px-5 py-6 lg:px-12 lg:py-10 max-w-4xl mx-auto">
                <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6">
                    <motion.div variants={fadeUp} className="flex items-center gap-3">
                        <button onClick={() => router.push("/dashboard")} className="btn-ghost p-2"><ChevronLeft size={22} /></button>
                        <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-2">
                            <div className="icon-box-sm"><Settings size={20} className="text-primary" strokeWidth={1.5} /></div>
                            Profile & Settings
                        </h1>
                    </motion.div>

                    {/* Avatar & Info */}
                    <motion.div variants={fadeUp} className="glass-card-static flex items-center gap-5 p-6 lg:p-8">
                        <div className="w-16 h-16 lg:w-20 lg:h-20 rounded-full bg-gradient-to-br from-primary to-teal-400 flex items-center justify-center text-2xl font-bold text-foreground shrink-0 shadow-lg shadow-primary/15">
                            {profile?.name?.[0]?.toUpperCase() || "U"}
                        </div>
                        <div className="flex-1 min-w-0">
                            <h2 className="text-lg lg:text-xl font-bold text-foreground">{profile?.name || "User"}</h2>
                            <p className="text-sm text-muted-foreground">{email}</p>
                            <p className="text-sm text-muted-foreground">Member since {memberSince}</p>
                        </div>
                        <button className="btn-ghost p-2"><Edit size={18} strokeWidth={1.5} /></button>
                    </motion.div>

                    {/* Health Stats */}
                    <motion.div variants={fadeUp} className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        {healthStats.map((s, i) => (
                            <div key={i} className="glass-card text-center space-y-2 p-4 lg:p-5">
                                <div className="icon-box-sm mx-auto">
                                    <s.icon size={18} className="text-primary" strokeWidth={1.5} />
                                </div>
                                <p className="text-xs text-muted-foreground font-medium">{s.label}</p>
                                <p className={`text-2xl font-bold font-display ${s.color}`}>{s.value}</p>
                                <p className="text-xs text-muted-foreground">{s.sub}</p>
                            </div>
                        ))}
                    </motion.div>

                    <div className="lg:grid lg:grid-cols-2 lg:gap-6 space-y-5 lg:space-y-0">
                        {/* Preferences */}
                        <motion.div variants={fadeUp} className="glass-card-static space-y-3 p-5 lg:p-6">
                            <h3 className="text-sm font-bold text-foreground uppercase tracking-wider">Preferences</h3>
                            {[
                                { label: "Diet", value: profile?.diet || "None" },
                                { label: "Allergies", value: profile?.allergies?.join(", ") || "None" },
                                { label: "Cuisines", value: profile?.cuisines?.join(", ") || "Any" },
                            ].map((p, i) => (
                                <div key={i} className="flex justify-between items-center py-2 border-b border-white/[0.03] last:border-0">
                                    <span className="text-sm text-muted-foreground">{p.label}</span>
                                    <div className="flex items-center gap-3">
                                        <span className="text-sm text-foreground font-medium">{p.value}</span>
                                    </div>
                                </div>
                            ))}
                        </motion.div>

                        {/* Journey */}
                        <motion.div variants={fadeUp} className="glass-card-static space-y-3 p-5 lg:p-6">
                            <h3 className="text-sm font-bold text-foreground uppercase tracking-wider flex items-center gap-2"><TrendingUp size={16} strokeWidth={1.5} /> Your Journey</h3>
                            {[
                                { label: "Total meals logged", value: totalMeals.toString(), icon: UtensilsCrossed },
                                { label: "Height", value: `${profile?.height_cm || 0} cm`, icon: BarChart3 },
                                { label: "Weight", value: `${profile?.weight_kg || 0} kg`, icon: Activity },
                                { label: "Age", value: `${profile?.age || 0} years`, icon: CalendarDays },
                            ].map((s, i) => (
                                <div key={i} className="flex justify-between items-center py-2 border-b border-white/[0.03] last:border-0">
                                    <span className="text-sm text-muted-foreground flex items-center gap-2"><s.icon size={14} strokeWidth={1.5} /> {s.label}</span>
                                    <span className="text-sm text-foreground font-semibold">{s.value}</span>
                                </div>
                            ))}
                        </motion.div>
                    </div>

                    {/* Settings */}
                    <motion.div variants={fadeUp} className="glass-card-static space-y-4 p-5">
                        <h3 className="text-sm font-bold text-foreground uppercase tracking-wider">Settings</h3>
                        <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Units</span>
                            <div className="flex gap-2">
                                {(["metric", "imperial"] as const).map(u => (
                                    <motion.button key={u} whileTap={{ scale: 0.95 }} onClick={() => setUnits(u)} className={`chip text-sm py-2 ${units === u ? "chip-selected" : ""}`}>
                                        {u === "metric" ? "Metric" : "Imperial"}
                                    </motion.button>
                                ))}
                            </div>
                        </div>
                    </motion.div>

                    {/* Actions */}
                    <motion.div variants={fadeUp} className="space-y-3">
                        <motion.button whileTap={{ scale: 0.98 }} className="btn-secondary w-full py-3.5 text-sm flex items-center justify-center gap-2 font-medium">
                            <Download size={18} strokeWidth={1.5} /> Export My Data
                        </motion.button>
                        <motion.button whileTap={{ scale: 0.98 }} className="btn-secondary w-full py-3.5 text-sm flex items-center justify-center gap-2 text-destructive border-destructive/15 font-medium">
                            <Trash2 size={18} strokeWidth={1.5} /> Delete Account
                        </motion.button>
                        <motion.button whileTap={{ scale: 0.98 }} onClick={handleSignOut} className="btn-secondary w-full py-3.5 text-sm flex items-center justify-center gap-2 font-medium">
                            <LogOut size={18} strokeWidth={1.5} /> Sign Out
                        </motion.button>
                    </motion.div>

                    <motion.div variants={fadeUp} className="text-center space-y-1 py-6">
                        <p className="text-sm text-muted-foreground/50">NutriAI v1.0</p>
                        <p className="text-sm text-muted-foreground/30">Made with care for Hackathon 2025</p>
                    </motion.div>
                </motion.div>
            </div>
        </AppLayout>
    );
}
