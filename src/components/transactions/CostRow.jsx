/**
 * CostRow — satu baris cost editable di TransactionCreatePage & TransactionEditPage.
 *
 * Props:
 *   - cost: object { cost_type, calculation_type, amount }
 *   - index: posisi di array (untuk callback)
 *   - qty: quantity dari form (untuk preview total per row)
 *   - onChange(index, field, value): callback saat field berubah
 *   - onRemove(index): callback saat tombol × diklik
 *   - errors: object error dari backend (mis. errors["costs.0.amount"])
 *   - usedTypes: array cost_type yang sudah dipakai row lain (untuk mutually exclusive)
 *
 * Aturan bisnis (dari COST_TYPE_RULES):
 *   - cost_type SELECT (shipping/packaging only)
 *   - calculation_type auto-set dari cost_type (readonly badge di UI)
 *   - mutually exclusive: option yang dipakai row lain → di-disable
 */

import { COST_TYPES } from "../../utils/transactionCosts";
import { formatRupiah } from "../../utils/format";

export function CostRow({
    cost,
    index,
    qty,
    onChange,
    onRemove,
    errors,
    usedTypes,
}) {
    const amount = Number(cost.amount) || 0;
    const rowTotal =
        cost.calculation_type === "fixed" ? amount : amount * qty;

    return (
        <div className="border rounded-xl p-4 bg-gray-50">
            {/* Header row */}
            <div className="flex justify-between items-center mb-3">
                <span className="text-xs font-medium text-gray-500">
                    Cost #{index + 1}
                </span>
                <button
                    type="button"
                    onClick={() => onRemove(index)}
                    className="text-red-600 hover:text-red-800 text-sm"
                    aria-label="Remove cost"
                >
                    × Remove
                </button>
            </div>

            {/* Fields grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* COST TYPE — SELECT (mutually exclusive antar row) */}
                <div>
                    <label className="block text-xs text-gray-600 mb-1">
                        Cost Type
                    </label>
                    <select
                        className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
                        value={cost.cost_type}
                        onChange={(e) =>
                            onChange(index, "cost_type", e.target.value)
                        }
                    >
                        {COST_TYPES.map((t) => {
                            const isUsedByOther =
                                usedTypes.includes(t) && t !== cost.cost_type;
                            return (
                                <option
                                    key={t}
                                    value={t}
                                    disabled={isUsedByOther}
                                >
                                    {t}
                                    {isUsedByOther ? " (sudah dipakai)" : ""}
                                </option>
                            );
                        })}
                    </select>
                    {errors[`costs.${index}.cost_type`] && (
                        <p className="text-red-600 text-xs mt-1">
                            {errors[`costs.${index}.cost_type`][0]}
                        </p>
                    )}
                </div>

                {/* CALCULATION TYPE — READONLY badge (auto dari cost_type) */}
                <div>
                    <label className="block text-xs text-gray-600 mb-1">
                        Calculation{" "}
                        <span className="text-gray-400">(auto)</span>
                    </label>
                    <div
                        className={
                            "w-full border rounded-lg px-3 py-2 text-sm font-medium " +
                            (cost.calculation_type === "fixed"
                                ? "bg-blue-50 text-blue-800 border-blue-200"
                                : "bg-purple-50 text-purple-800 border-purple-200")
                        }
                    >
                        {cost.calculation_type}
                    </div>
                </div>

                {/* AMOUNT */}
                <div>
                    <label className="block text-xs text-gray-600 mb-1">
                        Amount
                    </label>
                    <input
                        type="number"
                        min="0"
                        placeholder="0"
                        className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
                        value={cost.amount}
                        onChange={(e) =>
                            onChange(index, "amount", e.target.value)
                        }
                    />
                    {errors[`costs.${index}.amount`] && (
                        <p className="text-red-600 text-xs mt-1">
                            {errors[`costs.${index}.amount`][0]}
                        </p>
                    )}
                </div>
            </div>

            {/* Row total hint */}
            <p className="text-xs text-gray-500 mt-2">
                Total row:{" "}
                <span className="font-medium">{formatRupiah(rowTotal)}</span>
                {cost.calculation_type === "per_qty" && qty > 0 && (
                    <span className="text-gray-400">
                        {" "}
                        ({formatRupiah(amount)} × {qty} qty)
                    </span>
                )}
            </p>
        </div>
    );
}

export default CostRow;
