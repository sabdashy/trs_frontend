/**
 * ExpeditionPage — daftar master ekspedisi.
 *
 * Akses: semua user bisa lihat. CRUD owner only (button hidden untuk finance).
 * Sebelumnya hardcoded JNT/JNE/SiCepat di transactionStatus.js, sekarang
 * jadi master data yang owner bisa kelola.
 */

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    getExpeditions,
    deleteExpedition,
} from "../services/expeditionService";
import { useToast } from "../components/ui/ToastProvider";
import { useConfirm } from "../components/ui/ConfirmProvider";
import { Skeleton } from "../components/ui/Skeleton";
import { Pagination } from "../components/ui/Pagination";
import { canManageMaster } from "../utils/auth";

function ExpeditionPage() {
    const toast = useToast();
    const confirm = useConfirm();
    const [expeditions, setExpeditions] = useState([]);
    const [pagination, setPagination] = useState(null);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [activeSearch, setActiveSearch] = useState("");
    const [page, setPage] = useState(1);

    useEffect(() => {
        fetchExpeditions();
    }, [activeSearch, page]);

    const fetchExpeditions = async () => {
        setLoading(true);
        try {
            const params = { page };
            if (activeSearch) params.search = activeSearch;
            const response = await getExpeditions(params);
            setExpeditions(response.data);
            setPagination(response.pagination);
        } catch (error) {
            console.log(error);
            toast.error("Gagal memuat ekspedisi.");
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        setActiveSearch(search.trim());
        setPage(1);
    };

    const handleClearSearch = () => {
        setSearch("");
        setActiveSearch("");
        setPage(1);
    };

    const handleDelete = async (id, name) => {
        const ok = await confirm({
            title: "Hapus ekspedisi?",
            message: `Ekspedisi "${name}" akan dihapus. Kalau masih dipakai transaksi, action ini akan gagal — alternatifnya, set Aktif = false untuk disable tanpa hapus.`,
            confirmText: "Hapus",
            danger: true,
        });
        if (!ok) return;
        try {
            await deleteExpedition(id);
            toast.success("Ekspedisi berhasil dihapus.");
            fetchExpeditions();
        } catch (error) {
            toast.error(
                error.response?.data?.message ?? "Gagal menghapus ekspedisi."
            );
        }
    };

    return (
        <div>
            <div className="flex justify-between items-start mb-6 gap-4">
                <div>
                    <h1 className="text-3xl font-bold">Ekspedisi</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Master kurir pengiriman untuk transaksi
                    </p>
                </div>
                {canManageMaster() && (
                    <Link
                        to="/dashboard/expeditions/create"
                        className="bg-black text-white px-4 py-2 rounded-lg text-sm hover:bg-gray-800"
                    >
                        + Add Ekspedisi
                    </Link>
                )}
            </div>

            {/* SEARCH BAR */}
            <form onSubmit={handleSearch} className="flex gap-2 mb-4">
                <input
                    type="text"
                    placeholder="Cari nama / code..."
                    className="flex-1 border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                <button
                    type="submit"
                    className="bg-gray-900 text-white px-5 py-2 rounded-lg text-sm hover:bg-gray-800"
                >
                    🔍 Search
                </button>
                {search && (
                    <button
                        type="button"
                        onClick={handleClearSearch}
                        className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm hover:bg-gray-50"
                    >
                        Clear
                    </button>
                )}
            </form>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                {loading ? (
                    <div className="p-4 space-y-3">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="flex gap-4 items-center">
                                <Skeleton className="h-4 w-32" />
                                <Skeleton className="h-4 w-16" />
                                <Skeleton className="h-4 flex-1" />
                                <Skeleton className="h-4 w-16" />
                                <Skeleton className="h-7 w-24" />
                            </div>
                        ))}
                    </div>
                ) : expeditions.length === 0 ? (
                    <div className="p-10 text-center text-gray-500 text-sm">
                        {activeSearch
                            ? `Tidak ada ekspedisi yang match "${activeSearch}"`
                            : "Belum ada ekspedisi."}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-500">
                                <tr>
                                    <th className="px-4 py-3">Nama</th>
                                    <th className="px-4 py-3">Code</th>
                                    <th className="px-4 py-3">Description</th>
                                    <th className="px-4 py-3 text-center">Status</th>
                                    <th className="px-4 py-3 text-center">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {expeditions.map((e) => (
                                    <tr
                                        key={e.id}
                                        className="border-t hover:bg-gray-50 transition"
                                    >
                                        <td className="px-4 py-3 font-medium text-gray-900">
                                            {e.name}
                                        </td>
                                        <td className="px-4 py-3 font-mono text-xs text-gray-600">
                                            {e.code ?? (
                                                <span className="text-gray-400 italic">
                                                    —
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-gray-700 max-w-xs truncate">
                                            {e.description ?? (
                                                <span className="text-gray-400 italic">
                                                    —
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            {e.is_active ? (
                                                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200">
                                                    Aktif
                                                </span>
                                            ) : (
                                                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600 border border-gray-200">
                                                    Nonaktif
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            {canManageMaster() ? (
                                                <div className="flex gap-2 justify-center">
                                                    <Link
                                                        to={`/dashboard/expeditions/edit/${e.id}`}
                                                        className="bg-yellow-500 text-white px-3 py-1.5 rounded-lg text-xs hover:bg-yellow-600"
                                                    >
                                                        Edit
                                                    </Link>
                                                    <button
                                                        onClick={() =>
                                                            handleDelete(e.id, e.name)
                                                        }
                                                        className="bg-red-500 text-white px-3 py-1.5 rounded-lg text-xs hover:bg-red-600"
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            ) : (
                                                <span className="text-xs text-gray-400 italic block text-center">
                                                    View only
                                                </span>
                                            )}
                                        </td>
                                    </tr>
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

export default ExpeditionPage;
