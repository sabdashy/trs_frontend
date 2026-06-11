/**
 * auth — helper untuk akses info user & role check.
 *
 * Single source of truth untuk membaca user info dari localStorage.
 * Hindari duplikasi `JSON.parse(localStorage.getItem("user"))` di banyak page.
 *
 * Catatan: ini plain function (bukan hook React). Cukup untuk MVP karena
 * user info hanya berubah saat login/logout (full page reload).
 * Kalau nanti butuh react ke perubahan tanpa reload, refactor ke React Context.
 */

/**
 * Ambil user object dari localStorage.
 * Return null kalau belum login atau parse gagal.
 */
export const getCurrentUser = () => {
    try {
        const stored = localStorage.getItem("user");
        return stored ? JSON.parse(stored) : null;
    } catch {
        return null;
    }
};

/**
 * Cek apakah user sedang login adalah owner.
 * Owner punya akses penuh ke semua fitur.
 */
export const isOwner = () => {
    const user = getCurrentUser();
    return user?.role === "owner";
};

/**
 * Cek apakah user sedang login adalah finance.
 * Finance akses terbatas:
 *  - Tidak bisa Delete apapun
 *  - Tidak bisa Create/Edit Master Product & ProductType
 *  - Tidak bisa User Management
 *  - Bisa: CRUD Transaction, CRUD Customer, View Dashboard, Print Invoice
 */
export const isFinance = () => {
    const user = getCurrentUser();
    return user?.role === "finance";
};

/**
 * Cek apakah user boleh delete (any entity). Hanya owner.
 */
export const canDelete = () => isOwner();

/**
 * Cek apakah user boleh manage master data (Product, ProductType).
 * Hanya owner.
 */
export const canManageMaster = () => isOwner();
