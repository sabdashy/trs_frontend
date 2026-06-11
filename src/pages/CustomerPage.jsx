/**
 * CustomerPage — daftar customer dengan search.
 *
 * Endpoint: GET /api/customers (paginated, support ?search=)
 * Pattern mirip TransactionPage tapi tanpa status workflow.
 */

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { deleteCustomer, getCustomers } from "../services/customerService";
import { Skeleton } from "../components/ui/Skeleton";
import { useToast } from "../components/ui/ToastProvider";
import { useConfirm } from "../components/ui/ConfirmProvider";
import { Pagination } from "../components/ui/Pagination";
import { canDelete } from "../utils/auth";

function CustomerPage() {
    const toast = useToast();
    const confirm = useConfirm();
    const [customers, setCustomers] = useState([]);
    const [pagination, setPagination] = useState(null);
    const [loading, setLoading] = useState(true);
    // Search local state — onChange tidak langsung trigger fetch (debounce manual)
    const [search, setSearch] = useState("");
    const [activeSearch, setActiveSearch] = useState("");
    const [page, setPage] = useState(1);

    // Refetch saat activeSearch atau page berubah
    useEffect(() => {
        fetchCustomers();
    }, [activeSearch, page]);

    const fetchCustomers = async () => {
        setLoading(true);
        try {
            const params = { page };
            if (activeSearch) params.search = activeSearch;
            const response = await getCustomers(params);
            setCustomers(response.data);
            setPagination(response.pagination);
        } catch (error) {
            console.log(error);
            toast.error("Gagal memuat customer.");
        } finally {
            setLoading(false);
        }
    };

    // Submit search saat user tekan Enter atau klik tombol Search
    const handleSearch = (e) => {
        e.preventDefault();
        setActiveSearch(search.trim());
        setPage(1); // reset page saat search baru
    };

    const handleClearSearch = () => {
        setSearch("");
        setActiveSearch("");
        setPage(1);
    };

    const handleDelete = async (id, name) => {
        const ok = await confirm({
            title: "Hapus customer?",
            message: `Customer "${name}" akan dihapus. Aksi tidak bisa di-undo.`,
            confirmText: "Hapus",
            danger: true,
        });
        if (!ok) return;
        try {
            await deleteCustomer(id);
            toast.success("Customer berhasil dihapus.");
            fetchCustomers();
        } catch (error) {
            toast.error(
                error.response?.data?.message ?? "Gagal menghapus customer."
            );
        }
    };

    return (
        <div>
            {/* HEADER */}
            <div className="flex justify-between items-start mb-6 gap-4">
                <div>
                    <h1 className="text-3xl font-bold">Customers</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Master data customer untuk pencatatan transaksi
                    </p>
                </div>
                <Link
                    to="/dashboard/customers/create"
                    className="bg-black text-white px-4 py-2 rounded-lg text-sm hover:bg-gray-800"
                >
                    + Add Customer
                </Link>
            </div>

            {/* SEARCH BAR */}
            <form
                onSubmit={handleSearch}
                className="flex gap-2 mb-4"
            >
                <input
                    type="text"
                    placeholder="Cari nama / phone / email..."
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

            {/* TABLE / LOADING / EMPTY */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                {loading ? (
                    <div className="p-4 space-y-3">
                        {[1, 2, 3, 4, 5].map((i) => (
                            <div key={i} className="flex gap-4 items-center">
                                <Skeleton className="h-4 w-32" />
                                <Skeleton className="h-4 w-28" />
                                <Skeleton className="h-4 flex-1" />
                                <Skeleton className="h-4 w-48" />
                                <Skeleton className="h-7 w-32" />
                            </div>
                        ))}
                    </div>
                ) : customers.length === 0 ? (
                    <div className="p-10 text-center">
                        <p className="text-gray-500 text-sm mb-3">
                            {search
                                ? `Tidak ada customer yang match "${search}"`
                                : "Belum ada customer."}
                        </p>
                        {!search && (
                            <Link
                                to="/dashboard/customers/create"
                                className="text-sm text-blue-600 hover:underline"
                            >
                                + Tambah customer pertama
                            </Link>
                        )}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-500">
                                <tr>
                                    <th className="px-4 py-3">Name</th>
                                    <th className="px-4 py-3">Phone</th>
                                    <th className="px-4 py-3">Email</th>
                                    <th className="px-4 py-3">Address</th>
                                    <th className="px-4 py-3 text-center">
                                        Action
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {customers.map((c) => (
                                    <tr
                                        key={c.id}
                                        className="border-t hover:bg-gray-50 transition"
                                    >
                                        <td className="px-4 py-3 font-medium text-gray-900">
                                            {c.name}
                                        </td>
                                        <td className="px-4 py-3 text-gray-700">
                                            {c.phone}
                                        </td>
                                        <td className="px-4 py-3 text-gray-700">
                                            {c.email}
                                        </td>
                                        <td className="px-4 py-3 text-gray-700 max-w-xs truncate">
                                            {c.address}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex gap-2 justify-center">
                                                <Link
                                                    to={`/dashboard/customers/edit/${c.id}`}
                                                    className="bg-yellow-500 text-white px-3 py-1.5 rounded-lg text-xs hover:bg-yellow-600"
                                                >
                                                    Edit
                                                </Link>
                                                {canDelete() && (
                                                    <button
                                                        onClick={() =>
                                                            handleDelete(c.id, c.name)
                                                        }
                                                        className="bg-red-500 text-white px-3 py-1.5 rounded-lg text-xs hover:bg-red-600"
                                                    >
                                                        Delete
                                                    </button>
                                                )}
                                            </div>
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

export default CustomerPage;
