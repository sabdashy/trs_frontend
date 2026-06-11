import InputError from "../ui/InputError";

function ProductForm({
    productTypes,
    form,
    setForm,
    handleSubmit,
    buttonText,
    errors,
}) {
    return (
        <form
            onSubmit={handleSubmit}
            className="bg-white p-6 rounded-2xl shadow"
        >
            {/* PRODUCT TYPE */}
            <div className="mb-4">
                <label className="block mb-2">
                    Product Type
                </label>
                <select
                    className="w-full border rounded-lg px-4 py-3"
                    value={form.product_type_id}
                    onChange={(e) =>
                        setForm({...form, product_type_id: e.target.value})
                    }
                >
                    <option value="">
                        Select Product Type
                    </option>
                    {productTypes.map((type) => (
                        <option
                            key={type.id}
                            value={type.id}
                        >
                            {type.name}
                        </option>
                    ))}
                </select>
                <InputError message={errors?.product_type_id}/>
            </div>

            {/* PRODUCT NAME */}
            <div className="mb-4">
                <label className="block mb-2">
                    Product Name
                </label>
                <input
                    type="text"
                    className="w-full border rounded-lg px-4 py-3"
                    value={form.name}
                    onChange={(e) =>
                        setForm({...form, name: e.target.value})
                    }
                />
                <InputError message={errors?.name}/>
            </div>

            {/* PRODUCT CODE */}
            <div className="mb-4">
                <label className="block mb-2">
                    Product Code
                </label>
                <input
                    type="text"
                    className="w-full border rounded-lg px-4 py-3"
                    value={form.product_code}
                    onChange={(e) =>
                        setForm({...form, product_code: e.target.value})
                    }
                />
                <InputError message={errors?.product_code}/>
            </div>

            {/* SELLING PRICE */}
            <div className="mb-4">
                <label className="block mb-2">
                    Selling Price
                </label>
                <input
                    type="number"
                    className="w-full border rounded-lg px-4 py-3"
                    value={form.selling_price}
                    onChange={(e) =>
                        setForm({...form, selling_price: e.target.value})
                    }
                />
                <InputError message={errors?.selling_price}/>
            </div>

            {/* PURCHASE PRICE */}
            <div className="mb-4">
                <label className="block mb-2">
                    Purchase Price
                </label>
                <input
                    type="number"
                    className="w-full border rounded-lg px-4 py-3"
                    value={form.purchase_price}
                    onChange={(e) =>
                        setForm({ ...form,purchase_price:e.target.value})
                    }
                />
                <InputError message={errors?.purchase_price}/>
            </div>

            {/* DESCRIPTION */}
            <div className="mb-6">
                <label className="block mb-2">
                    Description
                </label>
                <textarea
                    rows="4"
                    className="w-full border rounded-lg px-4 py-3"
                    value={form.description}
                    onChange={(e) =>
                        setForm({...form,description:e.target.value})
                    }
                />
                <InputError message={errors?.description}/>
            </div>
            <button
                type="submit"
                className="bg-black text-white px-6 py-3 rounded-lg"
            >
                {buttonText}
            </button>
        </form>
    );
}
export default ProductForm;