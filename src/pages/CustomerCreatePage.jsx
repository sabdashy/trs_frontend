import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createCustomer } from "../services/customerService";
import { useToast } from "../components/ui/ToastProvider";

function CustomerCreatePage() {
    const navigate = useNavigate();
    const toast = useToast();
    const [form, setForm] = useState({
        name: "",
        phone: "",
        email: "",
        address: "",
    });
    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setErrors({});
        try {
            await createCustomer(form);
            toast.success("Customer created!");
            navigate("/dashboard/customers");
        } catch (error) {
            console.log(error.response?.data);
            setErrors(error.response?.data?.errors ?? {});
            toast.error(
                error.response?.data?.message ?? "Gagal menyimpan customer."
            );
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-3xl font-bold">Create Customer</h1>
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
                {/* NAME */}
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

                {/* PHONE */}
                <div>
                    <label className="block mb-2 text-sm font-medium">
                        Phone / WhatsApp <span className="text-red-600">*</span>
                    </label>
                    <input
                        type="text"
                        placeholder="08xxxxxxxxxx"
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

                {/* EMAIL */}
                <div>
                    <label className="block mb-2 text-sm font-medium">
                        Email <span className="text-red-600">*</span>
                    </label>
                    <input
                        type="email"
                        placeholder="customer@example.com"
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

                {/* ADDRESS */}
                <div>
                    <label className="block mb-2 text-sm font-medium">
                        Address <span className="text-red-600">*</span>
                    </label>
                    <textarea
                        rows="3"
                        placeholder="Alamat lengkap untuk shipping"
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
                        {submitting ? "Saving…" : "Save Customer"}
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

export default CustomerCreatePage;
