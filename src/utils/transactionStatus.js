/**
 * transactionStatus — konstanta & helper untuk lifecycle transaksi.
 *
 * Status flow:
 *   quotation → pre_order → processing → shipping → completed
 *                                                  ↘
 *                                                   cancelled (boleh dari mana saja kecuali completed)
 *
 * Single source of truth — kalau aturan workflow berubah, ubah di sini saja.
 */

/**
 * Definisi setiap status: label display + Tailwind classes untuk badge.
 *
 * PENTING soal Tailwind: tidak bisa dynamic class string (mis. `bg-${color}-100`)
 * karena Tailwind purger tidak akan generate class yang tidak ditulis literal.
 * Jadi kita simpan class lengkap di sini.
 */
export const STATUSES = {
    quotation: {
        label: "Quotation",
        labelId: "Penawaran",
        badgeClass: "bg-yellow-100 text-yellow-800 border-yellow-200",
        dotClass: "bg-yellow-500",
    },
    pre_order: {
        label: "Pre-Order",
        labelId: "Pre Order",
        badgeClass: "bg-blue-100 text-blue-800 border-blue-200",
        dotClass: "bg-blue-500",
    },
    processing: {
        label: "Processing",
        labelId: "Proses",
        badgeClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
        dotClass: "bg-indigo-500",
    },
    shipping: {
        label: "Shipping",
        labelId: "Pengiriman",
        badgeClass: "bg-purple-100 text-purple-800 border-purple-200",
        dotClass: "bg-purple-500",
    },
    completed: {
        label: "Completed",
        labelId: "Selesai",
        badgeClass: "bg-green-100 text-green-800 border-green-200",
        dotClass: "bg-green-500",
    },
    cancelled: {
        label: "Cancelled",
        labelId: "Batal",
        badgeClass: "bg-red-100 text-red-800 border-red-200",
        dotClass: "bg-red-500",
    },
};

/**
 * Transisi yang valid dari setiap status.
 * MIRROR persis dengan validasi backend (SalesTransactionController::updateStatus).
 * Kalau frontend & backend tidak sinkron, akan ada race condition bug.
 */
export const STATUS_TRANSITIONS = {
    quotation: ["pre_order", "cancelled"],
    pre_order: ["processing", "cancelled"],
    processing: ["shipping", "cancelled"],
    shipping: ["completed", "cancelled"],
    completed: [], // terminal
    cancelled: [], // terminal
};

/**
 * Cek apakah transaksi bisa di-edit (form Edit).
 * Cuma 'quotation' yang bisa.
 */
export const isEditable = (status) => status === "quotation";

/**
 * Get list status yang bisa dipindah dari current status.
 *   getAllowedTransitions("quotation")  // → ["pre_order", "cancelled"]
 *   getAllowedTransitions("completed")  // → []
 */
export const getAllowedTransitions = (currentStatus) =>
    STATUS_TRANSITIONS[currentStatus] ?? [];

/**
 * Get info status (label + class). Fallback ke quotation kalau tidak dikenali.
 */
export const getStatusInfo = (status) =>
    STATUSES[status] ?? STATUSES.quotation;

// EXPEDITIONS hardcoded constant SUDAH DIHAPUS — sekarang ekspedisi
// di-fetch dynamic dari master data via getExpeditionsDropdown().
// Lihat src/services/expeditionService.js

