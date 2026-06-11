import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    getCustomerById,
    updateCustomer,
} from "../services/customerService";
import { useToast } from "../components/ui/ToastProvider";
import { Skeleton } from "../components/ui/Skeleton";

function CustomerEditPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const toast = useToast();

    const [form, setForm] = useState({
        name: "",
        phone: "",
        email: "",
        address: "",
    });
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        (async () => {
            try {
                const response = await getCustomerById(id);
                const c = response.data;
                setForm({
                    name: c.name ?? "",
                    phone: c.phone ?? "",
                    email: c.email ?? "",
                    address: c.address ?? "",
                });
            } catch (error) {
                console.log(error);
                // Tampilkan message asli dari backend kalau ada (mis. SQL error 500),
                // bukan generic "tidak ditemukan" yang misleading.
                toast.error(
                    error.response?.data?.message ??
                        "Customer tidak ditemukan."
                );
                navigate("/dashboard/customers");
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
            await updateCustomer(id, form);
            toast.success("Customer updated!");
            navigate("/dashboard/customers");
        } catch (error) {
            console.log(error.response?.data);
            setErrors(error.response?.data?.errors ?? {});
            toast.error(
                error.response?.data?.message ?? "Gagal update customer."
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
                <h1 className="text-3xl font-bold">Edit Customer</h1>
                <button
                    type="button"
                    onClick={() => navigate("/dashboard/customers")}
                    className="text-gray-600 hover:text-black"
                >
                    ← Back
                </button>
            </div>

            <form
                onSubmit={handleSubmit}
                className="bg-white p-6 rounded-2xl shadow space-y-5"
            >
                <div>
                    <label className="block mb-2 text-sm font-medium">
                        Name <span className="text-red-600">*</span>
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
                        Phone / WhatsApp <span className="text-red-600">*</span>
                    </label>
                    <input
                        type="text"
                        className="w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black"
                        value={form.phone}
                        onChange={(e) =>
                            setForm({ ...form, phone: e.target.value })
                        }
                    />
                    {errors.phone && (
                        <p className="text-red-600 text-sm mt-1">
                            {errors.phone[0]}
                        </p>
                    )}
                </div>

                <div>
                    <label className="block mb-2 text-sm font-medium">
                        Email <span className="text-red-600">*</span>
                    </label>
                    <input
                        type="email"
                        className="w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black"
                        value={form.email}
                        onChange={(e) =>
                            setForm({ ...form, email: e.target.value })
                        }
                    />
                    {errors.email && (
                        <p className="text-red-600 text-sm mt-1">
                            {errors.email[0]}
                        </p>
                    )}
                </div>

                <div>
                    <label className="block mb-2 text-sm font-medium">
                        Address <span className="text-red-600">*</span>
                    </label>
                    <textarea
                        rows="3"
                        className="w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black resize-none"
                        value={form.address}
                        onChange={(e) =>
                            setForm({ ...form, address: e.target.value })
                        }
                    />
                    {errors.address && (
                        <p className="text-red-600 text-sm mt-1">
                            {errors.address[0]}
                        </p>
                    )}
                </div>

                <div className="flex gap-2 pt-3 border-t">
                    <button
                        type="submit"
                        disabled={submitting}
                        className="flex-1 bg-black text-white px-6 py-3 rounded-lg hover:bg-gray-800 disabled:bg-gray-400 disabled:cursor-not-allowed"
                    >
                        {submitting ? "Updating…" : "Update Customer"}
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate("/dashboard/customers")}
                        className="border border-gray-300 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-50"
                    >
                        Cancel
                    </button>
                </div>
            </form>
        </div>
    );
}

export default CustomerEditPage;
