/**
 * TransactionPage — Tabel daftar transaksi.
 *
 * Endpoint: GET /api/sales-transactions
 * Data sudah di-sort latest() di backend, jadi yang terbaru ada di atas.
 *
 * Kolom: Date | Code | Product | Qty | Sales (Subtotal) | Profit | Action
 *
 * Konsep yang dipakai (lihat CARA_BACA_CODE.md):
 *  - useState + useEffect untuk fetch list (section 4.3, 4.4)
 *  - Conditional rendering: loading / empty / data (section 4.6)
 *  - .map() untuk render baris tabel (section 4.8)
 *  - Format date & rupiah dengan Intl API
 */

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    getTransactions,
    deleteTransaction,
} from "../services/transactionService";
import { calcMargin } from "../utils/transactionMetrics";
import { useToast } from "../components/ui/ToastProvider";
import { useConfirm } from "../components/ui/ConfirmProvider";
import { Skeleton } from "../components/ui/Skeleton";
import { formatDate, formatRupiah } from "../utils/format";
import { isEditable } from "../utils/transactionStatus";
import { StatusBadge } from "../components/transactions/StatusBadge";
import { Pagination } from "../components/ui/Pagination";
import { canDelete } from "../utils/auth";

// Helper formatRupiah, formatDate, calcMargin di-import dari utils/.
// File ini sekarang hanya berisi logic page-specific.

// ─── MAIN COMPONENT ─────────────────────────────────────────────────────

function TransactionPage() {
    const [transactions, setTransactions] = useState([]);
    const [pagination, setPagination] = useState(null);
    const [loading, setLoading] = useState(true);
    const toast = useToast();
    const confirm = useConfirm();

    // Form filter — bound ke input (user bisa edit bebas)
    const [filterForm, setFilterForm] = useState({
        search: "",
        start_date: "",
        end_date: "",
    });
    // Active filter — yang sedang diterapkan ke fetch. Dipisah dari form
    // supaya user bisa edit form tanpa data langsung ke-refetch.
    // Indicator "Filter aktif" baca dari sini, bukan dari form.
    const [activeFilter, setActiveFilter] = useState({
        search: "",
        start_date: "",
        end_date: "",
    });
    const [page, setPage] = useState(1);

    // Refetch saat activeFilter atau page berubah.
    // Form berubah TIDAK trigger fetch — user harus klik Apply Filter.
    useEffect(() => {
        fetchTransactions();
    }, [activeFilter, page]);

    const fetchTransactions = async () => {
        setLoading(true);
        try {
            // Strip key kosong supaya tidak kirim ?search=&start_date=
            const params = { page };
            if (activeFilter.search) params.search = activeFilter.search;
            if (activeFilter.start_date)
                params.start_date = activeFilter.start_date;
            if (activeFilter.end_date) params.end_date = activeFilter.end_date;

            const response = await getTransactions(params);
            setTransactions(response.data);
            setPagination(response.pagination);
        } catch (error) {
            console.log(error);
        } finally {
            setLoading(false);
        }
    };

    const handleApplyFilter = (e) => {
        if (e) e.preventDefault();
        // Validasi: kalau cuma 1 tanggal yang diisi, kasih warning
        if (
            (filterForm.start_date && !filterForm.end_date) ||
            (!filterForm.start_date && filterForm.end_date)
        ) {
            toast.error("Isi DUA tanggal sekaligus, atau kosongkan keduanya.");
            return;
        }
        setActiveFilter(filterForm);
        setPage(1); // reset ke page 1 saat filter berubah
    };

    const handleResetFilter = () => {
        const empty = { search: "", start_date: "", end_date: "" };
        setFilterForm(empty);
        setActiveFilter(empty);
        setPage(1);
    };

    const hasActiveFilter =
        activeFilter.search ||
        (activeFilter.start_date && activeFilter.end_date);

    const handleDelete = async (id) => {
        // Pakai custom Confirm modal (Promise-based) — pengganti window.confirm.
        // Lihat src/components/ui/ConfirmProvider.jsx
        const ok = await confirm({
            title: "Hapus transaksi?",
            message: "Aksi ini tidak bisa dibatalkan.",
            confirmText: "Hapus",
            danger: true,
        });
        if (!ok) return;
        try {
            await deleteTransaction(id);
            toast.success("Transaksi berhasil dihapus.");
            fetchTransactions();
        } catch (error) {
            toast.error(
                error.response?.data?.message ?? "Gagal menghapus transaksi."
            );
        }
    };

    // ─── RENDER ─────────────────────────────────────────────────────────
    return (
        <div>
            {/* HEADER */}
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-3xl font-bold">Transactions</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Daftar transaksi penjualan (terbaru di atas)
                    </p>
                </div>
                <Link
                    to="/dashboard/transactions/create"
                    className="bg-black text-white px-4 py-2 rounded-lg text-sm hover:bg-gray-800"
                >
                    + Add Transaction
                </Link>
            </div>

            {/* ─── FILTER BAR — Search + Date Range ─────────────────── */}
            <form
                onSubmit={handleApplyFilter}
                className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mb-4 flex flex-col md:flex-row gap-3 md:items-end"
            >
                <div className="md:flex-1">
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                        Cari Product
                    </label>
                    <input
                        type="text"
                        placeholder="Nama product..."
                        className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
                        value={filterForm.search}
                        onChange={(e) =>
                            setFilterForm({
                                ...filterForm,
                                search: e.target.value,
                            })
                        }
                    />
                </div>
                <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                        Start Date
                    </label>
                    <input
                        type="date"
                        className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
                        value={filterForm.start_date}
                        onChange={(e) =>
                            setFilterForm({
                                ...filterForm,
                                start_date: e.target.value,
                            })
                        }
                    />
                </div>
                <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                        End Date
                    </label>
                    <input
                        type="date"
                        className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
                        value={filterForm.end_date}
                        onChange={(e) =>
                            setFilterForm({
                                ...filterForm,
                                end_date: e.target.value,
                            })
                        }
                    />
                </div>
                <div className="flex gap-2">
                    <button
                        type="submit"
                        className="bg-gray-900 text-white px-5 py-2 rounded-lg text-sm hover:bg-gray-800"
                    >
                        🔍 Apply
                    </button>
                    {hasActiveFilter && (
                        <button
                            type="button"
                            onClick={handleResetFilter}
                            className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm hover:bg-gray-50"
                        >
                            Reset
                        </button>
                    )}
                </div>
            </form>

            {/* Indicator filter aktif (kalau ada) */}
            {hasActiveFilter && (
                <p className="text-xs text-gray-700 mb-3 bg-blue-50 px-3 py-2 rounded-lg">
                    📊 Filter aktif:
                    {activeFilter.search && (
                        <span className="ml-2">
                            search = <strong>"{activeFilter.search}"</strong>
                        </span>
                    )}
                    {activeFilter.start_date && (
                        <span className="ml-2">
                            tanggal{" "}
                            <strong>
                                {formatDate(activeFilter.start_date)} →{" "}
                                {formatDate(activeFilter.end_date)}
                            </strong>
                        </span>
                    )}
                </p>
            )}

            {/* TABLE / EMPTY / LOADING — conditional rendering bertingkat */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                {loading ? (
                    // Skeleton table rows — mimic struktur 5 baris transaksi.
                    <div className="p-4 space-y-3">
                        {[1, 2, 3, 4, 5].map((i) => (
                            <div key={i} className="flex gap-4 items-center">
                                <Skeleton className="h-4 w-20" />
                                <Skeleton className="h-4 w-32" />
                                <Skeleton className="h-4 flex-1" />
                                <Skeleton className="h-4 w-12" />
                                <Skeleton className="h-4 w-24" />
                                <Skeleton className="h-4 w-24" />
                                <Skeleton className="h-7 w-32" />
                            </div>
                        ))}
                    </div>
                ) : transactions.length === 0 ? (
                    <div className="p-10 text-center">
                        <p className="text-gray-500 text-sm mb-3">
                            {hasActiveFilter
                                ? "Tidak ada transaksi yang match filter."
                                : "Belum ada transaksi."}
                        </p>
                        {!hasActiveFilter && (
                            <Link
                                to="/dashboard/transactions/create"
                                className="text-sm text-blue-600 hover:underline"
                            >
                                Buat transaksi pertama →
                            </Link>
                        )}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-500">
                                <tr>
                                    <th className="px-4 py-3">Date</th>
                                    <th className="px-4 py-3">Code</th>
                                    <th className="px-4 py-3">Product</th>
                                    <th className="px-4 py-3 text-right">Qty</th>
                                    <th className="px-4 py-3 text-right">Sales</th>
                                    <th className="px-4 py-3 text-right">Profit</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3 text-center">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {transactions.map((trx) => {
                                    const profit = Number(trx.profit) || 0;
                                    const margin = calcMargin(
                                        trx.profit,
                                        trx.subtotal
                                    );
                                    return (
                                        <tr
                                            key={trx.id}
                                            className="border-t hover:bg-gray-50 transition"
                                        >
                                            {/* DATE */}
                                            <td className="px-4 py-3 whitespace-nowrap text-gray-700">
                                                {formatDate(trx.transaction_date)}
                                            </td>

                                            {/* CODE — clickable ke detail page */}
                                            <td className="px-4 py-3 font-mono text-xs">
                                                <Link
                                                    to={`/dashboard/transactions/${trx.id}`}
                                                    className="text-blue-600 hover:underline"
                                                >
                                                    {trx.transaction_code}
                                                </Link>
                                            </td>

                                            {/* PRODUCT */}
                                            <td className="px-4 py-3 max-w-xs">
                                                <p className="font-medium text-gray-900 truncate">
                                                    {trx.product?.name ?? "—"}
                                                </p>
                                                {/* Selling price sebagai sub-info, kecil */}
                                                <p className="text-xs text-gray-500">
                                                    @{formatRupiah(trx.selling_price)}
                                                </p>
                                            </td>

                                            {/* QTY */}
                                            <td className="px-4 py-3 text-right">
                                                {trx.qty}
                                            </td>

                                            {/* SALES (Subtotal) */}
                                            <td className="px-4 py-3 text-right whitespace-nowrap">
                                                {formatRupiah(trx.subtotal)}
                                            </td>

                                            {/* PROFIT + margin */}
                                            <td className="px-4 py-3 text-right whitespace-nowrap">
                                                <p
                                                    className={
                                                        "font-semibold " +
                                                        (profit >= 0
                                                            ? "text-green-600"
                                                            : "text-red-600")
                                                    }
                                                >
                                                    {formatRupiah(profit)}
                                                </p>
                                                <p className="text-xs text-gray-500">
                                                    margin {margin.toFixed(1)}%
                                                </p>
                                            </td>

                                            {/* STATUS */}
                                            <td className="px-4 py-3">
                                                <StatusBadge
                                                    status={trx.status}
                                                    showDot
                                                />
                                            </td>

                                            {/* ACTION */}
                                            <td className="px-4 py-3">
                                                <div className="flex gap-2 justify-center">
                                                    <Link
                                                        to={`/dashboard/transactions/${trx.id}`}
                                                        className="bg-gray-700 text-white px-3 py-1.5 rounded-lg text-xs hover:bg-gray-800"
                                                    >
                                                        View
                                                    </Link>
                                                    {/* Edit hanya muncul kalau status masih quotation.
                                                        Status lain = locked (sesuai aturan backend). */}
                                                    {isEditable(trx.status) ? (
                                                        <Link
                                                            to={`/dashboard/transactions/edit/${trx.id}`}
                                                            className="bg-yellow-500 text-white px-3 py-1.5 rounded-lg text-xs hover:bg-yellow-600"
                                                        >
                                                            Edit
                                                        </Link>
                                                    ) : (
                                                        <span
                                                            className="bg-gray-200 text-gray-400 px-3 py-1.5 rounded-lg text-xs cursor-not-allowed"
                                                            title="Locked — hanya status 'quotation' yang bisa di-edit"
                                                        >
                                                            Edit
                                                        </span>
                                                    )}
                                                    {/* Delete hanya untuk owner (finance tidak bisa hapus transaksi) */}
                                                    {canDelete() && (
                                                        <button
                                                            onClick={() =>
                                                                handleDelete(trx.id)
                                                            }
                                                            className="bg-red-500 text-white px-3 py-1.5 rounded-lg text-xs hover:bg-red-600"
                                                        >
                                                            Delete
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Pagination — auto-hide kalau cuma 1 page */}
            <Pagination pagination={pagination} onPageChange={setPage} />

            {/* Fallback empty state untuk filter yang tidak match */}
            {!loading && transactions.length === 0 && hasActiveFilter && (
                <p className="text-xs text-gray-400 mt-3 text-center">
                    Tidak ada transaksi yang match filter. Coba reset filter.
                </p>
            )}
        </div>
    );
}

export default TransactionPage;
