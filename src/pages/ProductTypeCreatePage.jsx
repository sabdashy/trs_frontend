import { useState } from "react";
import {useNavigate} from "react-router-dom";
import {createProductTypes} from "../services/productTypeService";
import { useToast } from "../components/ui/ToastProvider";

function ProductTypeCreatePage() {
    const navigate = useNavigate();
    const toast = useToast();
    const [name, setName] = useState("");
    const handleSubmit = async (e) => {
            e.preventDefault();
            try {
                await createProductTypes({
                    name
                });
                toast.success("Product type created!");
                navigate(
                    "/dashboard/product-types"
                );
            } catch (error) {
                console.log(error.response?.data);
                toast.error(error.response?.data?.message ?? "Gagal menyimpan product type.");
            }
        };
    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-3xl font-bold">Create Product Type</h1>
                <button
                    type="button"
                    onClick={() => navigate("/dashboard/product-types")}
                    className="text-gray-600 hover:text-black"
                >
                    ← Back
                </button>
            </div>
            <form
                onSubmit={handleSubmit}
                className="bg-white p-6 rounded-2xl shadow max-w-xl"
            >
                <div className="mb-6">
                    <label className="block mb-2">
                        Name
                    </label>
                    <input
                        type="text"
                        className="w-full border rounded-lg px-4 py-3"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                    />
                </div>
                <button
                    type="submit"
                    className="bg-black text-white px-6 py-3 rounded-lg"
                >
                    Save Product Type
                </button>
            </form>
        </div>
    );
}
export default ProductTypeCreatePage;