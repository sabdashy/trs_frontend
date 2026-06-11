import {useEffect, useState} from "react";
import { Link } from "react-router-dom";
import {deleteProductTypes, getProductTypes} from "../services/productTypeService";
import { useToast } from "../components/ui/ToastProvider";
import { useConfirm } from "../components/ui/ConfirmProvider";
import { canManageMaster } from "../utils/auth";

function ProductTypePage() {
    const [productTypes, setProductTypes] = useState([]);
    const toast = useToast();
    const confirm = useConfirm();

    const handleDelete = async (id) => {
        const ok = await confirm({
            title: "Hapus product type?",
            message: "Aksi ini tidak bisa dibatalkan.",
            confirmText: "Hapus",
            danger: true,
        });
        if (!ok) return;
        try {
            await deleteProductTypes(id);
            toast.success("Product type deleted!");
            fetchProductTypes();
        } catch (error) {
            console.log(error.response?.data);
            toast.error(error.response?.data?.message ?? "Gagal menghapus product type.");
        }
    };

    useEffect(() => {
        fetchProductTypes();
    }, []);
    const fetchProductTypes =
        async () => {
            try {
                const response =
                    await getProductTypes();
                setProductTypes(
                    response.data
                );
            } catch (error) {
                console.log(error);
            }
        };
    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold">
                    Product Types
                </h1>
                {/* Add Product Type hanya untuk owner */}
                {canManageMaster() && (
                    <Link
                        to="/dashboard/product-types/create"
                        className="bg-black text-white px-4 py-2 rounded-lg"
                    >
                        Add Product Type
                    </Link>
                )}
            </div>
            <div className="bg-white rounded-2xl shadow overflow-hidden">
                <table className="w-full">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="text-left p-4">
                                ID
                            </th>
                            <th className="text-left p-4">
                                Name
                            </th>
                            <th className="text-left p-4">
                                Action
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {productTypes.map((type) => (
                            <tr
                                key={type.id}
                                className="border-t"
                            >
                                <td className="p-4">
                                    {type.id}
                                </td>
                                <td className="p-4">
                                    {type.name}
                                </td>
                                <td className="p-4">
                                    {/* Edit & Delete master ProductType hanya untuk owner */}
                                    {canManageMaster() ? (
                                        <div className="flex gap-2">
                                            <Link
                                                to={`/dashboard/product-types/edit/${type.id}`}
                                                className="bg-yellow-500 text-white px-4 py-2 rounded-lg"
                                            >
                                                Edit
                                            </Link>
                                            <button
                                                onClick={() => handleDelete(type.id)}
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
export default ProductTypePage;