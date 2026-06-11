import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    getExpeditionById,
    updateExpedition,
} from "../services/expeditionService";
import { useToast } from "../components/ui/ToastProvider";
import { Skeleton } from "../components/ui/Skeleton";

function ExpeditionEditPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const toast = useToast();

    const [form, setForm] = useState({
        name: "",
        code: "",
        description: "",
        is_active: true,
    });
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [usageCount, setUsageCount] = useState(0);

    useEffect(() => {
        (async () => {
            try {
                const response = await getExpeditionById(id);
                const e = response.data;
                setForm({
                    name: e.name ?? "",
                    code: e.code ?? "",
                    description: e.description ?? "",
                    is_active: e.is_active ?? true,
                });
                setUsageCount(e.sales_transactions_count ?? 0);
            } catch (error) {
                console.log(error);
                toast.error(
                    error.response?.data?.message ?? "Ekspedisi tidak ditemukan."
                );
                navigate("/dashboard/expeditions");
            } finally {
                setLoading(false);
            }
        })();
    }, [id]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setErrors({});
        try {
            await updateExpedition(id, form);
            toast.success("Ekspedisi updated!");
            navigate("/dashboard/expeditions");
        } catch (error) {
            console.log(error.response?.data);
            setErrors(error.response?.data?.errors ?? {});
            toast.error(
                error.response?.data?.message ?? "Gagal update ekspedisi."
            );
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="max-w-2xl mx-auto">
                <Skeleton className="h-8 w-48 mb-6" />
                <div className="bg-white p-6 rounded-2xl shadow space-y-5">
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i}>
                            <Skeleton className="h-3 w-20 mb-2" />
                            <Skeleton className="h-11 w-full" />
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-3xl font-bold">Edit Ekspedisi</h1>
                <button
                    type="button"
                    onClick={() => navigate("/dashboard/expeditions")}
                    className="text-gray-600 hover:text-black"
                >
                    ← Back
                </button>
            </div>

            {usageCount > 0 && (
                <div className="bg-blue-50 border border-blue-200 text-blue-800 px-4 py-3 rounded-lg text-sm mb-4">
                    ℹ Ekspedisi ini dipakai di <strong>{usageCount} transaksi</strong>.
                    Mengubah nama tetap aman (snapshot di transaksi historis tidak terganggu).
                </div>
            )}

            <form
                onSubmit={handleSubmit}
                className="bg-white p-6 rounded-2xl shadow space-y-5"
            >
                <div>
                    <label className="block mb-2 text-sm font-medium">
                        Nama <span className="text-red-600">*</span>
                    </label>
                    <input
                        type="text"
                        className="w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black"
                        value={form.name}
                        onChange={(e) =>
                            setForm({ ...form, name: e.target.value })
                        }
                    />
                    {errors.name && (
                        <p className="text-red-600 text-sm mt-1">
                            {errors.name[0]}
                        </p>
                    )}
                </div>

                <div>
                    <label className="block mb-2 text-sm font-medium">
                        Code{" "}
                        <span className="text-gray-400 text-xs">(optional)</span>
                    </label>
                    <input
                        type="text"
                        className="w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black"
                        value={form.code}
                        onChange={(e) =>
                            setForm({ ...form, code: e.target.value })
                        }
                    />
                    {errors.code && (
                        <p className="text-red-600 text-sm mt-1">
                            {errors.code[0]}
                        </p>
                    )}
                </div>

                <div>
                    <label className="block mb-2 text-sm font-medium">
                        Description{" "}
                        <span className="text-gray-400 text-xs">(optional)</span>
                    </label>
                    <textarea
                        rows="3"
                        className="w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black resize-none"
                        value={form.description}
                        onChange={(e) =>
                            setForm({ ...form, description: e.target.value })
                        }
                    />
                </div>

                <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                        type="checkbox"
                        className="w-4 h-4 rounded"
                        checked={form.is_active}
                        onChange={(e) =>
                            setForm({ ...form, is_active: e.target.checked })
                        }
                    />
                    <span className="text-sm">
                        Aktif{" "}
                        <span className="text-gray-400 text-xs">
                            (kalau dimatikan, tidak muncul di dropdown form transaksi)
                        </span>
                    </span>
                </label>

                <div className="flex gap-2 pt-3 border-t">
                    <button
                        type="submit"
                        disabled={submitting}
                        className="flex-1 bg-black text-white px-6 py-3 rounded-lg hover:bg-gray-800 disabled:bg-gray-400 disabled:cursor-not-allowed"
                    >
                        {submitting ? "Updating…" : "Update Ekspedisi"}
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate("/dashboard/expeditions")}
                        className="border border-gray-300 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-50"
                    >
                        Cancel
                    </button>
                </div>
            </form>
        </div>
    );
}

export default ExpeditionEditPage;
