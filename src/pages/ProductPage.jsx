import { useEffect, useState } from "react";
import api from "../api/axios";
import { Link } from "react-router-dom";
import { deleteProduct } from "../services/productService";
import { useToast } from "../components/ui/ToastProvider";
import { useConfirm } from "../components/ui/ConfirmProvider";
import { canManageMaster } from "../utils/auth";

function ProductPage() {
    const [products, setProducts] = useState([]);
    const toast = useToast();
    const confirm = useConfirm();

    const handleDelete = async (id) => {
        const ok = await confirm({
            title: "Hapus product?",
            message: "Aksi ini tidak bisa dibatalkan.",
            confirmText: "Hapus",
            danger: true,
        });
        if (!ok) return;
        try {
            await deleteProduct(id);
            toast.success("Product deleted!");
            fetchProducts();
        } catch (error) {
            console.log(error.response?.data);
            toast.error(error.response?.data?.message ?? "Gagal menghapus product.");
        }
    };

    useEffect(() => { fetchProducts(); }, []);
    const fetchProducts = async () => {
        try {
            const response = await api.get("/products"); 
            setProducts(response.data.data);
        } catch (error) {
            console.log(error.response.data);
        }
    };
    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold">
                    Products
                </h1>
                {/* Add Product hanya untuk owner — finance hanya bisa view master */}
                {canManageMaster() && (
                    <Link
                        to="/dashboard/products/create"
                        className="bg-black text-white px-4 py-2 rounded-lg"
                    >
                        Add Product
                    </Link>
                )}
            </div>
            <div className="bg-white rounded-2xl shadow overflow-x-auto">
                <table className="w-full">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="text-left p-4">
                                Product Name
                            </th>
                            <th className="text-left p-4">
                                Product Type
                            </th>
                            <th className="text-left p-4">
                                Selling Price
                            </th>
                            <th className="text-left p-4">
                                Purchase Price
                            </th>
                            <th className="text-left p-4">
                                Action
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {products.map((product) => (
                            <tr
                                key={product.id}
                                className="border-t"
                            >
                                <td className="p-4">
                                    {product.name}
                                </td>
                                <td className="p-4">
                                    {product.product_type?.name}
                                </td>
                                <td className="p-4">
                                    Rp {Number(
                                        product.selling_price
                                    ).toLocaleString("id-ID")}
                                </td>
                                <td className="p-4">
                                    Rp {Number(
                                        product.purchase_price
                                    ).toLocaleString("id-ID")}
                                </td>
                                <td className="p-4">
                                    {/* Edit & Delete master Product hanya untuk owner */}
                                    {canManageMaster() ? (
                                        <div className="flex gap-2">
                                            <Link
                                                to={`/dashboard/products/edit/${product.id}`}
                                                className="bg-yellow-500 text-white px-4 py-2 rounded-lg"
                                            >
                                                Edit
                                            </Link>
                                            <button
                                                onClick={() => handleDelete(product.id)}
                                                className="bg-red-500 text-white px-4 py-2 rounded-lg"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    ) : (
                                        <span className="text-xs text-gray-400 italic">
                                            View only
                                        </span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
export default ProductPage;