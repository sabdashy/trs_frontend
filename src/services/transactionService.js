import api from "../api/axios";

// GET /sales-transactions — active transactions dengan optional filter:
//   - ?search=  (cari product name)
//   - ?start_date=&end_date=  (range tanggal transaksi)
//   - ?page=  (pagination)
export const getTransactions = async (params = {}) => {
    const response = await api.get("/sales-transactions", { params });
    return response.data;
};

// GET /sales-transactions/history — daftar transaksi yang status-nya
// completed atau cancelled (filtered view dari tabel sales_transactions).
export const getTransactionHistory = async (params = {}) => {
    const response = await api.get("/sales-transactions/history", { params });
    return response.data;
};

export const createTransaction = async (data) => {
    const response = await api.post(`/sales-transactions`, data);
    return response.data;
};

export const getTransactionById = async (id) => {
    const response = await api.get(`/sales-transactions/${id}`);
    return response.data;
};

export const updateTransaction = async (id, data) => {
    const response = await api.put(`/sales-transactions/${id}`, data);
    return response.data;
};

// PATCH /sales-transactions/{id}/status — ubah status lifecycle.
// Backend validate transisi (mis. tidak bisa langsung quotation → completed).
//
// payload bisa berupa:
//   { status: "pre_order" }                                    — simple transition
//   { status: "shipping", expedition: "JNE", tracking_number } — saat masuk shipping
export const updateTransactionStatus = async (id, payload) => {
    // Backward compat: kalau dipanggil dengan string (cara lama), bungkus jadi object
    const body = typeof payload === "string" ? { status: payload } : payload;
    const response = await api.patch(
        `/sales-transactions/${id}/status`,
        body
    );
    return response.data;
};


export const deleteTransaction = async (id) => {
    const response = await api.delete(`/sales-transactions/${id}`);
    return response.data;
};