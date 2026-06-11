/**
 * transactionMetrics — helper perhitungan metrik transaksi.
 *
 * File ini adalah "single source of truth" frontend untuk perhitungan derivatif
 * yang dipakai di banyak halaman (TransactionPage, TransactionDetailPage, dst).
 *
 * Aturan: fungsi di sini HARUS pure function — hanya bergantung pada argumen,
 * tidak akses state/DOM, tidak ada side effect. Pure function mudah di-test
 * dan aman dipanggil di mana saja.
 *
 * Cara pakai:
 *   import { calcMargin } from "../utils/transactionMetrics";
 *   const margin = calcMargin(trx.profit, trx.subtotal);
 *
 * Catatan: kami sengaja TIDAK simpan margin di backend (sempat sebagai Eloquent
 * accessor, lalu di-revert) karena untuk PT TRS ini sederhana, tidak butuh
 * otoritas server, dan lebih natural sebagai utility frontend yang reusable.
 * Lihat CARA_BACA_CODE.md section 6.6–6.7 untuk panduan pengambilan keputusan.
 */

/**
 * Hitung profit margin dalam persen.
 * margin = profit / subtotal * 100
 *
 * @param {number|string} profit   — nilai profit (boleh number atau string dari API)
 * @param {number|string} subtotal — nilai subtotal
 * @returns {number} margin dalam persen (2 desimal), atau 0 kalau subtotal <= 0
 *
 * Contoh:
 *   calcMargin(14450000, 45000000)  // → 32.11
 *   calcMargin(0, 0)                // → 0  (safe, tidak Infinity/NaN)
 *   calcMargin("18660000", "94000000") // → 19.85  (handle string dari API)
 */
export const calcMargin = (profit, subtotal) => {
    const p = Number(profit) || 0;
    const s = Number(subtotal) || 0;
    if (s <= 0) return 0;
    return Number(((p / s) * 100).toFixed(2));
};
