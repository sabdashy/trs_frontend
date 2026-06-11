import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createProduct } from "../services/productService";
import { getProductTypes } from "../services/productTypeService";
import InputError from "../components/ui/InputError";
import ProductForm from "../components/products/ProductForm";
import { useToast } from "../components/ui/ToastProvider";

function ProductCreatePage() {
    const navigate = useNavigate();
    const toast = useToast();
    const [productTypes, setProductTypes] = useState([]);
    // const [productTypeId, setProductTypeId] = useState("");
    // const [productCode, setProductCode] = useState("");
    // const [name, setName] = useState("");
    // const [purchasePrice, setPurchasePrice] = useState("");
    // const [sellingPrice, setSellingPrice] = useState("");
    // const [description, setDescription] = useState("");
    const [form, setForm] =
    useState({
        product_type_id: "",
        product_code: "",
        name: "",
        purchase_price: "",
        selling_price: "",
        description: "",
    });
    const [errors, setErrors] = useState({});

    useEffect(() => {
        fetchProductTypes();
    }, []);
    const fetchProductTypes =
        async () => {
            try {
                const response = await getProductTypes();
                setProductTypes( response.data );
            } catch (error) {
                console.log(error);
            }
        };
    const handleSubmit = async (e) => {
        e.preventDefault();
        const validationErrors = {};
        if (!form.product_type_id) {
            validationErrors.product_type_id =
                "Product type is required";
        }
        if (!form.product_code) {
            validationErrors.product_code =
                "Product code is required";
        }
        if (!form.name) {
            validationErrors.name =
                "Product name is required";
        }
        if (!form.purchase_price) {
            validationErrors.purchase_price =
                "Purchase price is required";
        }
        if (!form.selling_price) {
            validationErrors.selling_price =
                "Selling price is required";
        }
        if (!form.description) {
            validationErrors.description =
                "Description is required";
        }
        if (
            Object.keys(validationErrors).length > 0
        ) {
            setErrors(validationErrors);
            return;
        }
        setErrors({});
        try {
            await createProduct(form);
            // await createProduct({
            //     product_type_id: productTypeId,
            //     product_code: productCode,
            //     name,
            //     purchase_price: purchasePrice,
            //     selling_price: sellingPrice,
            //     description,
            // });
            toast.success("Product created!");
            navigate("/dashboard/products");
        } catch (error) {
            console.log(error.response?.data);
            toast.error(error.response?.data?.message ?? "Gagal menyimpan product.");
        }
    };
    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-3xl font-bold">Create Product</h1>
                <button
                    type="button"
                    onClick={() => navigate("/dashboard/products")}
                    className="text-gray-600 hover:text-black"
                >
                    ← Back
                </button>
            </div>
            <ProductForm
                form={form}
                setForm={setForm}
                handleSubmit={handleSubmit}
                buttonText="Save Product"
                productTypes={productTypes}
                errors={errors}
            />
        </div>
    );
}
export default ProductCreatePage;