import api from "../api/axios";

export const getProductTypes = async () => {
    const response = await api.get("/product-types");
    return response.data;
};

export const createProductTypes = async (data) => {
    const response = await api.post("/product-types", data);
    return response.data;
};

export const getProductTypesById = async (id) => {
    const response = await api.get(`/product-types/${id}`);
    return response.data;
};

export const updateProductTypes = async (id, data) => {
    const response = await api.put(`/product-types/${id}`, data);
    return response.data;
};

export const deleteProductTypes = async (id) => {
    const response = await api.delete(`/product-types/${id}`);
    return response.data;
};