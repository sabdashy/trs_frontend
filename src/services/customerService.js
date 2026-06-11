import api from "../api/axios";

// GET /customers — list dengan optional search (?search=name/phone/email)
export const getCustomers = async (params = {}) => {
    const response = await api.get("/customers", { params });
    return response.data;
};

// GET /customers/dropdown — SEMUA customer (tanpa pagination)
// untuk dropdown di form transaksi.
export const getCustomersDropdown = async () => {
    const response = await api.get("/customers/dropdown");
    return response.data;
};

export const getCustomerById = async (id) => {
    const response = await api.get(`/customers/${id}`);
    return response.data;
};

export const createCustomer = async (data) => {
    const response = await api.post("/customers", data);
    return response.data;
};

export const updateCustomer = async (id, data) => {
    const response = await api.put(`/customers/${id}`, data);
    return response.data;
};

export const deleteCustomer = async (id) => {
    const response = await api.delete(`/customers/${id}`);
    return response.data;
};
