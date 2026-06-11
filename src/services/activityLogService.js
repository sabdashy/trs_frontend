import api from "../api/axios";

// GET /activity-logs — audit trail (owner-only)
// Params optional:
//   - causer_id  (filter by user yang melakukan)
//   - event      (created/updated/deleted)
//   - log_name   (user/customer/product/product_type/transaction)
//   - start_date, end_date (range tanggal)
//   - page       (pagination)
export const getActivityLogs = async (params = {}) => {
    const response = await api.get("/activity-logs", { params });
    return response.data;
};
