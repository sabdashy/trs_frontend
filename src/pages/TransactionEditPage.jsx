/**
 * TransactionEditPage — Edit transaksi + operational costs (add/remove/edit).
 *
 * Aturan bisnis cost (PT TRS):
 *   - Hanya 2 jenis cost: shipping (fixed) & packaging (per_qty)
 *   - Calculation type otomatis ditentukan oleh cost type
 *   - Maksimal 2 cost per transaksi (1 shipping + 1 packaging)
 *
 * Lihat CARA_BACA_CODE.md section 4.7 (form array dinamis).
 */

import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    getTransactionById,
    updateTransaction,
} from "../services/transactionService";
import { getProducts } from "../services/productService";
import { getCustomersDropdown } from "../services/customerService";
import { getExpeditionsDropdown } from "../services/expeditionService";
import { useToast } from "../components/ui/ToastProvider";
import { Skeleton } from "../components/ui/Skeleton";
import { formatRupiah } from "../utils/format";
import {
    buildCost,
    COST_TYPE_RULES,
    COST_TYPES,
    MAX_COSTS,
    nextCostType,
} from "../utils/transactionCosts";
import { CostRow } from "../components/transactions/CostRow";

// Helper & component dipindah ke shared module:
//  - formatRupiah → src/utils/format.js
//  - COST_TYPE_RULES, MAX_COSTS, nextCostType, buildCost → src/utils/transactionCosts.js
//  - CostRow → src/components/transactions/CostRow.jsx
//
// File ini sekarang fokus ke logic page-specific saja.

// ─── MAIN COMPONENT ─────────────────────────────────────────────────────

function TransactionEditPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const toast = useToast();

    const [products, setProducts] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [expeditions, setExpeditions] = useState([]);
    const [transactionCode, setTransactionCode] = useState("");
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState({});

    const [form, setForm] = useState({
        product_id: "",
        customer_id: "",
        qty: 1,
        selling_price: "",
        tax_percentage: 11,
        expedition_id: "",
    });

    const [costs, setCosts] = useState([]);

    // ─── INITIAL FETCH ──────────────────────────────────────────────────
    useEffect(() => {
        (async () => {
            await Promise.all([
                fetchProducts(),
                fetchCustomers(),
                fetchExpeditions(),
                fetchTransaction(),
            ]);
            setLoading(false);
        })();
    }, []);

    const fetchProducts = async () => {
        try {
            const response = await getProducts();
            setProducts(response.data);
        } catch (error) {
            console.log(error);
        }
    };

    const fetchCustomers = async () => {
        try {
            const response = await getCustomersDropdown();
            setCustomers(response.data);
        } catch (error) {
            console.log(error);
        }
    };

    const fetchExpeditions = async () => {
        try {
            const response = await getExpeditionsDropdown();
            setExpeditions(response.data);
        } catch (error) {
            console.log(error);
        }
    };

    const fetchTransaction = async () => {
        try {
            const response = await getTransactionById(id);
            const trx = response.data;
            setTransactionCode(trx.transaction_code);
            setForm({
                product_id: trx.product_id,
                customer_id: trx.customer_id ?? "",
                qty: trx.qty,
                selling_price: trx.selling_price,
                tax_percentage: trx.tax_percentage,
                expedition_id: trx.expedition_id ?? "",
            });
            // Transform & filter: hanya ambil cost yang masuk daftar valid.
            // Defensive — backup kalau backend punya cost type lain dari masa lalu.
            setCosts(
                (trx.transaction_costs ?? [])
                    .filter((c) => COST_TYPES.includes(c.cost_type))
                    .map((c) => ({
                        cost_type: c.cost_type,
                        calculation_type: c.calculation_type,
                        amount: c.amount,
                    }))
            );
        } catch (error) {
            console.log(error);
        }
    };

    // ─── COST HANDLERS ──────────────────────────────────────────────────

    const addCost = () => {
        // Guard di JS — disable di UI saja tidak cukup karena state bisa dimanipulasi
        if (costs.length >= MAX_COSTS) return;
        setCosts([...costs, buildCost(nextCostType(costs))]);
    };

    const removeCost = (index) => {
        setCosts(costs.filter((_, i) => i !== index));
    };

    /**
     * Update field cost. SPECIAL: kalau yang berubah cost_type,
     * calculation_type juga ikut di-update otomatis sesuai aturan.
     */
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
    const preview = useMemo(() => {
        const qty = Number(form.qty) || 0;
        const sellingPrice = Number(form.selling_price) || 0;
        const taxPercentage = Number(form.tax_percentage) || 0;

        const subtotal = qty * sellingPrice;
        const taxAmount = subtotal * (taxPercentage / 100);

        const totalCost = costs.reduce((sum, cost) => {
            const amount = Number(cost.amount) || 0;
            return cost.calculation_type === "fixed"
                ? sum + amount
                : sum + amount * qty;
        }, 0);

        const product = products.find(
            (p) => p.id === Number(form.product_id)
        );
        const purchasePrice = product ? Number(product.purchase_price) : 0;
        const purchaseCost = purchasePrice * qty;

        const profit = subtotal - purchaseCost - taxAmount - totalCost;

        return { subtotal, taxAmount, totalCost, purchaseCost, profit };
    }, [form, costs, products]);

    // ─── SUBMIT ─────────────────────────────────────────────────────────
    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setErrors({});
        try {
            await updateTransaction(id, { ...form, costs });
            toast.success("Transaction updated!");
            navigate("/dashboard/transactions");
        } catch (error) {
            console.log(error.response?.data);
            setErrors(error.response?.data?.errors ?? {});
            toast.error(error.response?.data?.message ?? "Gagal update transaksi.");
        } finally {
            setSubmitting(false);
        }
    };

    // ─── RENDER ─────────────────────────────────────────────────────────
    if (loading) {
        return <TransactionFormSkeleton />;
    }

    const canAddCost = costs.length < MAX_COSTS;

    return (
        <div className="max-w-5xl mx-auto">
            {/* HEADER */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-3xl font-bold">Edit Transaction</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Code:{" "}
                        <span className="font-mono">{transactionCode}</span>
                    </p>
                </div>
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
                            {products.map((product) => (
                                <option key={product.id} value={product.id}>
                                    {product.name}
                                </option>
                            ))}
                        </select>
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

                    {/* SELLING PRICE + EXPEDITION */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                            <label className="block mb-2 text-sm font-medium">
                                Selling Price
                            </label>
                            <input
                                type="number"
                                min="0"
                                className="w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black"
                                value={form.selling_price}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        selling_price: e.target.value,
                                    })
                                }
                            />
                            {errors.selling_price && (
                                <p className="text-red-600 text-sm mt-1">
                                    {errors.selling_price[0]}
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
                        {submitting ? "Updating…" : "Update Transaction"}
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

/**
 * TransactionFormSkeleton — placeholder yang mimic struktur form transaction.
 * Dipakai juga di TransactionCreatePage (sengaja duplicate untuk MVP).
 */
function TransactionFormSkeleton() {
    return (
        <div className="max-w-5xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-6 w-16" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow space-y-5">
                    <Skeleton className="h-6 w-40 mb-3" />
                    {[1, 2, 3, 4].map((i) => (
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

export default TransactionEditPage;
