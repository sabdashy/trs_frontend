/**
 * transactionCosts — aturan bisnis & helper untuk operational cost transaksi.
 *
 * Dipakai di TransactionCreatePage, TransactionEditPage, dan CostRow.
 * Single source of truth — kalau aturan cost berubah (mis. nambah cost type
 * baru "warranty"), hanya file ini yang di-edit.
 */

/**
 * Mapping cost_type → calculation_type.
 * Aturan bisnis PT TRS:
 *  - shipping → fixed (sekali, tidak tergantung qty)
 *  - packaging → per_qty (dikalikan qty)
 */
export const COST_TYPE_RULES = {
    shipping: "fixed",
    packaging: "per_qty",
};

/** Daftar cost_type yang valid (derived dari COST_TYPE_RULES). */
export const COST_TYPES = Object.keys(COST_TYPE_RULES);

/** Maksimal jumlah cost per transaksi. */
export const MAX_COSTS = 2;

/**
 * Tentukan cost_type default untuk row baru.
 * Cari yang BELUM dipakai di list existing — kalau semua sudah dipakai,
 * fallback ke "shipping".
 *
 *   nextCostType([])                                // → "shipping"
 *   nextCostType([{ cost_type: "shipping", ... }])  // → "packaging"
 */
export const nextCostType = (existingCosts) => {
    const used = existingCosts.map((c) => c.cost_type);
    return COST_TYPES.find((t) => !used.includes(t)) ?? "shipping";
};

/**
 * Build object cost baru dengan calculation_type yang sesuai cost_type.
 *   buildCost("shipping")  // → { cost_type: "shipping", calculation_type: "fixed", amount: "" }
 */
export const buildCost = (cost_type) => ({
    cost_type,
    calculation_type: COST_TYPE_RULES[cost_type],
    amount: "",
});
