"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import {
    ChevronLeft, Camera, Plus, Search, Warehouse, Egg, Milk, Beef, Apple, Carrot,
    Wheat, Package, MoreVertical, Pencil, Trash2, X, Check, Upload, Loader2,
    Cookie, Drumstick, Fish, IceCreamCone, Citrus, Cherry, Bean, CupSoda, Nut, Candy,
    Salad, Sandwich, Croissant, Soup
} from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from "@/components/ui/dialog";
import { toast } from "sonner";

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const fadeUp = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" as const } } };

type FoodItem = {
    id: string;
    name: string;
    qty: string;
    category: "dairy" | "fruits_veg" | "pantry";
};

// ── Smart icon picker based on item name ──
const nameIconMap: Record<string, React.ElementType> = {
    milk: Milk, yogurt: Milk, cream: Milk, butter: Milk, ghee: Milk,
    cheese: Milk, paneer: Milk, curd: Milk,
    egg: Egg, eggs: Egg,
    chicken: Drumstick, beef: Beef, mutton: Beef, lamb: Beef, meat: Beef,
    fish: Fish, salmon: Fish, tuna: Fish, shrimp: Fish, prawn: Fish,
    tomato: Apple, tomatoes: Apple, lemon: Citrus, lemons: Citrus, lime: Citrus, limes: Citrus,
    orange: Citrus, oranges: Citrus, grapefruit: Citrus,
    apple: Apple, apples: Apple, banana: Cherry, bananas: Cherry,
    mango: Cherry, mangoes: Cherry, grapes: Cherry, strawberry: Cherry, strawberries: Cherry,
    cherry: Cherry, cherries: Cherry, watermelon: Cherry, pineapple: Cherry,
    spinach: Carrot, lettuce: Salad, cabbage: Salad, kale: Salad,
    carrot: Carrot, carrots: Carrot, potato: Carrot, potatoes: Carrot,
    onion: Carrot, onions: Carrot, garlic: Carrot, ginger: Carrot,
    chili: Carrot, chilies: Carrot, pepper: Carrot, peppers: Carrot,
    capsicum: Carrot, broccoli: Carrot, cauliflower: Carrot, peas: Bean,
    beans: Bean, corn: Wheat, cucumber: Carrot, zucchini: Carrot,
    rice: Wheat, flour: Wheat, oats: Wheat, bread: Croissant, roti: Croissant,
    naan: Croissant, pasta: Wheat, noodles: Wheat, cereal: Wheat,
    lentils: Bean, lentil: Bean, chickpeas: Bean, chickpea: Bean, dal: Bean,
    sugar: Cookie, honey: Cookie, jaggery: Cookie, chocolate: Candy,
    oil: Package, cooking_oil: Package, olive_oil: Package,
    salt: Package, cumin: Package, turmeric: Package, coriander: Package,
    cinnamon: Package, chili_powder: Package, paprika: Package, oregano: Package,
    soy_sauce: Package, vinegar: Package, ketchup: Package, mayonnaise: Package,
    tea: CupSoda, coffee: CupSoda, juice: CupSoda, water: CupSoda,
    ice_cream: IceCreamCone, soup: Soup, sandwich: Sandwich,
    nuts: Nut, almonds: Nut, cashews: Nut, peanuts: Nut, walnuts: Nut,
};

function getItemIcon(name: string, category: string): React.ElementType {
    const key = name.toLowerCase().replace(/\s+/g, "_");
    if (nameIconMap[key]) return nameIconMap[key];
    // Try single-word match
    const words = key.split("_");
    for (const word of words) {
        if (nameIconMap[word]) return nameIconMap[word];
    }
    // Fall back to category
    if (category === "dairy") return Milk;
    if (category === "fruits_veg") return Apple;
    return Package;
}

const categoryIcons: Record<string, React.ElementType> = { dairy: Milk, fruits_veg: Apple, pantry: Wheat };
const categoryLabels: Record<string, string> = { dairy: "Dairy Products", fruits_veg: "Fruits & Vegetables", pantry: "Pantry" };
const categoryTypes = ["dairy", "fruits_veg", "pantry"] as const;
const typeOptions = [
    { value: "dairy", label: "Dairy" },
    { value: "fruits_veg", label: "Fruits & Veg" },
    { value: "pantry", label: "Pantry" },
];

export default function FoodStore() {
    const router = useRouter();
    const [items, setItems] = useState<FoodItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [menuOpen, setMenuOpen] = useState<string | null>(null);

    // Add dialog
    const [addOpen, setAddOpen] = useState(false);
    const [newName, setNewName] = useState("");
    const [newQty, setNewQty] = useState("");
    const [newType, setNewType] = useState<"dairy" | "fruits_veg" | "pantry">("dairy");
    const [saving, setSaving] = useState(false);

    // Update dialog
    const [updateOpen, setUpdateOpen] = useState(false);
    const [editItem, setEditItem] = useState<FoodItem | null>(null);
    const [editQty, setEditQty] = useState("");

    // Scan flow
    const [scanOpen, setScanOpen] = useState(false);
    const [scanning, setScanning] = useState(false);
    const [scanPhase, setScanPhase] = useState<"upload" | "review">("upload");
    const [scannedItems, setScannedItems] = useState<FoodItem[]>([]);
    const fileRef = useRef<HTMLInputElement>(null);

    // Fetch items from API
    const fetchItems = useCallback(async () => {
        try {
            const res = await fetch("/api/food-store");
            console.log(await res.clone().json())
            if (res.ok) {
                const data = await res.json();
                setItems(
                        Array.isArray(data)
                         ? data.map((item) => ({
                          id: item.id,
                          name: item.name,
                          qty: item.qty,
                          category: (item?.category)
                          .trim()
                          .toLowerCase(),
                          }))
                 : []
                );
                console.log("normalized items:", data);


            } else {
                const err = await res.json().catch(() => ({}));
                console.error("Food store fetch error:", res.status, err);
                if (res.status === 401) {
                    toast.error("Please sign in to view your food store");
                } else {
                    toast.error(err.error || "Failed to load food store");
                }
            }
        } catch (e) {
            console.error("Food store fetch exception:", e);
            toast.error("Failed to load food store");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchItems(); }, [fetchItems]);

    const filtered = items.filter(i => i.name.toLowerCase().includes(search.toLowerCase()));


    // Add item
    const addItem = async () => {
        if (!newName.trim()) { toast.error("Enter item name"); return; }
        setSaving(true);
        try {
            const res = await fetch("/api/food-store", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: newName.trim(), qty: newQty || "1", category: newType }),
            });
            if (res.ok) {
                const item = await res.json();
                setItems(prev => [item, ...prev]);
                const addedName = newName;
                setNewName(""); setNewQty(""); setNewType("dairy"); setAddOpen(false);
                toast.success(`${addedName} added!`);
            } else {
                const err = await res.json().catch(() => ({}));
                console.error("Add item error:", err);
                toast.error(err.error || "Failed to add item");
            }
        } catch (e) { console.error("Add item exception:", e); toast.error("Failed to add item"); }
        finally { setSaving(false); }
    };

    // Delete item
    const deleteItem = async (id: string, name: string) => {
        setMenuOpen(null);
        setItems(prev => prev.filter(i => i.id !== id));
        try {
            const res = await fetch("/api/food-store", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id }),
            });
            if (res.ok) {
                toast.success(`${name} removed`);
            } else {
                fetchItems(); // re-fetch on failure to restore
                toast.error("Failed to delete");
            }
        } catch { fetchItems(); toast.error("Failed to delete"); }
    };

    // Open update dialog
    const openUpdate = (item: FoodItem) => {
        setEditItem(item);
        setEditQty(item.qty);
        setUpdateOpen(true);
        setMenuOpen(null);
    };

    // Save update
    const saveUpdate = async () => {
        if (!editItem) return;
        setSaving(true);
        try {
            const res = await fetch("/api/food-store", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: editItem.id, qty: editQty, name: editItem.name }),
            });
            if (res.ok) {
                const updated = await res.json();
                setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
                setUpdateOpen(false); setEditItem(null);
                toast.success("Updated!");
            } else {
                const err = await res.json().catch(() => ({}));
                toast.error(err.error || "Failed to update");
            }
        } catch { toast.error("Failed to update"); }
        finally { setSaving(false); }
    };

    // Add more (+1)
    const addMore = async (item: FoodItem) => {
        let newQtyVal = item.qty;
        const timesMatch = item.qty.match(/^×(\d+)/);
        if (timesMatch) {
            newQtyVal = `×${parseInt(timesMatch[1]) + 1}`;
        } else {
            const numMatch = item.qty.match(/^(\d+)(.*)/);
            if (numMatch) {
                newQtyVal = `${parseInt(numMatch[1]) + 1}${numMatch[2]}`;
            }
        }
        try {
            const res = await fetch("/api/food-store", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: item.id, qty: newQtyVal, name: item.name }),
            });
            if (res.ok) {
                const updated = await res.json();
                setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
            }
        } catch { /* silent */ }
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
                        setScanPhase("review");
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

    // Confirm scanned items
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
                    setItems(prev => [saved, ...prev]);
                    added++;
                }
            } catch { /* skip */ }
        }
        setScanOpen(false); setScanPhase("upload"); setScannedItems([]);
        setSaving(false);
        toast.success(`Added ${added} items to your store!`);
    };

    // Add missed item to scanned list
    const addMissedItem = () => {
        setScannedItems(prev => [...prev, { id: `missed-${Date.now()}`, name: "", qty: "1", category: "fruits_veg" }]);
    };

    // Render category section
    const renderSection = (cat: typeof categoryTypes[number]) => {
        const CatIcon = categoryIcons[cat];
        const sectionItems = filtered.filter(
                 i => i.category?.trim().toLowerCase() === cat
     );
       
        if (sectionItems.length === 0 && search) return null;
        if (sectionItems.length === 0){
            console.log("No items for", cat);
            return null
        };
        return (
            <motion.div className="space-y-3" key={cat}>
                <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                    <CatIcon size={18} className="text-primary" strokeWidth={1.5} /> {categoryLabels[cat]}
                    <span className="text-xs text-muted-foreground font-normal ml-1">({sectionItems.length})</span>
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                    {sectionItems.map((item) => {
                        const ItemIcon = getItemIcon(item.name, item.category);
                        console.log(item)
                        return (
                            <motion.div key={item.id} className="glass-card space-y-2 p-4 relative">
                                {/* Three dot menu */}
                                <div className="absolute top-3 right-3">
                                    <button onClick={() => setMenuOpen(menuOpen === item.id ? null : item.id)} className="p-1 rounded-lg hover:bg-white/5 transition-colors">
                                        <MoreVertical size={16} className="text-muted-foreground" />
                                    </button>
                                    <AnimatePresence>
                                        {menuOpen === item.id && (
                                            <motion.div
                                                initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                                                className="absolute right-0 top-8 z-20 w-32 rounded-xl border border-border bg-card shadow-xl overflow-hidden"
                                            >
                                                <button onClick={() => openUpdate(item)} className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-foreground hover:bg-white/5 transition-colors">
                                                    <Pencil size={14} className="text-primary" /> Update
                                                </button>
                                                <button onClick={() => deleteItem(item.id, item.name)} className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-destructive hover:bg-white/5 transition-colors">
                                                    <Trash2 size={14} /> Delete
                                                </button>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>

                                <div className="icon-box-sm mx-auto">
                                    <ItemIcon size={20} className="text-primary" strokeWidth={1.5} />
                                </div>
                                <p className="text-sm font-semibold text-foreground text-center">{item.name}</p>
                                <p className="text-xs text-muted-foreground text-center">{item.qty}</p>
                                <motion.button
                                    whileTap={{ scale: 0.93 }}
                                    onClick={() => addMore(item)}
                                    className="chip text-xs w-full text-center py-1.5 flex items-center justify-center gap-1.5"
                                >
                                    <Plus size={13} /> Add More
                                </motion.button>
                            </motion.div>
                        );
                    })}
                </div>
            </motion.div>
        );
    };

    return (
        <AppLayout>
            <div className="px-5 py-6 lg:px-12 lg:py-10 max-w-6xl mx-auto">
                <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6">
                    {/* Header */}
                    <motion.div variants={fadeUp} className="flex items-center gap-3">
                        <button onClick={() => router.push("/dashboard")} className="btn-ghost p-2"><ChevronLeft size={22} /></button>
                        <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-2">
                            <div className="icon-box-sm"><Warehouse size={20} className="text-primary" strokeWidth={1.5} /></div>
                            My Food Store
                        </h1>
                    </motion.div>

                    {/* Stats + Actions */}
                    <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                        <span>{items.length} items</span>
                        <div className="flex gap-3 ml-auto">
                            <motion.button whileTap={{ scale: 0.95 }} onClick={() => { setScanOpen(true); setScanPhase("upload"); }}
                                className="btn-primary py-2.5 px-4 text-sm flex items-center gap-2">
                                <Camera size={16} />Scan
                            </motion.button>
                            <motion.button whileTap={{ scale: 0.95 }} onClick={() => setAddOpen(true)}
                                className="btn-secondary py-2.5 px-4 text-sm flex items-center gap-2">
                                <Plus size={16} />Add
                            </motion.button>
                        </div>
                    </motion.div>

                    {/* Search */}
                    <motion.div variants={fadeUp}>
                        <div className="relative">
                            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search items..." className="input-glass w-full pl-11 text-sm" />
                        </div>
                    </motion.div>

                    {/* Loading */}
                    {loading && (
                        <motion.div variants={fadeUp} className="flex items-center justify-center py-20">
                            <Loader2 size={32} className="animate-spin text-primary" />
                        </motion.div>
                    )}

                    {/* Empty state */}
                    {!loading && items.length === 0 && (
                        <motion.div
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4, ease: "easeOut" }}
                            className="glass-card-static p-12 text-center space-y-4"
                        >
                            <Package size={48} className="text-muted-foreground mx-auto" strokeWidth={1} />
                            <h3 className="text-lg font-bold text-foreground">Your food store is empty</h3>
                            <p className="text-sm text-muted-foreground">Add items manually or scan a receipt/grocery photo</p>
                            <div className="flex gap-3 justify-center">
                                <motion.button whileTap={{ scale: 0.97 }} onClick={() => setAddOpen(true)}
                                    className="btn-primary px-6 py-3 text-sm font-bold flex items-center gap-2">
                                    <Plus size={18} /> Add Item
                                </motion.button>
                                <motion.button whileTap={{ scale: 0.97 }} onClick={() => { setScanOpen(true); setScanPhase("upload"); }}
                                    className="btn-secondary px-6 py-3 text-sm font-medium flex items-center gap-2">
                                    <Camera size={18} /> Scan Photo
                                </motion.button>
                            </div>
                        </motion.div>
                    )}

                    {/* Sections */}
                    {!loading && categoryTypes.map(cat => renderSection(cat))}
                </motion.div>
            </div>

            {/* ─── Add Item Dialog ─── */}
            <Dialog open={addOpen} onOpenChange={setAddOpen}>
                <DialogContent className="bg-card border-border rounded-2xl max-w-sm">
                    <DialogHeader>
                        <DialogTitle className="text-foreground">Add New Item</DialogTitle>
                        <DialogDescription>Add a product to your food store.</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 pt-2">
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-foreground">Name</label>
                            <input value={newName} onChange={e => setNewName(e.target.value)} placeholder="e.g. Milk" className="input-glass w-full text-sm" />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-foreground">Quantity</label>
                            <input value={newQty} onChange={e => setNewQty(e.target.value)} placeholder="e.g. 1L" className="input-glass w-full text-sm" />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-foreground">Type</label>
                            <div className="flex gap-2 flex-wrap">
                                {typeOptions.map(t => (
                                    <motion.button key={t.value} whileTap={{ scale: 0.93 }} onClick={() => setNewType(t.value as typeof newType)}
                                        className={`chip text-sm ${newType === t.value ? "chip-selected" : ""}`}>{t.label}</motion.button>
                                ))}
                            </div>
                        </div>
                    </div>
                    <DialogFooter className="pt-2">
                        <motion.button whileTap={{ scale: 0.95 }} onClick={addItem} disabled={saving}
                            className="btn-primary py-2.5 px-6 text-sm flex items-center gap-2 w-full justify-center">
                            {saving ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                            {saving ? "Adding..." : "Add Item"}
                        </motion.button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ─── Update Quantity Dialog ─── */}
            <Dialog open={updateOpen} onOpenChange={setUpdateOpen}>
                <DialogContent className="bg-card border-border rounded-2xl max-w-sm">
                    <DialogHeader>
                        <DialogTitle className="text-foreground">Update {editItem?.name}</DialogTitle>
                        <DialogDescription>Change the quantity for this item.</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 pt-2">
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-foreground">Quantity</label>
                            <input value={editQty} onChange={e => setEditQty(e.target.value)} className="input-glass w-full text-sm" />
                        </div>
                    </div>
                    <DialogFooter className="pt-2">
                        <motion.button whileTap={{ scale: 0.95 }} onClick={saveUpdate} disabled={saving}
                            className="btn-primary py-2.5 px-6 text-sm flex items-center gap-2 w-full justify-center">
                            {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                            {saving ? "Saving..." : "Save"}
                        </motion.button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ─── Scan Dialog ─── */}
            <Dialog open={scanOpen} onOpenChange={(v) => { setScanOpen(v); if (!v) { setScanPhase("upload"); setScannedItems([]); } }}>
                <DialogContent className="bg-card border-border rounded-2xl max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-foreground">{scanPhase === "upload" ? "Scan Your Items" : "Review Scanned Items"}</DialogTitle>
                        <DialogDescription>{scanPhase === "upload" ? "Take a photo or upload an image of your groceries." : "Edit quantities and confirm the items."}</DialogDescription>
                    </DialogHeader>

                    {scanPhase === "upload" ? (
                        <div className="space-y-4 pt-2">
                            <input type="file" ref={fileRef} accept="image/*" className="hidden"
                                onChange={(e) => { if (e.target.files?.[0]) handleScanFile(e.target.files[0]); }} />
                            {scanning ? (
                                <div className="py-12 flex flex-col items-center gap-3">
                                    <Loader2 size={32} className="animate-spin text-primary" />
                                    <p className="text-sm text-muted-foreground">Analyzing your groceries...</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 gap-3">
                                    <motion.button whileTap={{ scale: 0.95 }} onClick={() => {
                                        fileRef.current?.setAttribute("capture", "environment");
                                        fileRef.current?.click();
                                    }}
                                        className="glass-card flex flex-col items-center gap-3 py-8 cursor-pointer hover:border-primary/30 transition-colors">
                                        <div className="icon-box"><Camera size={24} className="text-primary" strokeWidth={1.5} /></div>
                                        <span className="text-sm font-medium text-foreground">Capture</span>
                                    </motion.button>
                                    <motion.button whileTap={{ scale: 0.95 }} onClick={() => {
                                        fileRef.current?.removeAttribute("capture");
                                        fileRef.current?.click();
                                    }}
                                        className="glass-card flex flex-col items-center gap-3 py-8 cursor-pointer hover:border-primary/30 transition-colors">
                                        <div className="icon-box"><Upload size={24} className="text-primary" strokeWidth={1.5} /></div>
                                        <span className="text-sm font-medium text-foreground">Upload</span>
                                    </motion.button>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-4 pt-2">
                            {scannedItems.map((si, idx) => (
                                <div key={idx} className="glass-card-static flex items-center gap-3 p-3">
                                    <div className="icon-box-sm shrink-0">
                                        <Package size={16} className="text-primary" strokeWidth={1.5} />
                                    </div>
                                    <input value={si.name} onChange={e => { const c = [...scannedItems]; c[idx] = { ...c[idx], name: e.target.value }; setScannedItems(c); }}
                                        placeholder="Item name" className="input-glass flex-1 text-sm py-2" />
                                    <div className="relative">
                                        <Pencil size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                                        <input value={si.qty} onChange={e => { const c = [...scannedItems]; c[idx] = { ...c[idx], qty: e.target.value }; setScannedItems(c); }}
                                            className="input-glass w-20 text-sm py-2 pr-7 text-center" />
                                    </div>
                                    <button onClick={() => setScannedItems(prev => prev.filter((_, i) => i !== idx))} className="p-1.5 rounded-lg hover:bg-white/5">
                                        <X size={14} className="text-muted-foreground" />
                                    </button>
                                </div>
                            ))}
                            <motion.button whileTap={{ scale: 0.95 }} onClick={addMissedItem}
                                className="btn-secondary py-2 px-4 text-sm flex items-center gap-2 w-full justify-center">
                                <Plus size={14} /> Add Missed Item
                            </motion.button>
                            <motion.button whileTap={{ scale: 0.95 }} onClick={confirmScannedItems} disabled={saving || scannedItems.length === 0}
                                className="btn-primary py-2.5 px-6 text-sm flex items-center gap-2 w-full justify-center">
                                {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                                {saving ? "Adding..." : "Confirm & Add All"}
                            </motion.button>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
