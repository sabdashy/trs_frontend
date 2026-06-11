import api from "../api/axios";

// GET /expeditions — list dengan search & pagination
export const getExpeditions = async (params = {}) => {
    const response = await api.get("/expeditions", { params });
    return response.data;
};

// GET /expeditions/dropdown — hanya yang is_active=true, no pagination
// Untuk dropdown di form transaksi Create/Edit & Shipping Modal
export const getExpeditionsDropdown = async () => {
    const response = await api.get("/expeditions/dropdown");
    return response.data;
};

export const getExpeditionById = async (id) => {
    const response = await api.get(`/expeditions/${id}`);
    return response.data;
};

export const createExpedition = async (data) => {
    const response = await api.post("/expeditions", data);
    return response.data;
};

export const updateExpedition = async (id, data) => {
    const response = await api.put(`/expeditions/${id}`, data);
    return response.data;
};

export const deleteExpedition = async (id) => {
    const response = await api.delete(`/expeditions/${id}`);
    return response.data;
};
