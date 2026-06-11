import {useEffect, useState} from "react";
import {useNavigate, useParams} from "react-router-dom";
import { getProductTypesById, updateProductTypes} from "../services/productTypeService";
import { useToast } from "../components/ui/ToastProvider";

function ProductTypeEditPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const toast = useToast();
    const [name, setName] = useState("");
    useEffect(() => {
        fetchProductType();
    }, []);
    const fetchProductType = async () => {
        try {
            const response = await getProductTypesById(id);
            setName(response.data.name);
        } catch (error) {
            console.log(error);
        }
    };
    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await updateProductTypes(id, {
                name
            });
            toast.success("Product type updated!");
            navigate("/dashboard/product-types");
        } catch (error) {
            console.log(error.response?.data);
            toast.error(error.response?.data?.message ?? "Gagal update product type.");
        }
    };
    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-3xl font-bold">Edit Product Type</h1>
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
                    Update Product Type
                </button>
            </form>
        </div>
    );
}
export default ProductTypeEditPage;