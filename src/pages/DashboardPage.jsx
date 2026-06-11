/**
 * DashboardPage — Halaman utama dashboard.
 * Menampilkan: 4 summary cards, 3 period cards, filter, 2 line charts, top products table.
 * Data dari endpoint /api/dashboard dan /api/analytics/*.
 *
 * FILTER hanya memengaruhi Charts & Top Products. Cards utama (total)
 * dan period cards (weekly/monthly/yearly) tetap all-time karena memang
 * untuk summary global, bukan periode arbitrer.
 *
 * Lihat CARA_BACA_CODE.md section 4 (React) & section 8 (Recharts).
 */

import { useEffect, useState } from "react";
import {
    Line,
    LineChart,
    CartesianGrid,
    Legend,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import {
    getDashboard,
    getMonthlyProfit,
    getMonthlySales,
    getTopProducts,
} from "../services/dashboardService";
import { useToast } from "../components/ui/ToastProvider";
import { Skeleton } from "../components/ui/Skeleton";
import { formatCompact, formatDate, formatRupiah } from "../utils/format";

// ─── KONSTANTA & HELPER ────────────────────────────────────────────────────

// Format helpers (formatRupiah, formatCompact, formatDate) sekarang di-import
// dari src/utils/format.js untuk reusable di banyak page.

const MONTH_NAMES = [
    "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
    "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

const fillMonths = (rawData, valueKey) => {
    const map = new Map(
        rawData.map((d) => [Number(d.month), Number(d[valueKey] ?? 0)])
    );
    return MONTH_NAMES.map((name, idx) => ({
        month: name,
        value: map.get(idx + 1) ?? 0,
    }));
};

// ─── SUB-COMPONENTS ────────────────────────────────────────────────────────

function StatCard({ label, value, accent }) {
    return (
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <p className="text-xs uppercase tracking-wider text-gray-500">
                {label}
            </p>
            <p
                className={
                    "text-2xl font-bold mt-2 break-words " +
                    (accent ?? "text-gray-900")
                }
            >
                {value}
            </p>
        </div>
    );
}

function PeriodCard({ title, sales, profit }) {
    return (
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <p className="text-sm font-semibold text-gray-700 mb-3">{title}</p>
            <div className="space-y-2">
                <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Sales</span>
                    <span className="font-medium">{formatRupiah(sales)}</span>
                </div>
                <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Profit</span>
                    <span
                        className={
                            "font-medium " +
                            (Number(profit) >= 0
                                ? "text-green-600"
                                : "text-red-600")
                        }
                    >
                        {formatRupiah(profit)}
                    </span>
                </div>
            </div>
        </div>
    );
}

function ChartCard({ title, data, color, label, loading }) {
    return (
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-gray-700">{title}</h3>
                {loading && (
                    <span className="text-xs text-gray-400">Updating…</span>
                )}
            </div>
            <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                        data={data}
                        margin={{ top: 5, right: 10, left: 0, bottom: 0 }}
                    >
                        <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                        <XAxis
                            dataKey="month"
                            tick={{ fontSize: 12, fill: "#6b7280" }}
                        />
                        <YAxis
                            tick={{ fontSize: 12, fill: "#6b7280" }}
                            tickFormatter={formatCompact}
                            width={50}
                        />
                        <Tooltip
                            formatter={(value) => [formatRupiah(value), label]}
                            labelStyle={{ color: "#111827" }}
                        />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Line
                            type="monotone"
                            name={label}
                            dataKey="value"
                            stroke={color}
                            strokeWidth={2}
                            dot={{ r: 3 }}
                            activeDot={{ r: 5 }}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}

// ─── MAIN COMPONENT ────────────────────────────────────────────────────────

function DashboardPage() {
    const toast = useToast();

    // State data
    const [dashboard, setDashboard] = useState(null);
    const [monthlySales, setMonthlySales] = useState([]);
    const [monthlyProfit, setMonthlyProfit] = useState([]);
    const [topProducts, setTopProducts] = useState([]);

    // Loading state — pisah antara initial load (semua) vs refresh analytics
    // (cuma sebagian saat user apply/reset filter).
    const [loading, setLoading] = useState(true);
    const [analyticsLoading, setAnalyticsLoading] = useState(false);

    // Filter state — DUA state terpisah:
    //   - filter        = nilai di form input (bisa diubah user real-time)
    //   - activeFilter  = nilai yang sedang aktif diaplikasikan ke data
    // Ini supaya user bisa edit input tapi data BELUM berubah sampai klik Apply.
    // Indicator "Menampilkan data..." baca dari activeFilter, bukan filter.
    const [filter, setFilter] = useState({ start_date: "", end_date: "" });
    const [activeFilter, setActiveFilter] = useState({
        start_date: "",
        end_date: "",
    });

    // ─── INITIAL FETCH ──────────────────────────────────────────────────
    useEffect(() => {
        (async () => {
            try {
                const [dash, sales, profit, top] = await Promise.all([
                    getDashboard(),
                    getMonthlySales(),
                    getMonthlyProfit(),
                    getTopProducts(),
                ]);
                setDashboard(dash.data);
                setMonthlySales(fillMonths(sales.data ?? [], "total_sales"));
                setMonthlyProfit(fillMonths(profit.data ?? [], "total_profit"));
                setTopProducts(top.data ?? []);
            } catch (error) {
                console.log(error.response?.data ?? error);
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    // ─── REFETCH ANALYTICS (saat apply/reset filter) ────────────────────
    // Extract ke fungsi terpisah supaya bisa di-reuse dari handleApply & handleReset.
    // Strip key kosong dari params supaya backend tidak terima ?start_date=&end_date=
    // (walaupun backend kita robust, kebiasaan baik kirim payload bersih).
    const fetchAnalytics = async (params) => {
        const cleanParams = {};
        if (params.start_date) cleanParams.start_date = params.start_date;
        if (params.end_date) cleanParams.end_date = params.end_date;

        setAnalyticsLoading(true);
        try {
            const [sales, profit, top] = await Promise.all([
                getMonthlySales(cleanParams),
                getMonthlyProfit(cleanParams),
                getTopProducts(cleanParams),
            ]);
            setMonthlySales(fillMonths(sales.data ?? [], "total_sales"));
            setMonthlyProfit(fillMonths(profit.data ?? [], "total_profit"));
            setTopProducts(top.data ?? []);
        } catch (error) {
            console.log(error.response?.data ?? error);
        } finally {
            setAnalyticsLoading(false);
        }
    };

    // ─── HANDLERS ───────────────────────────────────────────────────────
    const handleApply = (e) => {
        e.preventDefault();
        // Validasi sederhana: kalau cuma satu yang diisi, kasih warning.
        // Backend juga akan skip filter kalau hanya satu, jadi UX-nya
        // user mengira filter aktif padahal tidak.
        if (
            (filter.start_date && !filter.end_date) ||
            (!filter.start_date && filter.end_date)
        ) {
            toast.error("Isi DUA tanggal sekaligus, atau kosongkan keduanya.");
            return;
        }
        setActiveFilter(filter);
        fetchAnalytics(filter);
    };

    const handleReset = () => {
        const empty = { start_date: "", end_date: "" };
        setFilter(empty);
        setActiveFilter(empty);
        fetchAnalytics(empty);
    };

    // Derived: apakah ada filter yang sedang aktif?
    const hasActiveFilter = activeFilter.start_date && activeFilter.end_date;

    // ─── RENDER ─────────────────────────────────────────────────────────
    // Loading state: skeleton yang mimic struktur dashboard.
    // User langsung dapat hint visual apa yang lagi load.
    if (loading) {
        return <DashboardSkeleton />;
    }

    return (
        <div className="space-y-6">
            {/* ─── ROW 1 — 4 SUMMARY CARDS (all-time) ──────────────── */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <StatCard
                    label="Total Transactions"
                    value={dashboard?.total_transactions ?? 0}
                />
                <StatCard
                    label="Total Products"
                    value={dashboard?.total_products ?? 0}
                />
                <StatCard
                    label="Total Sales"
                    value={formatRupiah(dashboard?.total_sales)}
                />
                <StatCard
                    label="Total Profit"
                    value={formatRupiah(dashboard?.total_profit)}
                    accent={
                        Number(dashboard?.total_profit) >= 0
                            ? "text-green-600"
                            : "text-red-600"
                    }
                />
            </div>

            {/* ─── ROW 2 — 3 PERIODIC SNAPSHOT CARDS (week/month/year ini) ── */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <PeriodCard
                    title="This Week"
                    sales={dashboard?.weekly?.sales}
                    profit={dashboard?.weekly?.profit}
                />
                <PeriodCard
                    title="This Month"
                    sales={dashboard?.monthly?.sales}
                    profit={dashboard?.monthly?.profit}
                />
                <PeriodCard
                    title="This Year"
                    sales={dashboard?.yearly?.sales}
                    profit={dashboard?.yearly?.profit}
                />
            </div>

            {/* ─── FILTER SECTION ──────────────────────────────────── */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                <form
                    onSubmit={handleApply}
                    className="flex flex-col md:flex-row gap-3 md:items-end"
                >
                    <div className="md:flex-1">
                        <label className="block text-xs font-medium text-gray-500 mb-1">
                            Start Date
                        </label>
                        <input
                            type="date"
                            className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
                            value={filter.start_date}
                            onChange={(e) =>
                                setFilter({
                                    ...filter,
                                    start_date: e.target.value,
                                })
                            }
                        />
                    </div>
                    <div className="md:flex-1">
                        <label className="block text-xs font-medium text-gray-500 mb-1">
                            End Date
                        </label>
                        <input
                            type="date"
                            className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
                            value={filter.end_date}
                            onChange={(e) =>
                                setFilter({
                                    ...filter,
                                    end_date: e.target.value,
                                })
                            }
                        />
                    </div>
                    <div className="flex gap-2">
                        <button
                            type="submit"
                            disabled={analyticsLoading}
                            className="bg-gray-900 text-white px-5 py-2 rounded-lg text-sm hover:bg-gray-800 disabled:bg-gray-400 disabled:cursor-not-allowed"
                        >
                            {analyticsLoading ? "Applying…" : "Apply Filter"}
                        </button>
                        {hasActiveFilter && (
                            <button
                                type="button"
                                onClick={handleReset}
                                disabled={analyticsLoading}
                                className="border border-gray-300 text-gray-700 px-5 py-2 rounded-lg text-sm hover:bg-gray-50 disabled:cursor-not-allowed"
                            >
                                Reset
                            </button>
                        )}
                    </div>
                </form>

                {/* Indikator filter aktif — muncul HANYA kalau ada filter di-apply */}
                {hasActiveFilter && (
                    <p className="text-xs text-gray-700 mt-3 bg-blue-50 px-3 py-2 rounded-lg">
                        📊 Menampilkan data dari{" "}
                        <strong>{formatDate(activeFilter.start_date)}</strong> sampai{" "}
                        <strong>{formatDate(activeFilter.end_date)}</strong>
                    </p>
                )}
                <p className="text-xs text-gray-400 mt-2">
                    Filter ini hanya memengaruhi <strong>Charts</strong> &{" "}
                    <strong>Top Products</strong> di bawah. Cards di atas tetap
                    menampilkan total all-time.
                </p>
            </div>

            {/* ─── ROW 3 — 2 LINE CHARTS ───────────────────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <ChartCard
                    title="Monthly Sales"
                    data={monthlySales}
                    color="#3b82f6"
                    label="Sales"
                    loading={analyticsLoading}
                />
                <ChartCard
                    title="Monthly Profit"
                    data={monthlyProfit}
                    color="#22c55e"
                    label="Profit"
                    loading={analyticsLoading}
                />
            </div>

            {/* ─── ROW 4 — TOP PRODUCTS TABLE ──────────────────────── */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-semibold text-gray-700">
                        Top Products
                    </h3>
                    {analyticsLoading && (
                        <span className="text-xs text-gray-400">Updating…</span>
                    )}
                </div>

                {topProducts.length === 0 ? (
                    <p className="text-sm text-gray-500 italic">
                        {hasActiveFilter
                            ? "Tidak ada data di rentang tanggal ini."
                            : "No sales data yet."}
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50 text-left">
                                <tr>
                                    <th className="px-3 py-2">#</th>
                                    <th className="px-3 py-2">Product</th>
                                    <th className="px-3 py-2 text-right">Qty Sold</th>
                                    <th className="px-3 py-2 text-right">Total Sales</th>
                                    <th className="px-3 py-2 text-right">Total Profit</th>
                                </tr>
                            </thead>
                            <tbody>
                                {topProducts.map((p, idx) => (
                                    <tr key={p.product_name} className="border-t">
                                        <td className="px-3 py-2 text-gray-500">
                                            {idx + 1}
                                        </td>
                                        <td className="px-3 py-2 font-medium">
                                            {p.product_name}
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            {p.total_qty}
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            {formatRupiah(p.total_sales)}
                                        </td>
                                        <td className="px-3 py-2 text-right font-medium text-green-600">
                                            {formatRupiah(p.total_profit)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}

/**
 * DashboardSkeleton — placeholder yang mimic struktur dashboard saat loading.
 * Layout-nya sama dengan dashboard asli supaya transisi mulus.
 */
function DashboardSkeleton() {
    return (
        <div className="space-y-6">
            {/* 4 stat cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                    <div
                        key={i}
                        className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100"
                    >
                        <Skeleton className="h-3 w-24 mb-3" />
                        <Skeleton className="h-7 w-32" />
                    </div>
                ))}
            </div>

            {/* 3 period cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                    <div
                        key={i}
                        className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100"
                    >
                        <Skeleton className="h-4 w-24 mb-3" />
                        <Skeleton className="h-3 w-full mb-2" />
                        <Skeleton className="h-3 w-full" />
                    </div>
                ))}
            </div>

            {/* Filter bar */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                <Skeleton className="h-10 w-full" />
            </div>

            {/* 2 charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                    <Skeleton className="h-4 w-32 mb-4" />
                    <Skeleton className="h-64 w-full" />
                </div>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                    <Skeleton className="h-4 w-32 mb-4" />
                    <Skeleton className="h-64 w-full" />
                </div>
            </div>

            {/* Top products */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                <Skeleton className="h-4 w-32 mb-4" />
                <div className="space-y-2">
                    {[1, 2, 3, 4, 5].map((i) => (
                        <Skeleton key={i} className="h-8 w-full" />
                    ))}
                </div>
            </div>
        </div>
    );
}

export default DashboardPage;
