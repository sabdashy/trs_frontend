/**
 * TransactionCreatePage — Buat transaksi baru + operational costs.
 *
 * Aturan bisnis cost (sama dengan TransactionEditPage):
 *   - Hanya 2 jenis cost: shipping (fixed) & packaging (per_qty)
 *   - Calculation type otomatis ditentukan oleh cost type
 *   - Maksimal 2 cost per transaksi
 *
 * Perbedaan utama dengan EditPage:
 *   - Tidak ada id (transaksi baru)
 *   - Ada field transaction_date (di Edit tidak diubah sekali create)
 *   - Pakai createTransaction, bukan updateTransaction
 *
 * Catatan refactor: COST_TYPE_RULES, CostRow, dll diduplikasi dengan EditPage.
 * Kalau mau DRY di iterasi mendatang, extract ke src/utils/ + src/components/transactions/.
 */

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createTransaction } from "../services/transactionService";
import { getProducts } from "../services/productService";
import { getCustomersDropdown } from "../services/customerService";
import { getExpeditionsDropdown } from "../services/expeditionService";
import { useToast } from "../components/ui/ToastProvider";
import { Skeleton } from "../components/ui/Skeleton";
import { formatRupiah, todayISO } from "../utils/format";
import {
    buildCost,
    COST_TYPE_RULES,
    MAX_COSTS,
    nextCostType,
} from "../utils/transactionCosts";
import { CostRow } from "../components/transactions/CostRow";

// Helper & component dipindah ke shared module (sama dengan TransactionEditPage).

// ─── MAIN COMPONENT ─────────────────────────────────────────────────────

function TransactionCreatePage() {
    const navigate = useNavigate();
    const toast = useToast();

    const [products, setProducts] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [expeditions, setExpeditions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState({});

    // Default transaction_date = hari ini.
    // expedition_id default kosong — user pilih dari dropdown (akan auto-set
    // ke expedition pertama setelah fetch selesai).
    const [form, setForm] = useState({
        product_id: "",
        customer_id: "",
        qty: 1,
        tax_percentage: 11,
        transaction_date: todayISO(),
        expedition_id: "",
    });

    const [costs, setCosts] = useState([]);

    // ─── FETCH PRODUCTS + CUSTOMERS (paralel) ───────────────────────────
    useEffect(() => {
        (async () => {
            try {
                // Promise.all = fetch dua endpoint paralel, lebih cepat dari sequential
                const [productsRes, customersRes, expeditionsRes] =
                    await Promise.all([
                        getProducts(),
                        getCustomersDropdown(),
                        getExpeditionsDropdown(),
                    ]);
                setProducts(productsRes.data);
                setCustomers(customersRes.data);
                setExpeditions(expeditionsRes.data);

                // Auto-pilih product pertama + expedition pertama supaya form
                // tidak kosong (kecuali customer — biar user sadar pilih).
                setForm((f) => ({
                    ...f,
                    product_id: productsRes.data[0]?.id ?? "",
                    expedition_id: expeditionsRes.data[0]?.id ?? "",
                }));
            } catch (error) {
                console.log(error);
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    // ─── COST HANDLERS ──────────────────────────────────────────────────

    const addCost = () => {
        if (costs.length >= MAX_COSTS) return;
        setCosts([...costs, buildCost(nextCostType(costs))]);
    };

    const removeCost = (index) => {
        setCosts(costs.filter((_, i) => i !== index));
    };

    const updateCost = (index, field, value) => {
        setCosts(
            costs.map((c, i) => {
                if (i !== index) return c;
                const updated = { ...c, [field]: value };
                if (field === "cost_type") {
                    updated.calculation_type = COST_TYPE_RULES[value];
                }
                return updated;
            })
        );
    };

    // ─── LIVE PREVIEW ───────────────────────────────────────────────────
    // Beda dengan Edit: di Create, selling_price diambil dari product yang dipilih
    // (snapshot otomatis). Backend juga snapshot, jadi UI tampilkan dari product.
    const preview = useMemo(() => {
        const qty = Number(form.qty) || 0;
        const taxPercentage = Number(form.tax_percentage) || 0;

        const product = products.find(
            (p) => p.id === Number(form.product_id)
        );
        const sellingPrice = product ? Number(product.selling_price) : 0;
        const purchasePrice = product ? Number(product.purchase_price) : 0;

        const subtotal = qty * sellingPrice;
        const taxAmount = subtotal * (taxPercentage / 100);
        const purchaseCost = purchasePrice * qty;

        const totalCost = costs.reduce((sum, cost) => {
            const amount = Number(cost.amount) || 0;
            return cost.calculation_type === "fixed"
                ? sum + amount
                : sum + amount * qty;
        }, 0);

        const profit = subtotal - purchaseCost - taxAmount - totalCost;

        return { subtotal, taxAmount, totalCost, purchaseCost, profit, sellingPrice };
    }, [form, costs, products]);

    // ─── SUBMIT ─────────────────────────────────────────────────────────
    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setErrors({});
        try {
            await createTransaction({ ...form, costs });
            toast.success("Transaction created!");
            navigate("/dashboard/transactions");
        } catch (error) {
            console.log(error.response?.data);
            setErrors(error.response?.data?.errors ?? {});
            toast.error(error.response?.data?.message ?? "Gagal menyimpan transaksi.");
        } finally {
            setSubmitting(false);
        }
    };

    // ─── RENDER ─────────────────────────────────────────────────────────
    if (loading) {
        return <CreateFormSkeleton />;
    }

    const canAddCost = costs.length < MAX_COSTS;

    return (
        <div className="max-w-5xl mx-auto">
            {/* HEADER */}
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-3xl font-bold">Create Transaction</h1>
                <button
                    type="button"
                    onClick={() => navigate("/dashboard/transactions")}
                    className="text-gray-600 hover:text-black"
                >
                    ← Back
                </button>
            </div>

            <form
                onSubmit={handleSubmit}
                className="grid grid-cols-1 lg:grid-cols-3 gap-6"
            >
                {/* ─── LEFT — FORM FIELDS ───────────────────────── */}
                <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow space-y-5">
                    <h2 className="text-lg font-semibold border-b pb-3">
                        Transaction Details
                    </h2>

                    {/* CUSTOMER */}
                    <div>
                        <label className="block mb-2 text-sm font-medium">
                            Customer <span className="text-red-600">*</span>
                        </label>
                        {customers.length === 0 ? (
                            <div className="border border-yellow-300 bg-yellow-50 text-yellow-800 rounded-lg px-4 py-3 text-sm">
                                Belum ada customer.{" "}
                                <a
                                    href="/dashboard/customers/create"
                                    className="underline font-medium"
                                >
                                    Tambah customer dulu
                                </a>
                                .
                            </div>
                        ) : (
                            <select
                                className="w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black"
                                value={form.customer_id}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        customer_id: e.target.value,
                                    })
                                }
                            >
                                <option value="">— Pilih Customer —</option>
                                {customers.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name} ({c.phone})
                                    </option>
                                ))}
                            </select>
                        )}
                        {errors.customer_id && (
                            <p className="text-red-600 text-sm mt-1">
                                {errors.customer_id[0]}
                            </p>
                        )}
                    </div>

                    {/* PRODUCT */}
                    <div>
                        <label className="block mb-2 text-sm font-medium">
                            Product
                        </label>
                        <select
                            className="w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black"
                            value={form.product_id}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    product_id: e.target.value,
                                })
                            }
                        >
                            <option value="">— Pilih Product —</option>
                            {products.map((product) => (
                                <option key={product.id} value={product.id}>
                                    {product.name}
                                </option>
                            ))}
                        </select>
                        {/* Tampilkan selling_price product yang dipilih sebagai info */}
                        {preview.sellingPrice > 0 && (
                            <p className="text-xs text-gray-500 mt-1">
                                Selling price (snapshot):{" "}
                                <span className="font-medium">
                                    {formatRupiah(preview.sellingPrice)}
                                </span>
                            </p>
                        )}
                        {errors.product_id && (
                            <p className="text-red-600 text-sm mt-1">
                                {errors.product_id[0]}
                            </p>
                        )}
                    </div>

                    {/* QTY + TAX */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                            <label className="block mb-2 text-sm font-medium">
                                Qty
                            </label>
                            <input
                                type="number"
                                min="1"
                                className="w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black"
                                value={form.qty}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        qty: e.target.value,
                                    })
                                }
                            />
                            {errors.qty && (
                                <p className="text-red-600 text-sm mt-1">
                                    {errors.qty[0]}
                                </p>
                            )}
                        </div>
                        <div>
                            <label className="block mb-2 text-sm font-medium">
                                Tax Percentage (%)
                            </label>
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                className="w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black"
                                value={form.tax_percentage}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        tax_percentage: e.target.value,
                                    })
                                }
                            />
                            {errors.tax_percentage && (
                                <p className="text-red-600 text-sm mt-1">
                                    {errors.tax_percentage[0]}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* TRANSACTION DATE + EXPEDITION */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                            <label className="block mb-2 text-sm font-medium">
                                Transaction Date
                            </label>
                            <input
                                type="date"
                                className="w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black"
                                value={form.transaction_date}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        transaction_date: e.target.value,
                                    })
                                }
                            />
                            {errors.transaction_date && (
                                <p className="text-red-600 text-sm mt-1">
                                    {errors.transaction_date[0]}
                                </p>
                            )}
                        </div>
                        <div>
                            <label className="block mb-2 text-sm font-medium">
                                Ekspedisi
                            </label>
                            <select
                                className="w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black"
                                value={form.expedition_id}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        expedition_id: e.target.value,
                                    })
                                }
                            >
                                <option value="">— Pilih Ekspedisi —</option>
                                {expeditions.map((exp) => (
                                    <option key={exp.id} value={exp.id}>
                                        {exp.name}
                                    </option>
                                ))}
                            </select>
                            {errors.expedition_id && (
                                <p className="text-red-600 text-sm mt-1">
                                    {errors.expedition_id[0]}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* ─── OPERATIONAL COSTS ────────────────────── */}
                    <div className="pt-3 border-t">
                        <div className="flex items-center justify-between mb-3">
                            <div>
                                <h2 className="text-lg font-semibold">
                                    Operational Costs
                                </h2>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    Maks. {MAX_COSTS} cost (1 shipping + 1 packaging)
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={addCost}
                                disabled={!canAddCost}
                                className="text-sm bg-gray-900 text-white px-3 py-1.5 rounded-lg hover:bg-gray-800 disabled:bg-gray-300 disabled:cursor-not-allowed"
                            >
                                + Add Cost
                            </button>
                        </div>

                        {costs.length === 0 ? (
                            <p className="text-sm text-gray-500 italic">
                                No operational costs. Klik{" "}
                                <strong>+ Add Cost</strong> untuk menambah.
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {costs.map((cost, index) => (
                                    <CostRow
                                        key={index}
                                        cost={cost}
                                        index={index}
                                        qty={Number(form.qty) || 0}
                                        onChange={updateCost}
                                        onRemove={removeCost}
                                        errors={errors}
                                        // Pass list cost_type yang sudah dipakai
                                        // supaya CostRow bisa disable option yang clash
                                        usedTypes={costs.map((c) => c.cost_type)}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* ─── RIGHT — LIVE PREVIEW ──────────────────────── */}
                <div className="bg-white p-6 rounded-2xl shadow h-fit lg:sticky lg:top-6 space-y-4">
                    <h2 className="text-lg font-semibold border-b pb-3">
                        Summary
                    </h2>
                    <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                            <span className="text-gray-500">Subtotal</span>
                            <span className="font-medium">
                                {formatRupiah(preview.subtotal)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">Purchase Cost</span>
                            <span className="font-medium text-red-600">
                                − {formatRupiah(preview.purchaseCost)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">
                                Tax ({form.tax_percentage}%)
                            </span>
                            <span className="font-medium text-red-600">
                                − {formatRupiah(preview.taxAmount)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">
                                Operational Cost
                            </span>
                            <span className="font-medium text-red-600">
                                − {formatRupiah(preview.totalCost)}
                            </span>
                        </div>
                        <div className="border-t pt-3 flex justify-between">
                            <span className="font-semibold">Profit</span>
                            <span
                                className={
                                    "font-bold " +
                                    (preview.profit >= 0
                                        ? "text-green-600"
                                        : "text-red-600")
                                }
                            >
                                {formatRupiah(preview.profit)}
                            </span>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full bg-black text-white px-6 py-3 rounded-lg hover:bg-gray-800 disabled:bg-gray-400 disabled:cursor-not-allowed"
                    >
                        {submitting ? "Saving…" : "Save Transaction"}
                    </button>
                    <button
                        type="button"
                        onClick={() =>
                            navigate("/dashboard/transactions")
                        }
                        className="w-full border border-gray-300 px-6 py-3 rounded-lg hover:bg-gray-50"
                    >
                        Cancel
                    </button>
                </div>
            </form>
        </div>
    );
}

/** Skeleton form — sama struktur dengan TransactionEditPage. */
function CreateFormSkeleton() {
    return (
        <div className="max-w-5xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-6 w-16" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow space-y-5">
                    <Skeleton className="h-6 w-40 mb-3" />
                    {[1, 2, 3, 4, 5].map((i) => (
                        <div key={i}>
                            <Skeleton className="h-3 w-20 mb-2" />
                            <Skeleton className="h-11 w-full" />
                        </div>
                    ))}
                </div>
                <div className="bg-white p-6 rounded-2xl shadow space-y-3">
                    <Skeleton className="h-6 w-32 mb-3" />
                    {[1, 2, 3, 4, 5].map((i) => (
                        <Skeleton key={i} className="h-4 w-full" />
                    ))}
                    <Skeleton className="h-11 w-full mt-4" />
                </div>
            </div>
        </div>
    );
}

export default TransactionCreatePage;
