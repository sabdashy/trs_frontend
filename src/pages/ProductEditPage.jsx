import {useEffect,useState} from "react";
import {useNavigate, useParams} from "react-router-dom";
import {getProductById, updateProduct} from "../services/productService";
import { getProductTypes } from "../services/productTypeService";
import ProductForm from "../components/products/ProductForm";
import { useToast } from "../components/ui/ToastProvider";

function ProductEditPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const toast = useToast();
    const [productTypes, setProductTypes] = useState([]);
    const [product, setProduct] = useState(null);
    const [form, setForm] =
    useState({
        product_type_id: "",
        product_code: "",
        name: "",
        purchase_price: "",
        selling_price: "",
        description: "",
    });

    useEffect(() => {
        fetchProduct();
        fetchProductTypes();
    }, []);
    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await updateProduct(id, form);
            // await updateProduct(id, {
            //     product_type_id: productTypeId,
            //     name,
            //     product_code: productCode,
            //     selling_price: sellingPrice,
            //     purchase_price: purchasePrice,
            //     description,
            // });
            toast.success("Product updated!");
            navigate("/dashboard/products");
        } catch (error) {
            console.log(error);
            toast.error(error.response?.data?.message ?? "Gagal update product.");
        }
    };
    const fetchProductTypes = async () => {
        try {
            const response = await getProductTypes();
            setProductTypes(response.data);
        } catch (error) {
            console.log(error);
        }
    };
    const fetchProduct = async () => {
        try {
            const response = await getProductById(id);
            setForm({
                product_type_id: response.data.product_type_id,
                product_code: response.data.product_code,
                name: response.data.name,
                purchase_price: response.data.purchase_price,
                selling_price: response.data.selling_price,
                description: response.data.description,
            });
        } catch (error) {
            console.log(error);
        }
    };
    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-3xl font-bold">Edit Product</h1>
                <button
                    type="button"
                    onClick={() => navigate("/dashboard/products")}
                    className="text-gray-600 hover:text-black"
                >
                    ← Back
                </button>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow">
                <ProductForm
                    form={form}
                    setForm={setForm}
                    handleSubmit={handleSubmit}
                    buttonText="Update Product"
                    productTypes={productTypes}
                    errors={{}}
                />
            </div>
        </div>
    );
}
export default ProductEditPage;