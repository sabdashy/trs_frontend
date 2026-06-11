/**
 * HistoryPage — daftar transaksi yang sudah completed atau cancelled.
 *
 * Endpoint: GET /api/sales-transactions/history
 * Filter: status (default semua history), search, date range — sama dengan TransactionPage.
 *
 * Beda dengan TransactionPage:
 *  - Tidak ada tombol Create (history adalah read-only archive)
 *  - Tidak ada tombol Edit/Delete (transaksi sudah lock)
 *  - Tombol khusus: Print Invoice (Customer / Finance) hanya untuk yang completed
 *  - Sort by updated_at DESC (yang terbaru di-completed/cancelled di atas)
 */

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getTransactionHistory } from "../services/transactionService";
import { formatDate, formatRupiah } from "../utils/format";
import { calcMargin } from "../utils/transactionMetrics";
import { StatusBadge } from "../components/transactions/StatusBadge";
import { Skeleton } from "../components/ui/Skeleton";
import { useToast } from "../components/ui/ToastProvider";
import {
    generateCustomerInvoice,
    generateFinanceInvoice,
} from "../utils/invoiceGenerator";
import { Pagination } from "../components/ui/Pagination";

function HistoryPage() {
    const toast = useToast();
    const [transactions, setTransactions] = useState([]);
    const [pagination, setPagination] = useState(null);
    const [loading, setLoading] = useState(true);
    // Filter status di sidebar atas (all / completed only / cancelled only)
    const [statusFilter, setStatusFilter] = useState("all");
    // Form filter (search + date range) — input bebas
    const [filterForm, setFilterForm] = useState({
        search: "",
        start_date: "",
        end_date: "",
    });
    // Active filter — yang sedang dipakai untuk fetch
    const [activeFilter, setActiveFilter] = useState({
        search: "",
        start_date: "",
        end_date: "",
    });
    const [page, setPage] = useState(1);

    // Refetch saat statusFilter, activeFilter, atau page berubah
    useEffect(() => {
        fetchHistory();
    }, [statusFilter, activeFilter, page]);

    const fetchHistory = async () => {
        setLoading(true);
        try {
            const params = { page };
            if (statusFilter !== "all") params.status = statusFilter;
            if (activeFilter.search) params.search = activeFilter.search;
            if (activeFilter.start_date)
                params.start_date = activeFilter.start_date;
            if (activeFilter.end_date) params.end_date = activeFilter.end_date;

            const response = await getTransactionHistory(params);
            setTransactions(response.data);
            setPagination(response.pagination);
        } catch (error) {
            console.log(error);
            toast.error("Gagal memuat riwayat transaksi.");
        } finally {
            setLoading(false);
        }
    };

    const handleApplyFilter = (e) => {
        if (e) e.preventDefault();
        if (
            (filterForm.start_date && !filterForm.end_date) ||
            (!filterForm.start_date && filterForm.end_date)
        ) {
            toast.error("Isi DUA tanggal sekaligus, atau kosongkan keduanya.");
            return;
        }
        setActiveFilter(filterForm);
        setPage(1);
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

    /**
     * Print invoice. Kalau generator throw, tangkap & toast error.
     * Karena generator async (load gambar letterhead), pakai try/catch.
     */
    const handlePrintInvoice = async (transaction, type) => {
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

    return (
        <div>
            {/* HEADER */}
            <div className="flex justify-between items-start mb-6 gap-4">
                <div>
                    <h1 className="text-3xl font-bold">Riwayat Transaksi</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Transaksi yang sudah selesai atau dibatalkan. Read-only.
                    </p>
                </div>
                {/* Filter status */}
                <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
                    {[
                        { value: "all", label: "Semua" },
                        { value: "completed", label: "Completed" },
                        { value: "cancelled", label: "Cancelled" },
                    ].map((opt) => (
                        <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                                setStatusFilter(opt.value);
                                setPage(1); // reset ke page 1 saat pindah tab
                            }}
                            className={
                                "px-4 py-1.5 rounded-md text-sm transition " +
                                (statusFilter === opt.value
                                    ? "bg-white shadow-sm font-medium text-gray-900"
                                    : "text-gray-500 hover:text-gray-700")
                            }
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* FILTER BAR — Search + Date Range */}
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

            {/* Indicator filter aktif */}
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

            {/* TABLE / EMPTY / LOADING */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                {loading ? (
                    <div className="p-4 space-y-3">
                        {[1, 2, 3, 4, 5].map((i) => (
                            <div key={i} className="flex gap-4 items-center">
                                <Skeleton className="h-4 w-20" />
                                <Skeleton className="h-4 w-32" />
                                <Skeleton className="h-4 flex-1" />
                                <Skeleton className="h-4 w-20" />
                                <Skeleton className="h-4 w-24" />
                                <Skeleton className="h-7 w-40" />
                            </div>
                        ))}
                    </div>
                ) : transactions.length === 0 ? (
                    <div className="p-10 text-center">
                        <p className="text-gray-500 text-sm">
                            {statusFilter === "all"
                                ? "Belum ada transaksi yang selesai atau dibatalkan."
                                : `Belum ada transaksi ${statusFilter}.`}
                        </p>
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
                                    const isCompleted = trx.status === "completed";
                                    return (
                                        <tr
                                            key={trx.id}
                                            className="border-t hover:bg-gray-50 transition"
                                        >
                                            <td className="px-4 py-3 whitespace-nowrap text-gray-700">
                                                {formatDate(trx.transaction_date)}
                                            </td>
                                            <td className="px-4 py-3 font-mono text-xs">
                                                <Link
                                                    to={`/dashboard/transactions/${trx.id}`}
                                                    className="text-blue-600 hover:underline"
                                                >
                                                    {trx.transaction_code}
                                                </Link>
                                            </td>
                                            <td className="px-4 py-3 max-w-xs">
                                                <p className="font-medium text-gray-900 truncate">
                                                    {trx.product?.name ?? "—"}
                                                </p>
                                                <p className="text-xs text-gray-500">
                                                    @{formatRupiah(trx.selling_price)}
                                                </p>
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                {trx.qty}
                                            </td>
                                            <td className="px-4 py-3 text-right whitespace-nowrap">
                                                {formatRupiah(trx.subtotal)}
                                            </td>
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
                                            <td className="px-4 py-3">
                                                <StatusBadge status={trx.status} showDot />
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex gap-2 justify-center flex-wrap">
                                                    <Link
                                                        to={`/dashboard/transactions/${trx.id}`}
                                                        className="bg-gray-700 text-white px-3 py-1.5 rounded-lg text-xs hover:bg-gray-800"
                                                    >
                                                        View
                                                    </Link>
                                                    {/* Print Invoice hanya untuk yang completed.
                                                        Cancelled tidak butuh invoice. */}
                                                    {isCompleted && (
                                                        <>
                                                            <button
                                                                onClick={() =>
                                                                    handlePrintInvoice(
                                                                        trx,
                                                                        "customer"
                                                                    )
                                                                }
                                                                className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-xs hover:bg-blue-700"
                                                                title="Invoice untuk dibagikan ke customer (simple)"
                                                            >
                                                                📄 Customer
                                                            </button>
                                                            <button
                                                                onClick={() =>
                                                                    handlePrintInvoice(
                                                                        trx,
                                                                        "finance"
                                                                    )
                                                                }
                                                                className="bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-xs hover:bg-indigo-700"
                                                                title="Invoice internal lengkap (untuk arsip akuntansi)"
                                                            >
                                                                📊 Finance
                                                            </button>
                                                        </>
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
        </div>
    );
}

export default HistoryPage;
