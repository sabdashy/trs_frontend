/**
 * StatusBadge — badge berwarna untuk status transaksi.
 *
 * Props:
 *   - status: string ("quotation" | "pre_order" | "processing" | "shipping" | "completed" | "cancelled")
 *   - size: "sm" | "md" (default "sm")
 *   - showDot: boolean (default false) — tampilkan indicator dot kecil
 */

import { getStatusInfo } from "../../utils/transactionStatus";

export function StatusBadge({ status, size = "sm", showDot = false }) {
    const info = getStatusInfo(status);
    const sizeClass = size === "md" ? "text-sm px-3 py-1" : "text-xs px-2 py-0.5";

    return (
        <span
            className={
                "inline-flex items-center gap-1.5 rounded-full border font-medium " +
                sizeClass +
                " " +
                info.badgeClass
            }
        >
            {showDot && (
                <span
                    className={"w-1.5 h-1.5 rounded-full " + info.dotClass}
                    aria-hidden="true"
                />
            )}
            {info.label}
        </span>
    );
}

export default StatusBadge;
