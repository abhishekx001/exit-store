"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAuthStore } from "@/store/useAuthStore";
import { isAdminEmail } from "@/lib/admin";
import { useProductsStore } from "@/store/useProductsStore";
import { uploadProductImage } from "@/lib/storage";
import { MOCK_CATEGORIES } from "@/lib/mock-data";
import { formatPrice } from "@/lib/utils";
import { Product } from "@/types";
import { toast } from "sonner";
import {
  ShieldAlert,
  Plus,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Upload,
  CloudUpload,
  Search,
  ExternalLink,
  CheckCircle2,
  Sparkles,
  ArrowLeft,
  X,
  Loader2,
  PackageCheck,
  PackageX,
  Check,
} from "lucide-react";

const TOP_SIZE_OPTIONS = ["XS", "S", "M", "L", "XL", "XXL"];
const WAIST_SIZE_OPTIONS = ["28", "30", "32", "34", "36", "38"];
const OTHER_SIZE_OPTIONS = ["Free Size"];
const ALL_SIZE_OPTIONS = [...TOP_SIZE_OPTIONS, ...WAIST_SIZE_OPTIONS, ...OTHER_SIZE_OPTIONS];

export default function AdminDashboardPage() {
  const { user, signInWithGoogle, signOut, isLoading: authLoading } = useAuthStore();
  const {
    products,
    fetchProducts,
    addProduct,
    updateProduct,
    deleteProduct,
    toggleProductActive,
    toggleProductStock,
    seedMockProductsToSupabase,
    isSyncing,
  } = useProductsStore();

  const [activeTab, setActiveTab] = useState<"products" | "orders" | "sync">("products");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "archived" | "out_of_stock">("all");

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form states for Add/Edit
  const [formName, setFormName] = useState("");
  const [formPrice, setFormPrice] = useState("");
  const [formComparePrice, setFormComparePrice] = useState("");
  const [formCategory, setFormCategory] = useState("cat-5-sleeve");
  const [formFabric, setFormFabric] = useState("100% Heavy Cotton");
  const [formDescription, setFormDescription] = useState("");
  const [formImages, setFormImages] = useState<string[]>([]);
  const [newImageUrlInput, setNewImageUrlInput] = useState("");
  const [formSizes, setFormSizes] = useState<string[]>(["S", "M", "L", "XL"]);
  const [formInStock, setFormInStock] = useState(true);
  const [formSoldOutSizes, setFormSoldOutSizes] = useState<string[]>([]);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Mock Orders state
  const [orders, setOrders] = useState([
    {
      id: "EX-849201",
      customer: "Kabir Sharma",
      phone: "+91 98765 43210",
      total: 3299,
      status: "confirmed",
      itemsCount: 2,
      payment: "Prepaid",
      date: "Today, 10:45 AM",
    },
    {
      id: "EX-731940",
      customer: "Arjun Verma",
      phone: "+91 98111 22334",
      total: 1499,
      status: "shipped",
      itemsCount: 1,
      payment: "Prepaid",
      date: "Yesterday",
    },
    {
      id: "EX-610283",
      customer: "Neil Kapoor",
      phone: "+91 97234 56789",
      total: 4998,
      status: "delivered",
      itemsCount: 3,
      payment: "Prepaid",
      date: "3 days ago",
    },
  ]);

  // Initial products fetch from Supabase
  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const isAdmin = Boolean(user?.email && isAdminEmail(user.email));

  // --- Handlers for Product Management ---
  const handleOpenAddModal = () => {
    setFormName("");
    setFormPrice("");
    setFormComparePrice("");
    setFormCategory("cat-5-sleeve");
    setFormFabric("100% Heavyweight Compact Cotton");
    setFormDescription("Custom relaxed cut designed with tailored drop shoulders.");
    setFormImages([]);
    setNewImageUrlInput("");
    setFormSizes(["S", "M", "L", "XL"]);
    setFormInStock(true);
    setFormSoldOutSizes([]);
    setIsAddModalOpen(true);
  };

  const handleOpenEditModal = (product: Product) => {
    setEditingProduct(product);
    setFormName(product.name);
    setFormPrice(product.price.toString());
    setFormComparePrice(product.compare_at_price ? product.compare_at_price.toString() : "");
    setFormCategory(product.category_id || "cat-5-sleeve");
    setFormFabric(product.fabric || "");
    setFormDescription(product.description || "");
    setFormImages(
      product.images?.map((img) => img.url).filter(Boolean) || []
    );
    setNewImageUrlInput("");

    const existingSizes =
      product.variants && product.variants.length > 0
        ? Array.from(new Set(product.variants.map((v) => v.size)))
        : ["S", "M", "L", "XL"];
    const hasAnyStock =
      !product.variants ||
      product.variants.length === 0 ||
      product.variants.some((v) => v.stock > 0);
    const soldOutSizes =
      hasAnyStock && product.variants
        ? product.variants.filter((v) => v.stock <= 0).map((v) => v.size)
        : [];

    setFormSizes(existingSizes);
    setFormInStock(hasAnyStock);
    setFormSoldOutSizes(soldOutSizes);
  };

  const handleToggleSizeCheckbox = (size: string) => {
    setFormSizes((prev) => {
      if (prev.includes(size)) {
        setFormSoldOutSizes((sPrev) => sPrev.filter((s) => s !== size));
        return prev.filter((s) => s !== size);
      }
      return [...prev, size];
    });
  };

  const handleToggleSingleSizeStock = (size: string) => {
    setFormSoldOutSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  const handleCategoryFormChange = (nextCat: string) => {
    setFormCategory(nextCat);
    if (!editingProduct) {
      if (nextCat === "cat-pants") {
        setFormSizes(["30", "32", "34", "36"]);
        setFormSoldOutSizes([]);
      } else if (
        formSizes.length === 4 &&
        ["30", "32", "34", "36"].every((s) => formSizes.includes(s))
      ) {
        setFormSizes(["S", "M", "L", "XL"]);
        setFormSoldOutSizes([]);
      }
    }
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const validFiles = files.filter((f) => f.type.startsWith("image/"));
    if (validFiles.length === 0) {
      toast.error("Please select valid image files (JPG, PNG, WEBP)");
      return;
    }

    try {
      setIsUploadingImage(true);
      toast.info(
        validFiles.length > 1
          ? `Uploading ${validFiles.length} photos to Supabase Storage...`
          : "Uploading image to Supabase Storage...",
        { duration: 3000 }
      );

      const uploadedUrls: string[] = [];
      for (const file of validFiles) {
        const publicUrl = await uploadProductImage(file);
        uploadedUrls.push(publicUrl);
      }

      setFormImages((prev) => [...prev, ...uploadedUrls]);
      toast.success(
        uploadedUrls.length > 1
          ? `${uploadedUrls.length} photos uploaded successfully!`
          : "Image uploaded successfully!"
      );
    } catch (err: any) {
      toast.error(
        `Image upload failed: ${err.message || "Storage error"}. You can also paste an image URL.`
      );
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = newImageUrlInput.trim();
    if (!trimmed) return;
    setFormImages((prev) => [...prev, trimmed]);
    setNewImageUrlInput("");
  };

  const handleRemoveImage = (index: number) => {
    setFormImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSetCoverImage = (index: number) => {
    setFormImages((prev) => {
      if (index <= 0 || index >= prev.length) return prev;
      const selected = prev[index];
      return [selected, ...prev.filter((_, idx) => idx !== index)];
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      toast.error("Please enter a garment title");
      return;
    }
    const priceNum = parseFloat(formPrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      toast.error("Please enter a valid selling price");
      return;
    }
    if (formSizes.length === 0) {
      toast.error("Please select at least one available size");
      return;
    }

    const compareNum = formComparePrice ? parseFloat(formComparePrice) : null;
    const pendingUrl = newImageUrlInput.trim();
    const combinedUrls = pendingUrl
      ? [...formImages, pendingUrl]
      : [...formImages];
    const finalUrls =
      combinedUrls.length > 0 ? combinedUrls : ["/images/5-sleeve/1.jpeg"];

    const builtImages = finalUrls.map((url, idx) => ({
      id: `img-${Date.now()}-${idx}`,
      url,
      alt: formName.trim(),
      sort_order: idx + 1,
    }));

    // Order selected sizes consistently
    const orderedSizes = [
      ...ALL_SIZE_OPTIONS.filter((s) => formSizes.includes(s)),
      ...formSizes.filter((s) => !ALL_SIZE_OPTIONS.includes(s)),
    ];

    const prodKey = (editingProduct?.id || `PROD-${Date.now()}`).toUpperCase();
    const builtVariants = orderedSizes.map((sz) => {
      const existing = editingProduct?.variants.find((v) => v.size === sz);
      const isAvailable = formInStock && !formSoldOutSizes.includes(sz);
      return {
        id: existing?.id || `var-${Date.now()}-${sz.toLowerCase().replace(/\s+/g, "")}`,
        size: sz,
        color: existing?.color || "Default",
        color_hex: existing?.color_hex || "#000000",
        sku: existing?.sku || `${prodKey}-${sz.replace(/\s+/g, "")}`,
        stock: isAvailable ? (existing && existing.stock > 0 ? existing.stock : 15) : 0,
      };
    });

    setIsSubmitting(true);

    try {
      if (editingProduct) {
        // Update existing
        await updateProduct(editingProduct.id, {
          name: formName.trim(),
          price: priceNum,
          compare_at_price: compareNum,
          category_id: formCategory,
          fabric: formFabric.trim(),
          description: formDescription.trim(),
          variants: builtVariants,
          images: builtImages,
        });
        setEditingProduct(null);
      } else {
        // Add new product
        await addProduct({
          name: formName.trim(),
          price: priceNum,
          compare_at_price: compareNum,
          category_id: formCategory,
          fabric: formFabric.trim(),
          description: formDescription.trim(),
          variants: builtVariants,
          images: builtImages,
        });
        setIsAddModalOpen(false);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = (id: string, name: string) => {
    if (window.confirm(`Permanently remove "${name}" from store catalog?`)) {
      deleteProduct(id);
    }
  };

  const handleSeedMockData = async () => {
    if (
      window.confirm(
        "Sync current 41 catalog products to your Supabase cloud database? This will ensure all existing garments are saved in Supabase."
      )
    ) {
      await seedMockProductsToSupabase();
    }
  };

  const handleUpdateOrderStatus = (orderId: string, nextStatus: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
    );
    toast.success(`Order ${orderId} marked as ${nextStatus.toUpperCase()}`);
  };

  // Filtered products list
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.fabric?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory =
      selectedCategory === "all" || p.category_id === selectedCategory;

    const isOutOfStock = p.variants.length > 0 && p.variants.every((v) => v.stock <= 0);

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && p.is_active) ||
      (statusFilter === "archived" && !p.is_active) ||
      (statusFilter === "out_of_stock" && isOutOfStock);

    return matchesSearch && matchesCategory && matchesStatus;
  });

  // --- ACCESS GUARD: NOT LOGGED IN ---
  if (!user) {
    return (
      <div className="min-h-[85vh] flex items-center justify-center px-4 bg-bg text-ink">
        <div className="max-w-md w-full border border-hair bg-paper p-8 text-center shadow-subtle">
          <div className="w-12 h-12 rounded-full bg-ink/5 border border-hair flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-6 h-6 text-ink" />
          </div>
          <span className="font-mono text-[11px] text-muted uppercase tracking-mono block mb-1">
            (Studio Admin Restricted)
          </span>
          <h1 className="font-display font-extrabold text-2xl uppercase tracking-tight text-ink mb-2">
            Operations Portal
          </h1>
          <p className="text-sm text-muted font-body mb-6 leading-relaxed">
            Please sign in with your authorized Google Admin account to manage garments, inventory, and rates.
          </p>

          <button
            onClick={() => signInWithGoogle()}
            disabled={authLoading}
            className="w-full py-3.5 bg-ink text-white font-mono text-xs uppercase tracking-mono hover:bg-ink/90 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {authLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="currentColor"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="currentColor"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
            )}
            Sign In with Google Admin
          </button>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted hover:text-ink mt-6 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Return to Customer Storefront
          </Link>
        </div>
      </div>
    );
  }

  // --- ACCESS GUARD: LOGGED IN BUT NOT ADMIN ---
  if (!isAdmin) {
    return (
      <div className="min-h-[85vh] flex items-center justify-center px-4 bg-bg text-ink">
        <div className="max-w-md w-full border border-hair bg-paper p-8 text-center shadow-subtle">
          <div className="w-12 h-12 rounded-full bg-red/10 border border-red/20 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-6 h-6 text-red" />
          </div>
          <span className="font-mono text-[11px] text-red uppercase tracking-mono block mb-1">
            Access Restricted
          </span>
          <h1 className="font-display font-extrabold text-2xl uppercase tracking-tight text-ink mb-2">
            Unauthorized Account
          </h1>
          <p className="text-sm text-muted font-body mb-2 leading-relaxed">
            Signed in as <span className="font-mono font-bold text-ink">{user.email}</span>.
          </p>
          <p className="text-xs text-muted mb-6 leading-relaxed">
            This Google account does not have Studio Manager permissions. Please sign in with the designated owner address.
          </p>

          <div className="flex flex-col gap-2.5">
            <button
              onClick={() => signOut()}
              className="w-full py-3 bg-ink text-white font-mono text-xs uppercase tracking-mono hover:bg-ink/90 cursor-pointer"
            >
              Sign Out & Switch Account
            </button>
            <Link
              href="/"
              className="w-full py-3 border border-hair text-ink font-mono text-xs uppercase tracking-mono hover:bg-tile transition-colors"
            >
              Back to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // --- AUTHORIZED ADMIN VIEW ---
  return (
    <div className="min-h-[100dvh] pb-24 bg-bg text-ink">
      {/* Top Admin Header */}
      <div className="pt-8 sm:pt-12 pb-6 border-b border-hair bg-paper/50">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-2 h-2 rounded-full bg-green animate-pulse" />
                <span className="font-mono text-[11px] text-green uppercase tracking-mono font-bold">
                  Studio Admin Verified
                </span>
                <span className="font-mono text-[11px] text-muted">({user.email})</span>
              </div>
              <h1 className="font-display font-extrabold text-[clamp(28px,4vw,54px)] leading-none tracking-tight uppercase text-ink">
                Operations Portal
              </h1>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={handleOpenAddModal}
                className="px-4 py-2.5 bg-ink text-white font-mono text-xs uppercase tracking-mono hover:bg-ink/90 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" /> Add New Garment
              </button>

              <button
                onClick={handleSeedMockData}
                className="px-3.5 py-2.5 border border-hair bg-white hover:bg-tile text-ink font-mono text-xs uppercase tracking-mono transition-all flex items-center gap-1.5 cursor-pointer"
                title="Seed 41 mock garments into Supabase database"
              >
                <CloudUpload className="w-3.5 h-3.5 text-muted" /> Sync Catalog to DB
              </button>

              <Link
                href="/"
                target="_blank"
                className="px-3 py-2.5 border border-hair hover:bg-tile text-muted hover:text-ink font-mono text-xs uppercase tracking-mono transition-all flex items-center gap-1"
              >
                View Live Site <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-6 font-mono text-xs pt-6 mt-4 border-t border-hair/60">
            <button
              onClick={() => setActiveTab("products")}
              className={`pb-2 hover:text-ink cursor-pointer border-b-2 transition-all ${
                activeTab === "products"
                  ? "border-ink text-ink font-bold"
                  : "border-transparent text-muted"
              }`}
            >
              Catalog Inventory ({products.length})
            </button>
            <button
              onClick={() => setActiveTab("orders")}
              className={`pb-2 hover:text-ink cursor-pointer border-b-2 transition-all ${
                activeTab === "orders"
                  ? "border-ink text-ink font-bold"
                  : "border-transparent text-muted"
              }`}
            >
              Inbound Orders ({orders.length})
            </button>
            <button
              onClick={() => setActiveTab("sync")}
              className={`pb-2 hover:text-ink cursor-pointer border-b-2 transition-all ${
                activeTab === "sync"
                  ? "border-ink text-ink font-bold"
                  : "border-transparent text-muted"
              }`}
            >
              Cloud & Storage Status
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 pt-8">
        {/* ================= PRODUCTS TAB ================= */}
        {activeTab === "products" && (
          <div className="space-y-6">
            {/* Filter Bar */}
            <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 items-stretch sm:items-center justify-between bg-paper p-3 border border-hair">
              {/* Search */}
              <div className="relative w-full sm:flex-1">
                <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search name, fabric, or slug..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white border border-hair pl-9 pr-3 py-2 font-mono text-xs text-ink placeholder:text-muted focus:outline-none focus:border-ink"
                />
              </div>

              <div className="grid grid-cols-2 sm:flex gap-2.5">
                {/* Category Select */}
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full sm:w-auto bg-white border border-hair px-2.5 sm:px-3 py-2 font-mono text-xs text-ink focus:outline-none cursor-pointer"
                >
                  <option value="all">All Categories ({products.length})</option>
                  {MOCK_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>

                {/* Status Select */}
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="w-full sm:w-auto bg-white border border-hair px-2.5 sm:px-3 py-2 font-mono text-xs text-ink focus:outline-none cursor-pointer"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active Only</option>
                  <option value="archived">Archived / Hidden</option>
                  <option value="out_of_stock">Out of Stock</option>
                </select>
              </div>
            </div>

            {/* Mobile Card List (Zero Horizontal Scroll) */}
            <div className="md:hidden space-y-3">
              {filteredProducts.length === 0 ? (
                <div className="border border-hair bg-white py-12 text-center text-muted font-mono text-xs">
                  No garments match the current filters.
                </div>
              ) : (
                filteredProducts.map((p) => {
                  const imgUrl = p.images?.[0]?.url || "/images/5-sleeve/1.jpeg";
                  const isInStock =
                    p.variants.length === 0 || p.variants.some((v) => v.stock > 0);
                  return (
                    <div
                      key={p.id}
                      className={`border border-hair bg-white p-3.5 space-y-3 shadow-subtle ${
                        !p.is_active ? "opacity-70 bg-tile/20" : ""
                      }`}
                    >
                      {/* Top: Photo + Details */}
                      <div className="flex gap-3 items-start">
                        <div className="relative w-16 h-20 bg-tile border border-hair overflow-hidden flex-shrink-0">
                          <Image
                            src={imgUrl}
                            alt={p.name}
                            fill
                            sizes="64px"
                            className="object-cover"
                            unoptimized
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-bold text-ink text-sm leading-snug line-clamp-2">
                              {p.name}
                            </h3>
                          </div>
                          <span className="font-mono text-[10px] text-muted uppercase block mt-0.5">
                            {p.category_id.replace("cat-", "").replace("-", " ")}
                          </span>
                          <div className="flex items-baseline gap-2 mt-1 font-mono">
                            <span className="font-bold text-sm text-ink">
                              {formatPrice(p.price)}
                            </span>
                            {p.compare_at_price && (
                              <span className="line-through text-muted text-[11px]">
                                {formatPrice(p.compare_at_price)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Sizes Strip */}
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {p.variants && p.variants.length > 0 ? (
                          p.variants.map((v) => (
                            <span
                              key={v.id || v.size}
                              className={`px-1.5 py-0.5 font-mono text-[10px] border ${
                                v.stock > 0
                                  ? "border-hair bg-paper text-ink"
                                  : "border-hair bg-tile text-muted line-through opacity-50"
                              }`}
                            >
                              {v.size}
                            </span>
                          ))
                        ) : (
                          <span className="font-mono text-[10px] text-muted">No sizes</span>
                        )}
                      </div>

                      {/* Action Row (Fits 100% inside mobile screen) */}
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-hair/60 font-mono text-[11px]">
                        <button
                          onClick={() => toggleProductStock(p.id)}
                          className={`py-2 px-2 uppercase tracking-mono border flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                            isInStock
                              ? "bg-white border-hair text-ink"
                              : "bg-red/10 border-red/30 text-red font-bold"
                          }`}
                        >
                          {isInStock ? (
                            <>
                              <PackageCheck className="w-3.5 h-3.5 text-green" /> In Stock
                            </>
                          ) : (
                            <>
                              <PackageX className="w-3.5 h-3.5 text-red" /> Out of Stock
                            </>
                          )}
                        </button>

                        <button
                          onClick={() => toggleProductActive(p.id)}
                          className={`py-2 px-2 uppercase tracking-mono border flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                            p.is_active
                              ? "bg-green/10 border-green/30 text-green"
                              : "bg-ink/5 border-hair text-muted"
                          }`}
                        >
                          {p.is_active ? (
                            <>
                              <Eye className="w-3.5 h-3.5" /> Live
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3.5 h-3.5" /> Archived
                            </>
                          )}
                        </button>

                        <button
                          onClick={() => handleOpenEditModal(p)}
                          className="py-2 px-2 bg-ink text-white border border-ink uppercase tracking-mono flex items-center justify-center gap-1.5 cursor-pointer active:scale-98 font-bold"
                        >
                          <Edit2 className="w-3.5 h-3.5" /> Edit Details
                        </button>

                        <button
                          onClick={() => handleDelete(p.id, p.name)}
                          className="py-2 px-2 border border-hair text-muted hover:text-red hover:border-red/40 uppercase tracking-mono flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop Catalog Table */}
            <div className="hidden md:block border border-hair bg-white overflow-x-auto shadow-subtle">
              <table className="w-full text-left border-collapse font-body text-xs">
                <thead>
                  <tr className="border-b border-hair bg-paper font-mono text-[11px] text-muted uppercase tracking-mono">
                    <th className="py-3 px-4">Garment</th>
                    <th className="py-3 px-4">Category & Sizes</th>
                    <th className="py-3 px-4">Price</th>
                    <th className="py-3 px-4">Stock</th>
                    <th className="py-3 px-4">Visibility</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hair">
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-muted font-mono text-xs">
                        No garments match the current filters.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((p) => {
                      const imgUrl = p.images?.[0]?.url || "/images/5-sleeve/1.jpeg";
                      const isInStock =
                        p.variants.length === 0 || p.variants.some((v) => v.stock > 0);
                      return (
                        <tr
                          key={p.id}
                          className={`hover:bg-tile/40 transition-colors ${
                            !p.is_active ? "opacity-60 bg-tile/20" : ""
                          }`}
                        >
                          {/* Image & Title */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className="relative w-12 h-14 bg-tile border border-hair overflow-hidden flex-shrink-0">
                                <Image
                                  src={imgUrl}
                                  alt={p.name}
                                  fill
                                  sizes="48px"
                                  className="object-cover"
                                  unoptimized
                                />
                              </div>
                              <div>
                                <h3 className="font-bold text-ink text-sm leading-tight">
                                  {p.name}
                                </h3>
                                <span className="font-mono text-[10px] text-muted block mt-0.5">
                                  {p.fabric || "Premium Cotton"}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Category & Sizes */}
                          <td className="py-3.5 px-4 font-mono text-[11px] text-ink">
                            <span className="capitalize block">
                              {p.category_id.replace("cat-", "").replace("-", " ")}
                            </span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {p.variants && p.variants.length > 0 ? (
                                p.variants.map((v) => (
                                  <span
                                    key={v.id || v.size}
                                    className={`px-1.5 py-0.5 text-[9px] border ${
                                      v.stock > 0
                                        ? "border-hair bg-paper text-ink"
                                        : "border-hair bg-tile text-muted line-through opacity-50"
                                    }`}
                                  >
                                    {v.size}
                                  </span>
                                ))
                              ) : (
                                <span className="text-[10px] text-muted">No sizes</span>
                              )}
                            </div>
                          </td>

                          {/* Price */}
                          <td className="py-3.5 px-4 font-mono">
                            <span className="font-bold text-ink">{formatPrice(p.price)}</span>
                            {p.compare_at_price && (
                              <span className="line-through text-muted text-[11px] block">
                                {formatPrice(p.compare_at_price)}
                              </span>
                            )}
                          </td>

                          {/* Stock Status Toggle */}
                          <td className="py-3.5 px-4">
                            <button
                              onClick={() => toggleProductStock(p.id)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono uppercase tracking-mono border transition-all cursor-pointer whitespace-nowrap ${
                                isInStock
                                  ? "bg-white border-hair text-ink hover:bg-tile"
                                  : "bg-red/10 border-red/30 text-red font-bold hover:bg-red/20"
                              }`}
                              title="Click to toggle In Stock / Out of Stock"
                            >
                              {isInStock ? (
                                <>
                                  <PackageCheck className="w-3 h-3 text-green" /> In Stock
                                </>
                              ) : (
                                <>
                                  <PackageX className="w-3 h-3 text-red" /> Out of Stock
                                </>
                              )}
                            </button>
                          </td>

                          {/* Status */}
                          <td className="py-3.5 px-4">
                            <button
                              onClick={() => toggleProductActive(p.id)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono uppercase tracking-mono border transition-all cursor-pointer ${
                                p.is_active
                                  ? "bg-green/10 border-green/30 text-green"
                                  : "bg-ink/5 border-hair text-muted"
                              }`}
                              title="Click to toggle store visibility"
                            >
                              {p.is_active ? (
                                <>
                                  <Eye className="w-3 h-3" /> Live
                                </>
                              ) : (
                                <>
                                  <EyeOff className="w-3 h-3" /> Archived
                                </>
                              )}
                            </button>
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-2 font-mono text-xs">
                              <button
                                onClick={() => handleOpenEditModal(p)}
                                className="px-2.5 py-1 border border-hair hover:bg-ink hover:text-white transition-colors cursor-pointer flex items-center gap-1"
                              >
                                <Edit2 className="w-3 h-3" /> Edit
                              </button>
                              <button
                                onClick={() => handleDelete(p.id, p.name)}
                                className="px-2.5 py-1 border border-hair text-muted hover:text-red hover:border-red/40 transition-colors cursor-pointer"
                                title="Delete garment"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= ORDERS TAB ================= */}
        {activeTab === "orders" && (
          <div className="space-y-4">
            <span className="font-mono text-xs text-muted uppercase tracking-mono block">
              Inbound Customer Dispatches
            </span>
            <div className="border border-hair bg-white divide-y divide-hair shadow-subtle font-mono text-xs">
              {orders.map((o) => (
                <div
                  key={o.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-ink">{o.id}</span>
                      <span className="font-body font-bold text-ink">{o.customer}</span>
                      <span className="text-muted">({o.phone})</span>
                    </div>
                    <span className="text-muted text-[11px] block mt-0.5">
                      {o.itemsCount} items • {formatPrice(o.total)} via {o.payment} • {o.date}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-muted uppercase tracking-mono text-[10px]">Status:</span>
                    {["confirmed", "shipped", "delivered"].map((st) => (
                      <button
                        key={st}
                        onClick={() => handleUpdateOrderStatus(o.id, st)}
                        className={`uppercase text-[11px] px-2.5 py-1 border cursor-pointer transition-all ${
                          o.status === st
                            ? "border-ink bg-ink text-white font-bold"
                            : "border-hair text-muted hover:text-ink"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= CLOUD & SYNC TAB ================= */}
        {activeTab === "sync" && (
          <div className="max-w-2xl bg-white border border-hair p-6 sm:p-8 space-y-6 shadow-subtle font-mono text-xs">
            <div>
              <span className="text-muted uppercase tracking-mono block mb-1">
                (Database & Cloud Status)
              </span>
              <h2 className="font-display font-extrabold text-2xl uppercase tracking-tight text-ink">
                Supabase Synchronization
              </h2>
            </div>

            <div className="space-y-4 border-t border-hair pt-4">
              <div className="flex items-center justify-between py-2 border-b border-hair">
                <span className="text-muted">Storage Bucket</span>
                <span className="font-bold text-ink">product-images (Supabase)</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-hair">
                <span className="text-muted">Products in Local Cache</span>
                <span className="font-bold text-ink">{products.length} garments</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-hair">
                <span className="text-muted">Active Admin Account</span>
                <span className="font-bold text-green">{user.email}</span>
              </div>
            </div>

            <div className="bg-paper p-4 border border-hair space-y-2">
              <div className="flex items-center gap-2 text-ink font-bold">
                <Sparkles className="w-4 h-4 text-ink" /> Initial Catalog Sync
              </div>
              <p className="text-muted leading-relaxed font-body text-xs">
                If your Supabase database table was just created, click the button below to upload all
                41 initial mock garments into Supabase with one click.
              </p>
              <button
                onClick={handleSeedMockData}
                disabled={isSyncing}
                className="mt-2 px-4 py-2 bg-ink text-white font-mono text-xs uppercase tracking-mono hover:bg-ink/90 cursor-pointer flex items-center gap-2"
              >
                {isSyncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CloudUpload className="w-3.5 h-3.5" />}
                Sync 41 Garments to Supabase
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ================= MODAL: ADD / EDIT GARMENT ================= */}
      {(isAddModalOpen || editingProduct) && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-hidden">
          <div className="bg-white border-t sm:border border-hair w-full max-w-xl h-[92dvh] sm:h-auto sm:max-h-[90vh] flex flex-col overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            {/* Sticky Modal Header */}
            <div className="flex items-center justify-between px-4 py-3.5 sm:px-8 sm:py-5 border-b border-hair bg-white shrink-0">
              <div>
                <span className="font-mono text-[10px] text-muted uppercase tracking-mono block">
                  {editingProduct ? "(Editing Existing Garment)" : "(New Product Drop)"}
                </span>
                <h2 className="font-display font-extrabold text-xl sm:text-2xl uppercase tracking-tight text-ink">
                  {editingProduct ? "Edit Garment Details" : "Add New Garment"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingProduct(null);
                }}
                className="p-2 text-muted hover:text-ink cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Modal Form */}
            <form
              onSubmit={handleSaveProduct}
              className="flex flex-col flex-1 overflow-hidden font-mono text-xs"
            >
              <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 sm:px-8 sm:py-6 space-y-4">
              {/* Product Title */}
              <div>
                <label className="block text-muted uppercase tracking-mono text-[10px] mb-1">
                  Garment Name / Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Heavy Boxy Oversized Tee"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full bg-paper border border-hair px-3 py-2.5 text-ink font-body text-sm focus:outline-none focus:border-ink"
                />
              </div>

              {/* Price & Compare Price */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-muted uppercase tracking-mono text-[10px] mb-1">
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="799"
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    className="w-full bg-paper border border-hair px-3 py-2 text-ink font-bold focus:outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="block text-muted uppercase tracking-mono text-[10px] mb-1">
                    Original / MRP (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="1499"
                    value={formComparePrice}
                    onChange={(e) => setFormComparePrice(e.target.value)}
                    className="w-full bg-paper border border-hair px-3 py-2 text-ink focus:outline-none focus:border-ink"
                  />
                </div>
              </div>

              {/* Category */}
              <div>
                <label className="block text-muted uppercase tracking-mono text-[10px] mb-1">
                  Category *
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => handleCategoryFormChange(e.target.value)}
                  className="w-full bg-paper border border-hair px-3 py-2.5 text-ink focus:outline-none focus:border-ink cursor-pointer"
                >
                  {MOCK_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.slug})
                    </option>
                  ))}
                </select>
              </div>

              {/* Stock Status & Size Checkboxes */}
              <div className="border border-hair bg-paper p-4 space-y-4">
                {/* Master In Stock / Out of Stock Button */}
                <div>
                  <label className="block text-ink font-bold uppercase tracking-mono text-[11px] mb-2">
                    Inventory Stock Status
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFormInStock(true)}
                      className={`py-2 px-3 border font-mono text-xs uppercase tracking-mono flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                        formInStock
                          ? "bg-ink text-white border-ink font-bold shadow-xs"
                          : "bg-white text-muted border-hair hover:text-ink"
                      }`}
                    >
                      <PackageCheck className="w-3.5 h-3.5" />
                      In Stock
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormInStock(false)}
                      className={`py-2 px-3 border font-mono text-xs uppercase tracking-mono flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                        !formInStock
                          ? "bg-red text-white border-red font-bold shadow-xs"
                          : "bg-white text-muted border-hair hover:text-red"
                      }`}
                    >
                      <PackageX className="w-3.5 h-3.5" />
                      Out of Stock
                    </button>
                  </div>
                </div>

                {/* Available Sizes Checkboxes */}
                <div className="pt-3 border-t border-hair/70 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="block text-ink font-bold uppercase tracking-mono text-[11px]">
                      Available Sizes * (Only checked sizes show on site)
                    </label>
                    <div className="flex items-center gap-2 text-[10px]">
                      <button
                        type="button"
                        onClick={() => {
                          setFormSizes(["S", "M", "L", "XL"]);
                          setFormSoldOutSizes([]);
                        }}
                        className="underline text-muted hover:text-ink cursor-pointer"
                      >
                        S–XL
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFormSizes(["30", "32", "34", "36"]);
                          setFormSoldOutSizes([]);
                        }}
                        className="underline text-muted hover:text-ink cursor-pointer"
                      >
                        30–36
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFormSizes([]);
                          setFormSoldOutSizes([]);
                        }}
                        className="underline text-muted hover:text-red cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  {/* Tops / Hoodies / Shirts Sizes */}
                  <div>
                    <span className="text-[10px] text-muted uppercase block mb-1.5">
                      Apparel Sizes
                    </span>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {TOP_SIZE_OPTIONS.map((sz) => {
                        const checked = formSizes.includes(sz);
                        return (
                          <label
                            key={sz}
                            className={`flex items-center justify-center gap-1.5 py-2 px-2 border cursor-pointer select-none transition-all ${
                              checked
                                ? "bg-ink text-white border-ink font-bold"
                                : "bg-white text-ink border-hair hover:bg-tile"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => handleToggleSizeCheckbox(sz)}
                              className="sr-only"
                            />
                            <span
                              className={`w-3.5 h-3.5 border flex items-center justify-center text-[10px] ${
                                checked
                                  ? "border-white bg-white text-ink"
                                  : "border-muted/50 bg-white"
                              }`}
                            >
                              {checked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                            </span>
                            <span>{sz}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Waist / Pants + Free Size */}
                  <div>
                    <span className="text-[10px] text-muted uppercase block mb-1.5">
                      Waist / Pants &amp; One-Size
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {[...WAIST_SIZE_OPTIONS, ...OTHER_SIZE_OPTIONS].map((sz) => {
                        const checked = formSizes.includes(sz);
                        return (
                          <label
                            key={sz}
                            className={`flex items-center justify-center gap-1.5 py-1.5 px-2.5 border cursor-pointer select-none transition-all ${
                              checked
                                ? "bg-ink text-white border-ink font-bold"
                                : "bg-white text-ink border-hair hover:bg-tile"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => handleToggleSizeCheckbox(sz)}
                              className="sr-only"
                            />
                            <span
                              className={`w-3.5 h-3.5 border flex items-center justify-center text-[10px] ${
                                checked
                                  ? "border-white bg-white text-ink"
                                  : "border-muted/50 bg-white"
                              }`}
                            >
                              {checked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                            </span>
                            <span>{sz}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Per-Size Stock Toggle (when In Stock is selected) */}
                  {formInStock && formSizes.length > 0 && (
                    <div className="pt-2 border-t border-hair/60">
                      <span className="text-[10px] text-muted block mb-1.5">
                        Optional: Tap a selected size to mark just that size Out of Stock
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {ALL_SIZE_OPTIONS.filter((s) => formSizes.includes(s)).map((sz) => {
                          const isSoldOut = formSoldOutSizes.includes(sz);
                          return (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => handleToggleSingleSizeStock(sz)}
                              className={`px-2 py-1 text-[10px] border cursor-pointer transition-all ${
                                isSoldOut
                                  ? "border-red/40 bg-red/10 text-red line-through"
                                  : "border-green/30 bg-green/10 text-green font-bold"
                              }`}
                              title={isSoldOut ? "Click to mark size In Stock" : "Click to mark size Sold Out"}
                            >
                              {sz} {isSoldOut ? "(Sold Out)" : "✓"}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Image Upload / URL Section (Multi-Image Gallery) */}
              <div className="border border-hair bg-paper p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-ink font-bold uppercase tracking-mono text-[11px]">
                    Garment Photography ({formImages.length} {formImages.length === 1 ? "Photo" : "Photos"})
                  </label>
                  <span className="text-[10px] text-muted">
                    #1 is main cover • #2 shows on hover
                  </span>
                </div>

                {/* Multi-Image Preview Grid */}
                {formImages.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 pt-1">
                    {formImages.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="relative group aspect-[4/5] bg-tile border border-hair overflow-hidden"
                      >
                        <Image
                          src={url}
                          alt={`Garment preview ${idx + 1}`}
                          fill
                          sizes="110px"
                          className="object-cover"
                          unoptimized
                        />
                        {/* Cover / Index Badge */}
                        <div className="absolute top-1 left-1 z-10">
                          {idx === 0 ? (
                            <span className="px-1.5 py-0.5 bg-ink text-white text-[9px] font-bold uppercase">
                              Cover
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSetCoverImage(idx)}
                              className="px-1.5 py-0.5 bg-white/90 hover:bg-ink hover:text-white text-ink text-[9px] font-bold uppercase border border-hair cursor-pointer transition-colors"
                              title="Make this the main cover photo"
                            >
                              Set Cover
                            </button>
                          )}
                        </div>
                        {/* Remove Button */}
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          className="absolute top-1 right-1 z-10 w-5 h-5 bg-white/90 hover:bg-red hover:text-white text-ink flex items-center justify-center border border-hair cursor-pointer transition-colors"
                          title="Remove photo"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Upload Multiple Button */}
                <div className="flex flex-col sm:flex-row items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageFileChange}
                    className="hidden"
                    id="admin-image-upload"
                  />
                  <label
                    htmlFor="admin-image-upload"
                    className="w-full sm:w-auto px-4 py-2 border border-hair bg-white hover:bg-tile text-ink text-center cursor-pointer flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {isUploadingImage ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    Upload Photos (Select 1 or More)
                  </label>
                  <span className="text-muted text-[10px]">or paste link &amp; add below</span>
                </div>

                {/* URL input + Add button */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    placeholder="https://... or /images/5-sleeve/1.jpeg"
                    value={newImageUrlInput}
                    onChange={(e) => setNewImageUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddImageUrl();
                      }
                    }}
                    className="w-full sm:flex-1 bg-white border border-hair px-3 py-2 text-ink text-[11px] focus:outline-none focus:border-ink"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="w-full sm:w-auto px-3 py-2 border border-hair bg-white hover:bg-ink hover:text-white text-ink font-mono text-[11px] uppercase cursor-pointer transition-colors shrink-0"
                  >
                    + Add URL
                  </button>
                </div>
              </div>

              {/* Fabric Specification */}
              <div>
                <label className="block text-muted uppercase tracking-mono text-[10px] mb-1">
                  Fabric & GSM
                </label>
                <input
                  type="text"
                  placeholder="e.g. 240 GSM Supercombed Heavy Cotton"
                  value={formFabric}
                  onChange={(e) => setFormFabric(e.target.value)}
                  className="w-full bg-paper border border-hair px-3 py-2 text-ink focus:outline-none focus:border-ink"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-muted uppercase tracking-mono text-[10px] mb-1">
                  Fit & Cut Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="Boxy silhouette with tailored drop shoulders..."
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full bg-paper border border-hair px-3 py-2 text-ink font-body text-xs focus:outline-none focus:border-ink"
                />
              </div>
              </div>

              {/* Sticky Modal Footer */}
              <div className="flex items-center justify-end gap-2.5 px-4 py-3 sm:px-8 sm:py-4 border-t border-hair bg-white shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingProduct(null);
                  }}
                  className="flex-1 sm:flex-none px-4 py-2.5 border border-hair text-muted hover:text-ink cursor-pointer uppercase tracking-mono text-center"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-[2] sm:flex-none px-6 py-2.5 bg-ink text-white font-bold uppercase tracking-mono hover:bg-ink/90 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  {editingProduct ? "Save Changes" : "Publish Garment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
