/**
 * TransactionDetailPage — View-only detail transaksi.
 *
 * Endpoint: GET /api/sales-transactions/{id}
 * Pakai useParams untuk ambil id dari URL.
 *
 * Layout: 2-column (info di kiri, summary perhitungan di kanan).
 * Tidak ada form — semua read-only. Untuk edit, link ke TransactionEditPage.
 *
 * Lihat CARA_BACA_CODE.md section 4.6 (conditional rendering) & 5.4 (useParams).
 */

import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    getTransactionById,
    updateTransactionStatus,
} from "../services/transactionService";
import { calcMargin } from "../utils/transactionMetrics";
import { Skeleton } from "../components/ui/Skeleton";
import { formatDate, formatRupiah } from "../utils/format";
import {
    getAllowedTransitions,
    getStatusInfo,
    isEditable,
} from "../utils/transactionStatus";
import { getExpeditionsDropdown } from "../services/expeditionService";
import { StatusBadge } from "../components/transactions/StatusBadge";
import { useToast } from "../components/ui/ToastProvider";
import { useConfirm } from "../components/ui/ConfirmProvider";
import {
    generateCustomerInvoice,
    generateFinanceInvoice,
} from "../utils/invoiceGenerator";

// ─── MAIN COMPONENT ─────────────────────────────────────────────────────

function TransactionDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const toast = useToast();
    const confirm = useConfirm();

    const [transaction, setTransaction] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [updatingStatus, setUpdatingStatus] = useState(false);
    // Modal khusus untuk transition ke shipping (perlu input tracking_number + expedition override)
    const [shippingModalOpen, setShippingModalOpen] = useState(false);

    /**
     * Handler ubah status.
     *  - Transition ke "shipping" → buka modal (butuh input tracking_number + expedition)
     *  - Transition lain → confirm dialog biasa
     */
    const handleStatusChange = async (newStatus) => {
        // Special case: shipping butuh data tambahan, buka modal dulu
        if (newStatus === "shipping") {
            setShippingModalOpen(true);
            return;
        }

        const ok = await confirm({
            title: `Ubah status ke "${getStatusInfo(newStatus).label}"?`,
            message:
                newStatus === "cancelled"
                    ? "Transaksi akan ditandai sebagai cancelled. Tidak bisa di-undo."
                    : "Status akan diubah. Tidak bisa kembali ke status sebelumnya.",
            confirmText: "Ya, ubah",
            cancelText: "Batal",
            danger: newStatus === "cancelled",
        });
        if (!ok) return;

        setUpdatingStatus(true);
        try {
            const response = await updateTransactionStatus(id, {
                status: newStatus,
            });
            setTransaction(response.data);
            toast.success(response.message ?? "Status berhasil diubah");
        } catch (err) {
            toast.error(
                err.response?.data?.message ?? "Gagal ubah status."
            );
        } finally {
            setUpdatingStatus(false);
        }
    };

    /**
     * Print invoice. Hanya tersedia kalau status=completed.
     * Async karena invoice generator load gambar letterhead (async).
     */
    const handlePrintInvoice = async (type) => {
        try {
            if (type === "customer") {
                await generateCustomerInvoice(transaction);
                toast.success("Customer Invoice berhasil di-download");
            } else {
                await generateFinanceInvoice(transaction);
                toast.success("Finance Invoice berhasil di-download");
            }
        } catch (e) {
            console.error(e);
            toast.error("Gagal generate invoice.");
        }
    };

    /**
     * Handler khusus submit dari ShippingModal.
     * Terima expedition (mungkin override) + tracking_number.
     */
    const handleShippingSubmit = async ({ expedition_id, tracking_number }) => {
        setUpdatingStatus(true);
        try {
            const response = await updateTransactionStatus(id, {
                status: "shipping",
                expedition_id,
                tracking_number,
            });
            setTransaction(response.data);
            setShippingModalOpen(false);
            toast.success(response.message ?? "Transaksi masuk tahap shipping");
        } catch (err) {
            toast.error(
                err.response?.data?.message ?? "Gagal update shipping info."
            );
        } finally {
            setUpdatingStatus(false);
        }
    };

    useEffect(() => {
        (async () => {
            try {
                const response = await getTransactionById(id);
                setTransaction(response.data);
            } catch (err) {
                setError(
                    err.response?.data?.message ??
                        "Transaksi tidak ditemukan."
                );
            } finally {
                setLoading(false);
            }
        })();
    }, [id]); // dependency [id]: kalau pengguna pindah dari /1 ke /2, refetch

    // ─── EARLY RETURNS (loading & error states) ─────────────────────────
    if (loading) {
        return <DetailSkeleton />;
    }

    if (error) {
        return (
            <div className="max-w-2xl mx-auto bg-red-50 border border-red-200 text-red-700 px-6 py-5 rounded-2xl">
                <p className="font-semibold mb-2">Error</p>
                <p className="text-sm">{error}</p>
                <button
                    onClick={() => navigate("/dashboard/transactions")}
                    className="mt-4 text-sm underline"
                >
                    ← Kembali ke list
                </button>
            </div>
        );
    }

    // ─── DERIVED VALUES ─────────────────────────────────────────────────
    // Saat sampai sini, transaction pasti ada. Kita derive value untuk dipakai
    // beberapa kali — biar tidak repeat Number() di JSX.
    const subtotal = Number(transaction.subtotal) || 0;
    const purchaseCost =
        Number(transaction.purchase_price) * Number(transaction.qty) || 0;
    const taxAmount = Number(transaction.tax_amount) || 0;
    const totalCost = Number(transaction.total_cost) || 0;
    const profit = Number(transaction.profit) || 0;
    // Pakai utility frontend supaya formula margin terpusat di satu tempat.
    // Lihat src/utils/transactionMetrics.js
    const margin = calcMargin(transaction.profit, transaction.subtotal);
    const isProfit = profit >= 0;

    const costs = transaction.transaction_costs ?? [];

    // ─── RENDER ─────────────────────────────────────────────────────────
    return (
        <div className="max-w-5xl mx-auto">
            {/* ─── HEADER ──────────────────────────────────────────── */}
            <div className="flex items-start justify-between mb-6 gap-4">
                <div>
                    <h1 className="text-3xl font-bold">Transaction Detail</h1>
                    <div className="flex items-center gap-3 mt-2">
                        <p className="text-sm text-gray-500">
                            Code:{" "}
                            <span className="font-mono">
                                {transaction.transaction_code}
                            </span>
                        </p>
                        <StatusBadge status={transaction.status} size="md" showDot />
                    </div>
                </div>
                <div className="flex gap-2 flex-wrap justify-end">
                    <button
                        type="button"
                        onClick={() => navigate("/dashboard/transactions")}
                        className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm hover:bg-gray-50"
                    >
                        ← Back
                    </button>
                    {/* Print Invoice — hanya muncul kalau status completed */}
                    {transaction.status === "completed" && (
                        <>
                            <button
                                type="button"
                                onClick={() => handlePrintInvoice("customer")}
                                className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700"
                                title="Invoice untuk dibagikan ke customer"
                            >
                                📄 Customer Invoice
                            </button>
                            <button
                                type="button"
                                onClick={() => handlePrintInvoice("finance")}
                                className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-indigo-700"
                                title="Invoice internal lengkap (untuk arsip akuntansi)"
                            >
                                📊 Finance Invoice
                            </button>
                        </>
                    )}
                    {/* Edit hanya muncul kalau status masih quotation */}
                    {isEditable(transaction.status) ? (
                        <Link
                            to={`/dashboard/transactions/edit/${transaction.id}`}
                            className="bg-yellow-500 text-white px-4 py-2 rounded-lg text-sm hover:bg-yellow-600"
                        >
                            Edit
                        </Link>
                    ) : (
                        <span
                            className="bg-gray-200 text-gray-400 px-4 py-2 rounded-lg text-sm cursor-not-allowed"
                            title="Locked — hanya status 'quotation' yang bisa di-edit"
                        >
                            🔒 Edit
                        </span>
                    )}
                </div>
            </div>

            {/* ─── STATUS WORKFLOW SECTION ──────────────────────── */}
            {/* Cuma tampil kalau ada transisi valid (status bukan terminal completed/cancelled) */}
            <StatusWorkflowCard
                currentStatus={transaction.status}
                onChange={handleStatusChange}
                loading={updatingStatus}
            />


            {/* ─── STATUS BADGE ROW ───────────────────────────────── */}
            {/* Quick at-a-glance status: tanggal, qty, hasil */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                <InfoBadge
                    label="Transaction Date"
                    value={formatDate(transaction.transaction_date, { month: "long" })}
                />
                <InfoBadge
                    label="Quantity"
                    value={`${transaction.qty} unit`}
                />
                <InfoBadge
                    label={isProfit ? "Profit" : "Loss"}
                    value={formatRupiah(profit)}
                    accent={isProfit ? "text-green-600" : "text-red-600"}
                />
            </div>

            {/* ─── 2-COLUMN LAYOUT ─────────────────────────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* LEFT — DETAILS */}
                <div className="lg:col-span-2 space-y-6">
                    {/* CUSTOMER INFO */}
                    <Section title="Customer Information">
                        {transaction.customer ? (
                            <>
                                <InfoRow
                                    label="Name"
                                    value={transaction.customer.name}
                                />
                                <InfoRow
                                    label="Phone"
                                    value={transaction.customer.phone}
                                />
                                <InfoRow
                                    label="Email"
                                    value={transaction.customer.email}
                                />
                                <InfoRow
                                    label="Address"
                                    value={transaction.customer.address}
                                />
                            </>
                        ) : (
                            <p className="text-sm text-gray-400 italic">
                                Belum ada customer terhubung. Edit transaksi
                                untuk pilih customer.
                            </p>
                        )}
                    </Section>

                    {/* PRODUCT INFO */}
                    <Section title="Product Information">
                        <InfoRow
                            label="Product Name"
                            value={transaction.product?.name ?? "—"}
                        />
                        <InfoRow
                            label="Product Code"
                            value={
                                <span className="font-mono text-sm">
                                    {transaction.product?.product_code ?? "—"}
                                </span>
                            }
                        />
                        <InfoRow
                            label="Selling Price (snapshot)"
                            value={formatRupiah(transaction.selling_price)}
                            hint="Harga jual saat transaksi dibuat (tidak ikut berubah meski master price di-update)"
                        />
                        <InfoRow
                            label="Purchase Price (snapshot)"
                            value={formatRupiah(transaction.purchase_price)}
                            hint="Harga beli modal saat transaksi dibuat"
                        />
                    </Section>

                    {/* SHIPPING INFO */}
                    <Section title="Shipping Information">
                        <InfoRow
                            label="Ekspedisi"
                            value={
                                transaction.expedition?.name ?? (
                                    <span className="text-gray-400 italic">
                                        Belum ditentukan
                                    </span>
                                )
                            }
                        />
                        <InfoRow
                            label="Nomor Resi"
                            value={
                                transaction.tracking_number ? (
                                    <span className="font-mono">
                                        {transaction.tracking_number}
                                    </span>
                                ) : (
                                    <span className="text-gray-400 italic">
                                        Belum diisi (akan terisi saat status →
                                        Shipping)
                                    </span>
                                )
                            }
                        />
                    </Section>

                    {/* OPERATIONAL COSTS */}
                    <Section title="Operational Costs">
                        {costs.length === 0 ? (
                            <p className="text-sm text-gray-500 italic">
                                No operational costs.
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-500">
                                        <tr>
                                            <th className="px-3 py-2">Type</th>
                                            <th className="px-3 py-2">Calculation</th>
                                            <th className="px-3 py-2 text-right">Amount</th>
                                            <th className="px-3 py-2 text-right">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {costs.map((cost) => (
                                            <tr
                                                key={cost.id}
                                                className="border-t"
                                            >
                                                <td className="px-3 py-2 capitalize">
                                                    {cost.cost_type}
                                                </td>
                                                <td className="px-3 py-2">
                                                    <span
                                                        className={
                                                            "px-2 py-0.5 rounded-full text-xs " +
                                                            (cost.calculation_type ===
                                                            "fixed"
                                                                ? "bg-blue-50 text-blue-800"
                                                                : "bg-purple-50 text-purple-800")
                                                        }
                                                    >
                                                        {cost.calculation_type}
                                                    </span>
                                                </td>
                                                <td className="px-3 py-2 text-right">
                                                    {formatRupiah(cost.amount)}
                                                </td>
                                                <td className="px-3 py-2 text-right font-medium">
                                                    {formatRupiah(
                                                        cost.total_amount
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </Section>

                    {/* TIMESTAMP INFO */}
                    <Section title="Record Information">
                        <InfoRow
                            label="Created"
                            value={formatDate(transaction.created_at, { month: "long" })}
                        />
                        <InfoRow
                            label="Last Updated"
                            value={formatDate(transaction.updated_at, { month: "long" })}
                        />
                    </Section>
                </div>

                {/* RIGHT — CALCULATION SUMMARY (sticky) */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-fit lg:sticky lg:top-6">
                    <h2 className="text-lg font-semibold border-b pb-3 mb-4">
                        P&L Breakdown
                    </h2>
                    <div className="space-y-3 text-sm">
                        <Calculation
                            label={`Sales (${transaction.qty} × ${formatRupiah(transaction.selling_price)})`}
                            value={subtotal}
                        />
                        <Calculation
                            label="− Purchase Cost"
                            value={-purchaseCost}
                            negative
                        />
                        <Calculation
                            label={`− Tax (${transaction.tax_percentage}%)`}
                            value={-taxAmount}
                            negative
                        />
                        <Calculation
                            label="− Operational Cost"
                            value={-totalCost}
                            negative
                        />
                        <div className="border-t pt-3 mt-3">
                            <div className="flex justify-between items-baseline">
                                <span className="text-base font-semibold">
                                    Net Profit
                                </span>
                                <span
                                    className={
                                        "text-xl font-bold " +
                                        (isProfit
                                            ? "text-green-600"
                                            : "text-red-600")
                                    }
                                >
                                    {formatRupiah(profit)}
                                </span>
                            </div>
                            <p className="text-xs text-gray-500 mt-1 text-right">
                                Margin: {margin.toFixed(1)}%
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* SHIPPING MODAL — render selalu, control visibility via prop `open` */}
            <ShippingModal
                open={shippingModalOpen}
                transaction={transaction}
                onSubmit={handleShippingSubmit}
                onClose={() => setShippingModalOpen(false)}
                loading={updatingStatus}
            />
        </div>
    );
}

// ─── SUB-COMPONENTS ─────────────────────────────────────────────────────

/** Card section dengan judul */
function Section({ title, children }) {
    return (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h2 className="text-lg font-semibold border-b pb-3 mb-4">
                {title}
            </h2>
            <div className="space-y-3">{children}</div>
        </div>
    );
}

/** Baris label-value dengan optional hint kecil di bawah */
function InfoRow({ label, value, hint }) {
    return (
        <div className="flex justify-between items-start gap-4">
            <div className="text-sm text-gray-500">
                {label}
                {hint && (
                    <p className="text-xs text-gray-400 mt-0.5 max-w-xs">
                        {hint}
                    </p>
                )}
            </div>
            <div className="text-sm font-medium text-gray-900 text-right">
                {value}
            </div>
        </div>
    );
}

/** Badge kecil untuk info atas (status pill) */
function InfoBadge({ label, value, accent }) {
    return (
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
            <p className="text-xs uppercase tracking-wider text-gray-500">
                {label}
            </p>
            <p
                className={
                    "text-lg font-bold mt-1 " + (accent ?? "text-gray-900")
                }
            >
                {value}
            </p>
        </div>
    );
}

/** Baris perhitungan di P&L breakdown */
function Calculation({ label, value, negative }) {
    return (
        <div className="flex justify-between">
            <span className="text-gray-500">{label}</span>
            <span
                className={
                    "font-medium " + (negative ? "text-red-600" : "text-gray-900")
                }
            >
                {formatRupiah(Math.abs(value))}
            </span>
        </div>
    );
}

/**
 * ShippingModal — modal khusus saat transition ke shipping.
 * Minta konfirmasi expedition (pre-fill dari transaction, bisa override)
 * + nomor resi (required).
 *
 * Fetch master expeditions sendiri saat modal dibuka — alternatifnya bisa
 * lift state ke parent, tapi modal jarang dibuka jadi local fetch OK.
 */
function ShippingModal({ open, transaction, onSubmit, onClose, loading }) {
    const [expeditionId, setExpeditionId] = useState(
        transaction?.expedition_id ?? ""
    );
    const [expeditions, setExpeditions] = useState([]);
    const [trackingNumber, setTrackingNumber] = useState("");
    const [error, setError] = useState("");

    // Fetch master expeditions + reset form setiap modal dibuka
    useEffect(() => {
        if (open) {
            setExpeditionId(transaction?.expedition_id ?? "");
            setTrackingNumber("");
            setError("");
            // Lazy fetch — cuma saat modal dibuka
            getExpeditionsDropdown()
                .then((res) => setExpeditions(res.data))
                .catch((e) => console.warn("Expedition fetch failed", e));
        }
    }, [open, transaction]);

    if (!open) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!trackingNumber.trim()) {
            setError("Nomor resi wajib diisi.");
            return;
        }
        if (!expeditionId) {
            setError("Ekspedisi wajib dipilih.");
            return;
        }
        onSubmit({
            expedition_id: expeditionId,
            tracking_number: trackingNumber.trim(),
        });
    };

    // Cari name dari expedition awal untuk warning kalau berubah
    const originalExpName = transaction?.expedition?.name;
    const selectedExp = expeditions.find(
        (e) => String(e.id) === String(expeditionId)
    );
    const isExpeditionChanged =
        originalExpName &&
        selectedExp &&
        selectedExp.name !== originalExpName;

    return (
        <div
            className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
            onClick={onClose}
        >
            <div
                className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6"
                onClick={(e) => e.stopPropagation()}
            >
                <h2 className="text-lg font-semibold text-gray-900 mb-1">
                    Konfirmasi Pengiriman
                </h2>
                <p className="text-sm text-gray-500 mb-5">
                    Isi nomor resi & konfirmasi ekspedisi. Status akan jadi{" "}
                    <strong>Shipping</strong>.
                </p>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-2">
                            Ekspedisi
                        </label>
                        <select
                            className="w-full border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black"
                            value={expeditionId}
                            onChange={(e) => setExpeditionId(e.target.value)}
                        >
                            <option value="">— Pilih Ekspedisi —</option>
                            {expeditions.map((exp) => (
                                <option key={exp.id} value={exp.id}>
                                    {exp.name}
                                </option>
                            ))}
                        </select>
                        {isExpeditionChanged && (
                            <p className="text-xs text-orange-600 mt-1">
                                ⚠ Berubah dari ekspedisi awal ({originalExpName})
                            </p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-2">
                            Nomor Resi <span className="text-red-600">*</span>
                        </label>
                        <input
                            type="text"
                            className="w-full border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black"
                            placeholder="Mis: JX1234567890"
                            value={trackingNumber}
                            onChange={(e) => setTrackingNumber(e.target.value)}
                        />
                        {error && (
                            <p className="text-red-600 text-xs mt-1">{error}</p>
                        )}
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={loading}
                            className="px-4 py-2 rounded-lg text-sm border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="px-4 py-2 rounded-lg text-sm text-white bg-gray-900 hover:bg-gray-800 disabled:opacity-50"
                        >
                            {loading ? "Memproses…" : "Konfirmasi Shipping"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

/**
 * StatusWorkflowCard — card untuk ubah status transaksi.
 * Hanya tampil kalau current status PUNYA transisi valid (bukan terminal state).
 *
 * Tampilkan tombol per status target. Tombol "cancelled" pakai warna merah
 * (visual hint bahwa ini destructive action).
 */
function StatusWorkflowCard({ currentStatus, onChange, loading }) {
    const allowed = getAllowedTransitions(currentStatus);

    // Terminal state (completed/cancelled) — tidak tampilkan card sama sekali
    if (allowed.length === 0) {
        return (
            <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 mb-6 text-sm text-gray-600">
                🔒 Transaksi sudah <strong>{getStatusInfo(currentStatus).label}</strong>.
                Status terminal — tidak bisa diubah lagi.
            </div>
        );
    }

    return (
        <div className="bg-white border border-gray-200 rounded-2xl p-4 mb-6">
            <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                    <p className="text-sm font-semibold text-gray-900">
                        Update Status
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                        Pindahkan transaksi ke tahap selanjutnya
                    </p>
                </div>
                <div className="flex gap-2 flex-wrap">
                    {allowed.map((nextStatus) => {
                        const info = getStatusInfo(nextStatus);
                        const isDanger = nextStatus === "cancelled";
                        return (
                            <button
                                key={nextStatus}
                                type="button"
                                onClick={() => onChange(nextStatus)}
                                disabled={loading}
                                className={
                                    "px-4 py-2 rounded-lg text-sm font-medium transition disabled:opacity-50 disabled:cursor-not-allowed " +
                                    (isDanger
                                        ? "bg-red-600 text-white hover:bg-red-700"
                                        : "bg-gray-900 text-white hover:bg-gray-800")
                                }
                            >
                                {isDanger ? "✕ " : "→ "}
                                {info.label}
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

/**
 * DetailSkeleton — placeholder yang mimic struktur detail page.
 */
function DetailSkeleton() {
    return (
        <div className="max-w-5xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <Skeleton className="h-8 w-64 mb-2" />
                    <Skeleton className="h-3 w-40" />
                </div>
                <div className="flex gap-2">
                    <Skeleton className="h-9 w-16" />
                    <Skeleton className="h-9 w-16" />
                </div>
            </div>

            {/* 3 status badges */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                {[1, 2, 3].map((i) => (
                    <div
                        key={i}
                        className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100"
                    >
                        <Skeleton className="h-3 w-20 mb-2" />
                        <Skeleton className="h-5 w-32" />
                    </div>
                ))}
            </div>

            {/* 2-column */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    {[1, 2, 3].map((i) => (
                        <div
                            key={i}
                            className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100"
                        >
                            <Skeleton className="h-5 w-40 mb-4" />
                            <Skeleton className="h-4 w-full mb-2" />
                            <Skeleton className="h-4 w-3/4 mb-2" />
                            <Skeleton className="h-4 w-1/2" />
                        </div>
                    ))}
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <Skeleton className="h-5 w-32 mb-4" />
                    <div className="space-y-3">
                        {[1, 2, 3, 4, 5].map((i) => (
                            <Skeleton key={i} className="h-4 w-full" />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default TransactionDetailPage;
