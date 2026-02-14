"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Star, Sparkles, X, MessageSquare, Send, Loader2,
  ThumbsUp, ThumbsDown, Meh, Heart, PartyPopper
} from "lucide-react";
import { toast } from "sonner";

const ratingEmojis = [
  { value: 1, emoji: "😞", label: "Terrible", icon: ThumbsDown, color: "text-red-400", bg: "bg-red-400/10", border: "border-red-400/20" },
  { value: 2, emoji: "😕", label: "Not Great", icon: ThumbsDown, color: "text-orange-400", bg: "bg-orange-400/10", border: "border-orange-400/20" },
  { value: 3, emoji: "😐", label: "Decent", icon: Meh, color: "text-yellow-400", bg: "bg-yellow-400/10", border: "border-yellow-400/20" },
  { value: 4, emoji: "😊", label: "Really Good", icon: ThumbsUp, color: "text-emerald-400", bg: "bg-emerald-400/10", border: "border-emerald-400/20" },
  { value: 5, emoji: "🤩", label: "Amazing!", icon: Heart, color: "text-primary", bg: "bg-primary/10", border: "border-primary/20" },
];

const quickTags = ["Too salty", "Too bland", "Perfect seasoning", "Too oily", "Great texture", "Needs more spice", "Would make again", "Too heavy"];

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  mealName: string;
  mealId?: string | null;
  onFeedbackSubmitted?: () => void;
}

export default function FeedbackModal({ isOpen, onClose, mealName, mealId, onFeedbackSubmitted }: FeedbackModalProps) {
  const [step, setStep] = useState<"rating" | "details" | "done">("rating");
  const [rating, setRating] = useState(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const activeEmoji = ratingEmojis.find((r) => r.value === rating);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleRatingSelect = (value: number) => {
    setRating(value);
    // Auto-advance to details after a short delay
    setTimeout(() => setStep("details"), 400);
  };

  const handleSubmit = async () => {
    if (!mealId) {
      setStep("done");
      setTimeout(() => handleClose(), 2000);
      return;
    }

    setSaving(true);
    try {
      const allNotes = [
        ...selectedTags,
        ...(note ? [note] : []),
      ].join(". ");

      const res = await fetch("/api/meals/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          meal_id: mealId,
          rating,
          notes: allNotes || null,
        }),
      });

      if (res.ok) {
        setStep("done");
        onFeedbackSubmitted?.();
        setTimeout(() => handleClose(), 2000);
      } else {
        toast.error("Failed to save feedback");
      }
    } catch {
      toast.error("Failed to save feedback");
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    onClose();
    // Reset state after close animation
    setTimeout(() => {
      setStep("rating");
      setRating(0);
      setSelectedTags([]);
      setNote("");
    }, 300);
  };

  const handleSkip = () => {
    handleClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-md z-50"
            onClick={handleSkip}
          />

          {/* Modal */}
          <motion.div
            initial={{ y: "100%", opacity: 0.5 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0 }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            className="fixed bottom-0 left-0 right-0 z-50 rounded-t-[32px] max-h-[90vh] overflow-y-auto"
            style={{
              background: "linear-gradient(180deg, hsl(var(--card)) 0%, hsl(var(--background)) 100%)",
              borderTop: "1px solid hsl(var(--border))",
            }}
          >
            {/* Handle bar */}
            <div className="flex justify-center pt-4 pb-1">
              <div className="w-10 h-1 rounded-full bg-white/10" />
            </div>

            {/* Close/Skip */}
            <button
              onClick={handleSkip}
              className="absolute right-5 top-5 p-1.5 rounded-full bg-white/5 hover:bg-white/10 transition-colors"
            >
              <X size={18} className="text-muted-foreground" />
            </button>

            <AnimatePresence mode="wait">
              {/* ─── Step 1: Rating ─── */}
              {step === "rating" && (
                <motion.div
                  key="rating"
                  initial={{ opacity: 0, x: 0 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -50 }}
                  transition={{ duration: 0.3 }}
                  className="px-6 pb-10 pt-4 space-y-8"
                >
                  {/* Header */}
                  <div className="text-center space-y-2">
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", damping: 15, delay: 0.1 }}
                      className="text-4xl mb-3"
                    >
                      🍽️
                    </motion.div>
                    <h2 className="text-xl font-display font-bold text-foreground">
                      How was the {mealName}?
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      Tap to rate your meal experience
                    </p>
                  </div>

                  {/* Emoji Rating Cards */}
                  <div className="flex justify-center gap-3">
                    {ratingEmojis.map((item) => (
                      <motion.button
                        key={item.value}
                        whileTap={{ scale: 0.85 }}
                        whileHover={{ scale: 1.1, y: -4 }}
                        onClick={() => handleRatingSelect(item.value)}
                        className={`flex flex-col items-center gap-2 p-3 rounded-2xl border transition-all duration-300 ${rating === item.value
                            ? `${item.bg} ${item.border} scale-110`
                            : "border-transparent hover:bg-white/5"
                          }`}
                      >
                        <span className="text-3xl">{item.emoji}</span>
                        <span className={`text-[10px] font-bold uppercase tracking-wider ${rating === item.value ? item.color : "text-muted-foreground"
                          }`}>
                          {item.label}
                        </span>
                      </motion.button>
                    ))}
                  </div>

                  {/* Skip */}
                  <div className="text-center">
                    <button
                      onClick={handleSkip}
                      className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                    >
                      Skip for now
                    </button>
                  </div>
                </motion.div>
              )}

              {/* ─── Step 2: Details ─── */}
              {step === "details" && (
                <motion.div
                  key="details"
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -50 }}
                  transition={{ duration: 0.3 }}
                  className="px-6 pb-10 pt-4 space-y-6"
                >
                  {/* Selected rating display */}
                  <div className="text-center space-y-2">
                    <div className="flex items-center justify-center gap-3">
                      <span className="text-3xl">{activeEmoji?.emoji}</span>
                      <div>
                        <p className="text-lg font-bold text-foreground">{activeEmoji?.label}</p>
                        <button
                          onClick={() => setStep("rating")}
                          className="text-xs text-primary hover:underline"
                        >
                          Change rating
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Quick Tags */}
                  <div className="space-y-3">
                    <label className="text-sm font-semibold text-foreground">Quick tags</label>
                    <div className="flex flex-wrap gap-2">
                      {quickTags.map((tag) => (
                        <motion.button
                          key={tag}
                          whileTap={{ scale: 0.93 }}
                          onClick={() => toggleTag(tag)}
                          className={`text-xs py-2 px-3.5 rounded-full border transition-all duration-200 ${selectedTags.includes(tag)
                              ? "bg-primary/15 border-primary/30 text-primary font-semibold"
                              : "bg-white/5 border-border text-muted-foreground hover:bg-white/10"
                            }`}
                        >
                          {selectedTags.includes(tag) && "✓ "}{tag}
                        </motion.button>
                      ))}
                    </div>
                  </div>

                  {/* Note input */}
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                      <MessageSquare size={14} strokeWidth={1.5} className="text-primary" />
                      Additional notes
                      <span className="text-muted-foreground font-normal">(optional)</span>
                    </label>
                    <textarea
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="What would you change? Any suggestions..."
                      className="input-glass w-full resize-none text-sm"
                      rows={3}
                    />
                  </div>

                  {/* Submit */}
                  <div className="flex gap-3">
                    <button
                      onClick={handleSkip}
                      className="btn-secondary flex-1 py-3.5 text-sm font-medium"
                    >
                      Skip
                    </button>
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      onClick={handleSubmit}
                      disabled={saving}
                      className="btn-primary flex-[2] py-3.5 text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-40"
                    >
                      {saving ? (
                        <Loader2 size={18} className="animate-spin" />
                      ) : (
                        <Send size={16} strokeWidth={1.5} />
                      )}
                      {saving ? "Saving..." : "Submit Feedback"}
                    </motion.button>
                  </div>
                </motion.div>
              )}

              {/* ─── Step 3: Done ─── */}
              {step === "done" && (
                <motion.div
                  key="done"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", damping: 20 }}
                  className="text-center py-16 px-6 space-y-4"
                >
                  <motion.div
                    animate={{ rotate: [0, 10, -10, 0], scale: [1, 1.3, 1] }}
                    transition={{ duration: 0.8 }}
                  >
                    <PartyPopper size={56} className="text-primary mx-auto" strokeWidth={1.5} />
                  </motion.div>
                  <h3 className="text-xl font-display font-bold text-foreground">
                    Thanks for your feedback!
                  </h3>
                  <p className="text-sm text-muted-foreground max-w-xs mx-auto">
                    NutriAI will use this to recommend meals you&apos;ll love even more
                  </p>
                  {/* Confetti dots */}
                  <div className="flex justify-center gap-1.5 pt-2">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <motion.div
                        key={i}
                        initial={{ y: 0, opacity: 0 }}
                        animate={{ y: [-20, 0], opacity: [0, 1, 0] }}
                        transition={{ delay: 0.1 * i, duration: 1.2, repeat: 1 }}
                        className="w-2 h-2 rounded-full bg-primary"
                      />
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
