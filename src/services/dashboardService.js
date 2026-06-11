import api from "../api/axios";

export const getDashboard = async () => {
    const response = await api.get("/dashboard");
    return response.data;
};

export const getFinancialReport = async (params = {}) => {
    const response = await api.get("/dashboard/financial", { params });
    return response.data;
};

export const getMonthlySales = async (params = {}) => {
    const response = await api.get("/analytics/monthly-sales", { params });
    return response.data;
};

export const getMonthlyProfit = async (params = {}) => {
    const response = await api.get("/analytics/monthly-profit", { params });
    return response.data;
};

export const getTopProducts = async (params = {}) => {
    const response = await api.get("/analytics/top-products", { params });
    return response.data;
};
