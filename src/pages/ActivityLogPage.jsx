/**
 * ActivityLogPage — audit trail dashboard (owner-only).
 *
 * Endpoint: GET /api/activity-logs
 * Display: timestamp | user | action | subject | changes
 *
 * Filter:
 *   - User (causer)
 *   - Event (created/updated/deleted)
 *   - Log name (kategori model)
 *   - Date range
 *
 * Sumber data Spatie Activity Log:
 *   - log.event = "created" | "updated" | "deleted"
 *   - log.log_name = "user" | "customer" | "product" | "product_type" | "transaction"
 *   - log.subject_type = "App\Models\..." (kelas model)
 *   - log.subject_id = ID record
 *   - log.causer = relasi user yang melakukan (eager loaded)
 *   - log.properties = JSON { old: {...}, attributes: {...} } untuk update
 *                    = JSON { attributes: {...} } untuk created
 *                    = JSON { old: {...} } untuk deleted
 */

import { useEffect, useState } from "react";
import { getActivityLogs } from "../services/activityLogService";
import { getUsers } from "../services/userService";
import { useToast } from "../components/ui/ToastProvider";
import { Skeleton } from "../components/ui/Skeleton";
import { Pagination } from "../components/ui/Pagination";
import { formatDate, formatRupiah } from "../utils/format";

// ─── KONSTANTA ──────────────────────────────────────────────────────────

const EVENT_OPTIONS = [
    { value: "", label: "Semua Event" },
    { value: "created", label: "Created" },
    { value: "updated", label: "Updated" },
    { value: "deleted", label: "Deleted" },
];

const LOG_NAME_OPTIONS = [
    { value: "", label: "Semua Kategori" },
    { value: "user", label: "User" },
    { value: "customer", label: "Customer" },
    { value: "product", label: "Product" },
    { value: "product_type", label: "Product Type" },
    { value: "transaction", label: "Transaction" },
];

// Mapping event → warna badge
const EVENT_BADGE_CLASS = {
    created: "bg-green-100 text-green-800 border-green-200",
    updated: "bg-blue-100 text-blue-800 border-blue-200",
    deleted: "bg-red-100 text-red-800 border-red-200",
};

// Mapping subject_type (FQCN) → display name
const SUBJECT_TYPE_LABEL = {
    "App\\Models\\User": "User",
    "App\\Models\\Customer": "Customer",
    "App\\Models\\Product": "Product",
    "App\\Models\\ProductType": "ProductType",
    "App\\Models\\SalesTransaction": "Transaction",
};

// ─── HELPER ─────────────────────────────────────────────────────────────

/**
 * Format timestamp jadi "23 Mei 2026 14:30".
 */
const formatTimestamp = (iso) => {
    if (!iso) return "—";
    const date = new Date(iso);
    return new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(date);
};

/**
 * Format properties JSON jadi readable diff.
 * Contoh:
 *   { old: { price: 24000000 }, attributes: { price: 25000000 } }
 *   → "price: Rp 24.000.000 → Rp 25.000.000"
 *
 * Field yang values-nya angka & terlihat seperti harga → format Rupiah.
 * Sisanya tampil apa adanya.
 */
const formatPropertyValue = (key, val) => {
    if (val === null || val === undefined) return "—";
    // Heuristic: kalau key mengandung "price", "amount", "subtotal", "profit", "cost",
    // dan value numerik → format Rupiah
    const priceKeys = ["price", "amount", "subtotal", "profit", "cost", "tax"];
    const isPriceField = priceKeys.some((k) => key.toLowerCase().includes(k));
    if (isPriceField && !isNaN(Number(val))) {
        return formatRupiah(val);
    }
    return String(val);
};

/**
 * Render diff per field untuk event "updated".
 * Return array of { field, oldValue, newValue }.
 */
const buildDiff = (properties) => {
    if (!properties) return [];
    const oldVals = properties.old ?? {};
    const newVals = properties.attributes ?? {};
    const allKeys = new Set([
        ...Object.keys(oldVals),
        ...Object.keys(newVals),
    ]);
    return Array.from(allKeys).map((field) => ({
        field,
        oldValue: oldVals[field],
        newValue: newVals[field],
    }));
};

// ─── MAIN COMPONENT ─────────────────────────────────────────────────────

function ActivityLogPage() {
    const toast = useToast();
    const [logs, setLogs] = useState([]);
    const [pagination, setPagination] = useState(null);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);

    // Form filter & active filter — pattern sama dengan TransactionPage
    const [filterForm, setFilterForm] = useState({
        causer_id: "",
        event: "",
        log_name: "",
        start_date: "",
        end_date: "",
    });
    const [activeFilter, setActiveFilter] = useState({
        causer_id: "",
        event: "",
        log_name: "",
        start_date: "",
        end_date: "",
    });
    const [page, setPage] = useState(1);

    // ─── FETCH ──────────────────────────────────────────────────────────
    useEffect(() => {
        fetchUsers(); // sekali saja untuk dropdown filter
    }, []);

    useEffect(() => {
        fetchLogs();
    }, [activeFilter, page]);

    const fetchUsers = async () => {
        try {
            const response = await getUsers();
            setUsers(response.data);
        } catch (error) {
            console.log(error);
        }
    };

    const fetchLogs = async () => {
        setLoading(true);
        try {
            // Strip key kosong supaya tidak kirim query string kosong
            const params = { page };
            Object.entries(activeFilter).forEach(([k, v]) => {
                if (v) params[k] = v;
            });

            const response = await getActivityLogs(params);
            setLogs(response.data);
            setPagination(response.pagination);
        } catch (error) {
            console.log(error);
            toast.error(
                error.response?.data?.message ?? "Gagal memuat activity log."
            );
        } finally {
            setLoading(false);
        }
    };

    // ─── HANDLERS ───────────────────────────────────────────────────────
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
        const empty = {
            causer_id: "",
            event: "",
            log_name: "",
            start_date: "",
            end_date: "",
        };
        setFilterForm(empty);
        setActiveFilter(empty);
        setPage(1);
    };

    const hasActiveFilter = Object.values(activeFilter).some((v) => v);

    // ─── RENDER ─────────────────────────────────────────────────────────
    return (
        <div>
            {/* HEADER */}
            <div className="mb-6">
                <h1 className="text-3xl font-bold">Activity Log</h1>
                <p className="text-sm text-gray-500 mt-1">
                    Jejak audit semua perubahan data — siapa, kapan, ubah apa.
                </p>
            </div>

            {/* FILTER BAR */}
            <form
                onSubmit={handleApplyFilter}
                className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mb-4 space-y-3"
            >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* User filter */}
                    <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1">
                            User
                        </label>
                        <select
                            className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
                            value={filterForm.causer_id}
                            onChange={(e) =>
                                setFilterForm({
                                    ...filterForm,
                                    causer_id: e.target.value,
                                })
                            }
                        >
                            <option value="">Semua User</option>
                            {users.map((u) => (
                                <option key={u.id} value={u.id}>
                                    {u.name} ({u.role})
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Event filter */}
                    <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1">
                            Event
                        </label>
                        <select
                            className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
                            value={filterForm.event}
                            onChange={(e) =>
                                setFilterForm({
                                    ...filterForm,
                                    event: e.target.value,
                                })
                            }
                        >
                            {EVENT_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Log name (kategori) filter */}
                    <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1">
                            Kategori
                        </label>
                        <select
                            className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
                            value={filterForm.log_name}
                            onChange={(e) =>
                                setFilterForm({
                                    ...filterForm,
                                    log_name: e.target.value,
                                })
                            }
                        >
                            {LOG_NAME_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                    <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1">
                            Start Date
                        </label>
                        <input
                            type="date"
                            className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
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
                            className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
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
                </div>
            </form>

            {/* TABLE */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                {loading ? (
                    <div className="p-4 space-y-3">
                        {[1, 2, 3, 4, 5].map((i) => (
                            <div key={i} className="flex gap-4 items-center">
                                <Skeleton className="h-4 w-32" />
                                <Skeleton className="h-4 w-24" />
                                <Skeleton className="h-4 w-20" />
                                <Skeleton className="h-4 w-28" />
                                <Skeleton className="h-4 flex-1" />
                            </div>
                        ))}
                    </div>
                ) : logs.length === 0 ? (
                    <div className="p-10 text-center text-gray-500 text-sm">
                        {hasActiveFilter
                            ? "Tidak ada log yang match filter."
                            : "Belum ada aktivitas tercatat."}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-500">
                                <tr>
                                    <th className="px-4 py-3">Waktu</th>
                                    <th className="px-4 py-3">User</th>
                                    <th className="px-4 py-3">Event</th>
                                    <th className="px-4 py-3">Subject</th>
                                    <th className="px-4 py-3">Perubahan</th>
                                </tr>
                            </thead>
                            <tbody>
                                {logs.map((log) => (
                                    <LogRow key={log.id} log={log} />
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
    );
}

/**
 * LogRow — satu baris activity log.
 * Pisah jadi komponen sendiri supaya logic format diff lebih clean.
 */
function LogRow({ log }) {
    const subjectLabel =
        SUBJECT_TYPE_LABEL[log.subject_type] ??
        log.subject_type?.split("\\").pop() ??
        "—";
    const eventBadgeClass =
        EVENT_BADGE_CLASS[log.event] ??
        "bg-gray-100 text-gray-800 border-gray-200";

    const diff = log.event === "updated" ? buildDiff(log.properties) : [];
    const createdProps =
        log.event === "created" ? log.properties?.attributes ?? {} : {};
    const deletedProps =
        log.event === "deleted" ? log.properties?.old ?? {} : {};

    return (
        <tr className="border-t hover:bg-gray-50 transition align-top">
            {/* Waktu */}
            <td className="px-4 py-3 whitespace-nowrap text-gray-700 text-xs">
                {formatTimestamp(log.created_at)}
            </td>

            {/* User (causer) */}
            <td className="px-4 py-3">
                {log.causer ? (
                    <>
                        <p className="font-medium text-gray-900">
                            {log.causer.name}
                        </p>
                        <p className="text-xs text-gray-500 capitalize">
                            {log.causer.role}
                        </p>
                    </>
                ) : (
                    <span className="text-xs text-gray-400 italic">
                        System
                    </span>
                )}
            </td>

            {/* Event badge */}
            <td className="px-4 py-3">
                <span
                    className={
                        "inline-flex px-2 py-0.5 rounded-full text-xs font-medium border " +
                        eventBadgeClass
                    }
                >
                    {log.event}
                </span>
            </td>

            {/* Subject */}
            <td className="px-4 py-3">
                <p className="font-medium text-gray-900">{subjectLabel}</p>
                <p className="text-xs text-gray-500 font-mono">
                    #{log.subject_id}
                </p>
            </td>

            {/* Perubahan — render berbeda per event */}
            <td className="px-4 py-3 max-w-md">
                {log.event === "updated" && diff.length > 0 && (
                    <div className="space-y-1">
                        {diff.map((d) => (
                            <div key={d.field} className="text-xs">
                                <span className="font-medium text-gray-700">
                                    {d.field}:
                                </span>{" "}
                                <span className="text-red-600 line-through">
                                    {formatPropertyValue(d.field, d.oldValue)}
                                </span>{" "}
                                <span className="text-gray-400">→</span>{" "}
                                <span className="text-green-700">
                                    {formatPropertyValue(d.field, d.newValue)}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
                {log.event === "created" && (
                    <div className="space-y-1">
                        <p className="text-xs text-gray-500 italic mb-1">
                            Dibuat dengan:
                        </p>
                        {Object.entries(createdProps).map(([k, v]) => (
                            <div key={k} className="text-xs">
                                <span className="font-medium text-gray-700">
                                    {k}:
                                </span>{" "}
                                <span className="text-gray-700">
                                    {formatPropertyValue(k, v)}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
                {log.event === "deleted" && (
                    <p className="text-xs text-gray-500 italic">
                        Record dihapus (id #{log.subject_id})
                    </p>
                )}
            </td>
        </tr>
    );
}

export default ActivityLogPage;
