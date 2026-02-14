"use client";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Camera, Upload, Check, ChevronLeft, RotateCcw, ShieldCheck,
    AlertTriangle, Lightbulb, BrainCircuit, Flame, Dumbbell,
    Droplets, Leaf, ScanLine, BarChart3, Sparkles, Loader2
} from "lucide-react";
import { useRouter } from "next/navigation";
import AppLayout from "@/components/layout/AppLayout";
import FeedbackModal from "@/components/FeedbackModal";
import { toast } from "sonner";

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const fadeUp = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" as const } } };

const loadingMessages = [
    { icon: ScanLine, text: "Identifying your food..." },
    { icon: BarChart3, text: "Calculating nutrition..." },
    { icon: BrainCircuit, text: "Checking your health profile..." },
    { icon: Sparkles, text: "Almost ready..." },
];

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
    imageUrl?: string;
}

function CountUp({ target }: { target: number }) {
    const [val, setVal] = useState(0);
    useEffect(() => {
        const start = Date.now();
        const step = () => {
            const p = Math.min((Date.now() - start) / 1500, 1);
            setVal(Math.floor((1 - Math.pow(1 - p, 3)) * target));
            if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    }, [target]);
    return <span className="stat-number">{val}</span>;
}

export default function Snap() {
    const router = useRouter();
    const [phase, setPhase] = useState<"upload" | "loading" | "results">("upload");
    const [loadingIdx, setLoadingIdx] = useState(0);
    const [showFeedback, setShowFeedback] = useState(false);
    const [added, setAdded] = useState(false);
    const [result, setResult] = useState<SnapResult | null>(null);
    const [savedMealId, setSavedMealId] = useState<string | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const cameraInputRef = useRef<HTMLInputElement>(null);

    // Loading message animation
    useEffect(() => {
        if (phase !== "loading") return;
        const interval = setInterval(() => {
            setLoadingIdx((prev) => (prev + 1) % loadingMessages.length);
        }, 2000);
        return () => clearInterval(interval);
    }, [phase]);

    const analyzeImage = async (file: File) => {
        setPhase("loading");
        setLoadingIdx(0);

        try {
            const reader = new FileReader();
            reader.onload = async () => {
                const base64 = reader.result as string;
                setImagePreview(base64);

                const res = await fetch("/api/snap/analyze", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ imageBase64: base64 }),
                });

                if (res.ok) {
                    const data = await res.json();
                    setResult(data);
                    setPhase("results");
                } else {
                    toast.error("Analysis failed. Try a clearer photo.");
                    setPhase("upload");
                }
            };
            reader.readAsDataURL(file);
        } catch {
            toast.error("Something went wrong. Please try again.");
            setPhase("upload");
        }
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) analyzeImage(file);
    };

    const handleAdd = async () => {
        if (!result) return;
        setAdded(true);
        try {
            const res = await fetch("/api/meals", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: result.name,
                    calories: result.calories,
                    protein: result.protein,
                    carbs: result.carbs,
                    fat: result.fat,
                    fiber: result.fiber,
                    source: "snap",
                    image_url: result.imageUrl || null,
                }),
            });

            if (res.ok) {
                const meal = await res.json();
                setSavedMealId(meal.id);
                toast.success("Meal logged!");
                setTimeout(() => setShowFeedback(true), 800);
            } else {
                toast.error("Failed to log meal");
                setAdded(false);
            }
        } catch {
            toast.error("Failed to log meal");
            setAdded(false);
        }
    };

    const resetScan = () => {
        setPhase("upload");
        setResult(null);
        setAdded(false);
        setImagePreview(null);
        setSavedMealId(null);
    };

    return (
        <AppLayout>
            <div className="px-5 py-6 lg:px-12 lg:py-10 max-w-3xl mx-auto">
                <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6">
                    <motion.div variants={fadeUp} className="flex items-center gap-3">
                        <button onClick={() => router.push("/dashboard")} className="btn-ghost p-2"><ChevronLeft size={22} /></button>
                        <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-2">
                            <div className="icon-box-sm"><ScanLine size={20} className="text-primary" strokeWidth={1.5} /></div>
                            Snap & Know
                        </h1>
                    </motion.div>

                    <AnimatePresence mode="wait">
                        {/* ── Upload Phase ── */}
                        {phase === "upload" && (
                            <motion.div key="upload" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
                                <motion.div
                                    variants={fadeUp}
                                    whileTap={{ scale: 0.98 }}
                                    className="glass-card-static border-2 border-dashed border-primary/15 flex flex-col items-center justify-center py-20 cursor-pointer active:bg-primary/[0.02] transition-colors"
                                    onClick={() => fileInputRef.current?.click()}
                                >
                                    <div className="icon-box-lg mb-5">
                                        <Camera size={32} className="text-primary" strokeWidth={1.5} />
                                    </div>
                                    <p className="text-foreground font-semibold text-base mb-1">Take a photo or upload</p>
                                    <p className="text-sm text-muted-foreground">Tap to scan food instantly</p>
                                </motion.div>

                                <div className="flex gap-3">
                                    <motion.button whileTap={{ scale: 0.97 }}
                                        onClick={() => cameraInputRef.current?.click()}
                                        className="btn-primary flex-1 py-4 text-base font-semibold flex items-center justify-center gap-2">
                                        <Camera size={20} strokeWidth={1.5} /> Take Photo
                                    </motion.button>
                                    <motion.button whileTap={{ scale: 0.97 }}
                                        onClick={() => fileInputRef.current?.click()}
                                        className="btn-secondary flex-1 py-4 text-base font-medium flex items-center justify-center gap-2">
                                        <Upload size={20} strokeWidth={1.5} /> Upload
                                    </motion.button>
                                </div>

                                {/* Hidden file inputs */}
                                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />
                                <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileSelect} />
                            </motion.div>
                        )}

                        {/* ── Loading Phase ── */}
                        {phase === "loading" && (
                            <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-8 text-center py-16">
                                <div className="relative w-48 h-48 mx-auto rounded-2xl overflow-hidden glass-card-static flex items-center justify-center">
                                    {imagePreview ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img src={imagePreview} alt="Scanning" className="w-full h-full object-cover opacity-50" />
                                    ) : (
                                        <ScanLine size={64} className="text-muted-foreground/20" strokeWidth={1} />
                                    )}
                                    <div className="absolute inset-0 border-2 border-primary/30 rounded-2xl animate-pulse" />
                                    <div className="absolute left-0 right-0 h-0.5 bg-primary/80 animate-scan" />
                                </div>
                                <AnimatePresence mode="wait">
                                    <motion.div key={loadingIdx} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                                        className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                                        {(() => { const Ic = loadingMessages[loadingIdx].icon; return <Ic size={16} className="text-primary" strokeWidth={1.5} />; })()}
                                        {loadingMessages[loadingIdx].text}
                                    </motion.div>
                                </AnimatePresence>
                            </motion.div>
                        )}

                        {/* ── Results Phase ── */}
                        {phase === "results" && result && (
                            <motion.div key="results" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
                                <div className="glass-card-static space-y-5 p-6 lg:p-8">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h2 className="text-xl font-bold text-foreground">{result.name}</h2>
                                            <p className="text-sm text-muted-foreground mt-0.5">Confidence: {result.confidence}%</p>
                                        </div>
                                        <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-base font-bold text-primary border border-primary/15">
                                            {result.healthScore}/10
                                        </div>
                                    </div>
                                    <div className="text-center py-3">
                                        <p className="text-5xl font-bold text-foreground font-display"><CountUp target={result.calories} /></p>
                                        <p className="text-sm text-muted-foreground mt-1">calories</p>
                                    </div>
                                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                                        {[
                                            { label: "Protein", value: `${result.protein}g`, icon: Dumbbell },
                                            { label: "Carbs", value: `${result.carbs}g`, icon: Flame },
                                            { label: "Fat", value: `${result.fat}g`, icon: Droplets },
                                            { label: "Fiber", value: `${result.fiber}g`, icon: Leaf },
                                        ].map((m, i) => (
                                            <div key={i} className="glass-card-static text-center py-4">
                                                <div className="icon-box-sm mx-auto mb-1.5">
                                                    <m.icon size={16} className="text-primary" strokeWidth={1.5} />
                                                </div>
                                                <p className="text-xs text-muted-foreground">{m.label}</p>
                                                <p className="text-xl font-bold text-foreground mt-0.5">{m.value}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Allergen Check */}
                                {result.allergenWarnings.length === 0 ? (
                                    <div className="glass-card-static bg-primary/[0.03] border-primary/10 text-sm text-foreground flex items-center gap-3 p-4">
                                        <ShieldCheck size={20} className="text-primary shrink-0" strokeWidth={1.5} /> Allergen Check: Safe — no allergens detected
                                    </div>
                                ) : (
                                    <div className="glass-card-static bg-destructive/5 border-destructive/15 text-sm text-foreground flex items-start gap-3 p-4">
                                        <AlertTriangle size={20} className="text-destructive shrink-0 mt-0.5" strokeWidth={1.5} />
                                        <div>
                                            <span className="font-bold text-destructive">⚠ Allergen Warning:</span>
                                            <ul className="mt-1 space-y-0.5 text-muted-foreground">
                                                {result.allergenWarnings.map((w, i) => (
                                                    <li key={i}>• {w}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                )}

                                {/* Health Note */}
                                {result.healthNote && (
                                    <div className="glass-card-static bg-accent/[0.03] border-accent/10 text-sm text-foreground flex items-center gap-3 p-4">
                                        <AlertTriangle size={20} className="text-accent shrink-0" strokeWidth={1.5} />
                                        {result.healthNote}
                                    </div>
                                )}

                                {/* Suggestion */}
                                {result.suggestion && (
                                    <div className="glass-card-static bg-primary/[0.02] text-sm p-4 flex items-center gap-3">
                                        <Lightbulb size={20} className="text-primary shrink-0" strokeWidth={1.5} />
                                        <p className="text-foreground">{result.suggestion}</p>
                                    </div>
                                )}

                                {/* Actions */}
                                <div className="flex gap-3 sticky bottom-[96px] lg:bottom-4 pt-3">
                                    {!added ? (
                                        <motion.button whileTap={{ scale: 0.97 }} onClick={handleAdd}
                                            className="btn-primary flex-1 py-4 text-base font-bold flex items-center justify-center gap-2">
                                            <Check size={20} /> Add to Today&apos;s Meals
                                        </motion.button>
                                    ) : (
                                        <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }}
                                            className="btn-primary flex-1 py-4 text-base font-bold text-center opacity-80 pointer-events-none flex items-center justify-center gap-2">
                                            <Check size={20} /> Added!
                                        </motion.div>
                                    )}
                                    <motion.button whileTap={{ scale: 0.95 }} onClick={resetScan} className="btn-secondary px-5 py-4">
                                        <RotateCcw size={20} strokeWidth={1.5} />
                                    </motion.button>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </motion.div>
            </div>

            <FeedbackModal
                isOpen={showFeedback}
                onClose={() => setShowFeedback(false)}
                mealName={result?.name || "Food"}
                mealId={savedMealId}
            />
        </AppLayout>
    );
}
