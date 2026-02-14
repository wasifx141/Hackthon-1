"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import {
    ChevronLeft, Plus, Trash2, Search, Camera, X,
    Egg, Apple, Package, Pencil, Check, ScanLine, Loader2
} from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import { toast } from "sonner";

type FoodItem = {
    id: string;
    name: string;
    qty: string;
    category: "dairy" | "fruits_veg" | "pantry";
};

const categoryIcons: Record<string, typeof Egg> = {
    dairy: Egg,
    fruits_veg: Apple,
    pantry: Package,
};

const categoryLabels: Record<string, string> = {
    dairy: "🥛 Dairy & Eggs",
    fruits_veg: "🥦 Fruits & Veggies",
    pantry: "🍞 Pantry & Other",
};

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const fadeUp = {
    hidden: { opacity: 0, y: 16 },
    show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" as const } },
};

export default function FoodStore() {
    const router = useRouter();
    const [items, setItems] = useState<FoodItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [addOpen, setAddOpen] = useState(false);
    const [editItem, setEditItem] = useState<FoodItem | null>(null);
    const [newName, setNewName] = useState("");
    const [newQty, setNewQty] = useState("1");
    const [newCategory, setNewCategory] = useState<FoodItem["category"]>("pantry");
    const [scanning, setScanning] = useState(false);
    const [scannedItems, setScannedItems] = useState<FoodItem[]>([]);
    const [scanPreview, setScanPreview] = useState(false);
    const [saving, setSaving] = useState(false);
    const fileRef = useRef<HTMLInputElement>(null);

    // Fetch items from API
    const fetchItems = useCallback(async () => {
        try {
            const res = await fetch("/api/food-store");
            if (res.ok) {
                const data = await res.json();
                setItems(data);
            }
        } catch {
            toast.error("Failed to load food store");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchItems(); }, [fetchItems]);

    // Add item
    const addItem = async () => {
        if (!newName.trim()) { toast.error("Enter item name"); return; }
        setSaving(true);
        try {
            const res = await fetch("/api/food-store", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: newName.trim(), qty: newQty || "1", category: newCategory }),
            });
            if (res.ok) {
                const item = await res.json();
                setItems((prev) => [item, ...prev]);
                setAddOpen(false);
                setNewName("");
                setNewQty("1");
                toast.success(`${newName} added!`);
            } else {
                toast.error("Failed to add item");
            }
        } catch { toast.error("Failed to add item"); }
        finally { setSaving(false); }
    };

    // Update item
    const saveUpdate = async () => {
        if (!editItem) return;
        setSaving(true);
        try {
            const res = await fetch("/api/food-store", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: editItem.id, qty: newQty, name: newName.trim() || editItem.name }),
            });
            if (res.ok) {
                const updated = await res.json();
                setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
                setEditItem(null);
                toast.success("Updated!");
            }
        } catch { toast.error("Failed to update"); }
        finally { setSaving(false); }
    };

    // Delete item
    const deleteItem = async (id: string, name: string) => {
        try {
            const res = await fetch("/api/food-store", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id }),
            });
            if (res.ok) {
                setItems((prev) => prev.filter((i) => i.id !== id));
                toast.success(`${name} removed`);
            }
        } catch { toast.error("Failed to delete"); }
    };

    // Scan image
    const handleScanFile = async (file: File) => {
        setScanning(true);
        try {
            const reader = new FileReader();
            reader.onload = async () => {
                const base64 = reader.result as string;
                const res = await fetch("/api/food-store/scan", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ imageBase64: base64 }),
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data.items && data.items.length > 0) {
                        setScannedItems(data.items);
                        setScanPreview(true);
                        toast.success(`Found ${data.items.length} items!`);
                    } else {
                        toast.error("No food items detected. Try a clearer photo.");
                    }
                } else {
                    toast.error("Scan failed. Please try again.");
                }
                setScanning(false);
            };
            reader.readAsDataURL(file);
        } catch {
            toast.error("Scan failed");
            setScanning(false);
        }
    };

    // Confirm scanned items — add them all to store
    const confirmScannedItems = async () => {
        setSaving(true);
        let added = 0;
        for (const item of scannedItems) {
            try {
                const res = await fetch("/api/food-store", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name: item.name, qty: item.qty, category: item.category }),
                });
                if (res.ok) {
                    const saved = await res.json();
                    setItems((prev) => [saved, ...prev]);
                    added++;
                }
            } catch { /* skip failed items */ }
        }
        setScannedItems([]);
        setScanPreview(false);
        setSaving(false);
        toast.success(`Added ${added} items to your store!`);
    };

    // Filter and group items
    const filtered = items.filter((i) =>
        i.name.toLowerCase().includes(search.toLowerCase())
    );
    const grouped = {
        dairy: filtered.filter((i) => i.category === "dairy"),
        fruits_veg: filtered.filter((i) => i.category === "fruits_veg"),
        pantry: filtered.filter((i) => i.category === "pantry"),
    };

    return (
        <AppLayout>
            <div className="px-5 py-6 lg:px-12 lg:py-10 max-w-4xl mx-auto">
                <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6">

                    {/* Header */}
                    <motion.div variants={fadeUp} className="flex items-center gap-3">
                        <button onClick={() => router.push("/dashboard")} className="btn-ghost p-2"><ChevronLeft size={22} /></button>
                        <div className="flex-1">
                            <h1 className="text-2xl lg:text-3xl font-display font-bold text-foreground">My Food Store</h1>
                            <p className="text-muted-foreground text-sm mt-1">{items.length} items</p>
                        </div>
                        <motion.button whileTap={{ scale: 0.95 }} onClick={() => setAddOpen(true)} className="btn-primary p-3 rounded-xl">
                            <Plus size={20} strokeWidth={2} />
                        </motion.button>
                    </motion.div>

                    {/* Search + Scan */}
                    <motion.div variants={fadeUp} className="flex gap-3">
                        <div className="relative flex-1">
                            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search items..."
                                className="input-glass w-full pl-10 text-sm" />
                        </div>
                        <motion.button whileTap={{ scale: 0.95 }}
                            onClick={() => fileRef.current?.click()}
                            disabled={scanning}
                            className="btn-secondary px-4 py-2.5 flex items-center gap-2 text-sm font-medium">
                            {scanning ? <Loader2 size={18} className="animate-spin" /> : <Camera size={18} />}
                            {scanning ? "Scanning..." : "Scan"}
                        </motion.button>
                        <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden"
                            onChange={(e) => { if (e.target.files?.[0]) handleScanFile(e.target.files[0]); }} />
                    </motion.div>

                    {/* Loading state */}
                    {loading && (
                        <div className="flex items-center justify-center py-20">
                            <Loader2 size={32} className="animate-spin text-primary" />
                        </div>
                    )}

                    {/* Empty state */}
                    {!loading && items.length === 0 && (
                        <motion.div variants={fadeUp} className="glass-card-static p-12 text-center space-y-4">
                            <Package size={48} className="text-muted-foreground mx-auto" strokeWidth={1} />
                            <h3 className="text-lg font-bold text-foreground">Your food store is empty</h3>
                            <p className="text-sm text-muted-foreground">Add items manually or scan a receipt/grocery photo</p>
                            <div className="flex gap-3 justify-center">
                                <motion.button whileTap={{ scale: 0.97 }} onClick={() => setAddOpen(true)}
                                    className="btn-primary px-6 py-3 text-sm font-bold flex items-center gap-2">
                                    <Plus size={18} /> Add Item
                                </motion.button>
                                <motion.button whileTap={{ scale: 0.97 }} onClick={() => fileRef.current?.click()}
                                    className="btn-secondary px-6 py-3 text-sm font-medium flex items-center gap-2">
                                    <Camera size={18} /> Scan Photo
                                </motion.button>
                            </div>
                        </motion.div>
                    )}

                    {/* Category Groups */}
                    {!loading && (["dairy", "fruits_veg", "pantry"] as const).map((cat) => {
                        const catItems = grouped[cat];
                        if (catItems.length === 0) return null;
                        const CatIcon = categoryIcons[cat];
                        return (
                            <motion.div key={cat} variants={fadeUp} className="space-y-3">
                                <div className="flex items-center gap-2.5">
                                    <div className="icon-box-sm">
                                        <CatIcon size={16} className="text-primary" strokeWidth={1.5} />
                                    </div>
                                    <h3 className="text-sm font-bold text-foreground uppercase tracking-wider">{categoryLabels[cat]}</h3>
                                    <span className="chip text-xs py-1 px-2.5">{catItems.length}</span>
                                </div>
                                <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
                                    {catItems.map((item) => (
                                        <motion.div key={item.id} layout
                                            className="glass-card p-3.5 flex items-center gap-3 group relative">
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-semibold text-foreground truncate">{item.name}</p>
                                                <p className="text-xs text-muted-foreground">{item.qty}</p>
                                            </div>
                                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button onClick={() => {
                                                    setEditItem(item);
                                                    setNewName(item.name);
                                                    setNewQty(item.qty);
                                                }} className="p-1.5 rounded-lg hover:bg-white/5">
                                                    <Pencil size={14} className="text-muted-foreground" />
                                                </button>
                                                <button onClick={() => deleteItem(item.id, item.name)}
                                                    className="p-1.5 rounded-lg hover:bg-destructive/10">
                                                    <Trash2 size={14} className="text-destructive" />
                                                </button>
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>
                            </motion.div>
                        );
                    })}
                </motion.div>

                {/* ── Add Item Dialog ── */}
                <AnimatePresence>
                    {addOpen && (
                        <>
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                className="fixed inset-0 bg-black/70 backdrop-blur-md z-50" onClick={() => setAddOpen(false)} />
                            <motion.div initial={{ y: "100%", opacity: 0.5 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "100%", opacity: 0 }}
                                transition={{ type: "spring", damping: 30, stiffness: 350 }}
                                className="fixed bottom-0 left-0 right-0 z-50 glass-card-static rounded-t-[32px] rounded-b-none p-6 space-y-5">
                                <div className="flex justify-center"><div className="w-10 h-1 rounded-full bg-white/10" /></div>
                                <button onClick={() => setAddOpen(false)} className="absolute right-5 top-5 p-1.5 rounded-full bg-white/5">
                                    <X size={18} className="text-muted-foreground" />
                                </button>
                                <h3 className="text-lg font-bold text-foreground text-center">Add Item</h3>
                                <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Item name (e.g. Chicken Breast)"
                                    className="input-glass w-full text-sm" />
                                <input value={newQty} onChange={(e) => setNewQty(e.target.value)} placeholder="Quantity (e.g. 500g, 2 packs)"
                                    className="input-glass w-full text-sm" />
                                <div className="flex gap-2">
                                    {(["dairy", "fruits_veg", "pantry"] as const).map((c) => (
                                        <motion.button key={c} whileTap={{ scale: 0.95 }} onClick={() => setNewCategory(c)}
                                            className={`chip flex-1 text-xs py-2.5 ${newCategory === c ? "chip-selected" : ""}`}>
                                            {categoryLabels[c].split(" ")[0]} {c === "dairy" ? "Dairy" : c === "fruits_veg" ? "Produce" : "Pantry"}
                                        </motion.button>
                                    ))}
                                </div>
                                <motion.button whileTap={{ scale: 0.97 }} onClick={addItem} disabled={saving}
                                    className="btn-primary w-full py-3.5 text-sm font-bold flex items-center justify-center gap-2">
                                    {saving ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}
                                    {saving ? "Adding..." : "Add to Store"}
                                </motion.button>
                            </motion.div>
                        </>
                    )}
                </AnimatePresence>

                {/* ── Edit Item Dialog ── */}
                <AnimatePresence>
                    {editItem && (
                        <>
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                className="fixed inset-0 bg-black/70 backdrop-blur-md z-50" onClick={() => setEditItem(null)} />
                            <motion.div initial={{ y: "100%", opacity: 0.5 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "100%", opacity: 0 }}
                                transition={{ type: "spring", damping: 30, stiffness: 350 }}
                                className="fixed bottom-0 left-0 right-0 z-50 glass-card-static rounded-t-[32px] rounded-b-none p-6 space-y-5">
                                <div className="flex justify-center"><div className="w-10 h-1 rounded-full bg-white/10" /></div>
                                <h3 className="text-lg font-bold text-foreground text-center">Edit {editItem.name}</h3>
                                <input value={newName} onChange={(e) => setNewName(e.target.value)} className="input-glass w-full text-sm" />
                                <input value={newQty} onChange={(e) => setNewQty(e.target.value)} placeholder="New quantity"
                                    className="input-glass w-full text-sm" />
                                <div className="flex gap-3">
                                    <motion.button whileTap={{ scale: 0.97 }} onClick={() => setEditItem(null)}
                                        className="btn-secondary flex-1 py-3 text-sm font-medium">Cancel</motion.button>
                                    <motion.button whileTap={{ scale: 0.97 }} onClick={saveUpdate} disabled={saving}
                                        className="btn-primary flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2">
                                        {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                                        Save
                                    </motion.button>
                                </div>
                            </motion.div>
                        </>
                    )}
                </AnimatePresence>

                {/* ── Scan Preview Dialog ── */}
                <AnimatePresence>
                    {scanPreview && (
                        <>
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                className="fixed inset-0 bg-black/70 backdrop-blur-md z-50" onClick={() => setScanPreview(false)} />
                            <motion.div initial={{ y: "100%", opacity: 0.5 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "100%", opacity: 0 }}
                                transition={{ type: "spring", damping: 30, stiffness: 350 }}
                                className="fixed bottom-0 left-0 right-0 z-50 glass-card-static rounded-t-[32px] rounded-b-none p-6 max-h-[80vh] overflow-y-auto space-y-4">
                                <div className="flex justify-center"><div className="w-10 h-1 rounded-full bg-white/10" /></div>
                                <button onClick={() => setScanPreview(false)} className="absolute right-5 top-5 p-1.5 rounded-full bg-white/5">
                                    <X size={18} className="text-muted-foreground" />
                                </button>
                                <div className="text-center space-y-1">
                                    <div className="icon-box mx-auto" style={{ background: "rgba(16,185,129,0.1)", borderColor: "rgba(16,185,129,0.2)" }}>
                                        <ScanLine size={22} className="text-primary" strokeWidth={1.5} />
                                    </div>
                                    <h3 className="text-lg font-bold text-foreground">Scanned Items</h3>
                                    <p className="text-xs text-muted-foreground">Review and confirm items to add</p>
                                </div>
                                <div className="space-y-2">
                                    {scannedItems.map((item, i) => (
                                        <div key={i} className="glass-card p-3.5 flex items-center justify-between">
                                            <div>
                                                <p className="text-sm font-semibold text-foreground">{item.name}</p>
                                                <p className="text-xs text-muted-foreground">{item.qty} · {categoryLabels[item.category]?.split(" ").slice(1).join(" ") || item.category}</p>
                                            </div>
                                            <button onClick={() => setScannedItems((prev) => prev.filter((_, idx) => idx !== i))}
                                                className="p-1.5 rounded-lg hover:bg-destructive/10">
                                                <X size={14} className="text-destructive" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                                <motion.button whileTap={{ scale: 0.97 }} onClick={confirmScannedItems} disabled={saving || scannedItems.length === 0}
                                    className="btn-primary w-full py-3.5 text-sm font-bold flex items-center justify-center gap-2">
                                    {saving ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />}
                                    {saving ? "Adding..." : `Add ${scannedItems.length} Items`}
                                </motion.button>
                            </motion.div>
                        </>
                    )}
                </AnimatePresence>

            </div>
        </AppLayout>
    );
}
