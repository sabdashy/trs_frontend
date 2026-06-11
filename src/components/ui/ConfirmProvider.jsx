/**
 * ConfirmProvider — modal konfirmasi (blocking, return Promise).
 *
 * Pattern: React Context API + Promise.
 * Pengganti `window.confirm()` yang ugly dan tidak bisa di-style.
 *
 * Cara pakai:
 *   const confirm = useConfirm();
 *   const ok = await confirm({
 *       title: "Hapus transaksi?",
 *       message: "Aksi ini tidak bisa dibatalkan.",
 *       confirmText: "Hapus",   // optional, default "OK"
 *       cancelText: "Batal",    // optional, default "Cancel"
 *       danger: true,           // optional, tombol confirm jadi merah
 *   });
 *   if (!ok) return;
 *
 * KENAPA pakai Promise?
 *   Pattern asinkron lebih bersih daripada callback bersarang.
 *   await confirm(...) berasa seperti window.confirm() tapi non-blocking di event loop
 *   dan styled.
 *
 * Lihat CARA_BACA_CODE.md section 11 (Context API).
 */

import { createContext, useCallback, useContext, useRef, useState } from "react";

const ConfirmContext = createContext(null);

export function useConfirm() {
    const ctx = useContext(ConfirmContext);
    if (!ctx) {
        throw new Error("useConfirm harus dipakai di dalam <ConfirmProvider>");
    }
    return ctx;
}

export function ConfirmProvider({ children }) {
    // state = options dialog saat ini (title/message/etc), atau null kalau tidak ada dialog
    const [state, setState] = useState(null);

    // useRef untuk simpan resolver function (resolve dari Promise yang sedang menunggu).
    // Kenapa useRef bukan useState? Karena resolver tidak perlu trigger re-render —
    // hanya dipakai saat handleConfirm/handleCancel.
    const resolverRef = useRef(null);

    /**
     * Buka dialog. Return Promise<boolean> yang resolve saat user klik Confirm/Cancel.
     */
    const confirm = useCallback((options) => {
        return new Promise((resolve) => {
            resolverRef.current = resolve;
            setState({
                title: options.title ?? "Konfirmasi",
                message: options.message ?? "Apakah Anda yakin?",
                confirmText: options.confirmText ?? "OK",
                cancelText: options.cancelText ?? "Batal",
                danger: options.danger ?? false,
            });
        });
    }, []);

    const handleConfirm = () => {
        resolverRef.current?.(true);
        setState(null);
    };

    const handleCancel = () => {
        resolverRef.current?.(false);
        setState(null);
    };

    return (
        <ConfirmContext.Provider value={confirm}>
            {children}
            {state && (
                <ConfirmModal
                    {...state}
                    onConfirm={handleConfirm}
                    onCancel={handleCancel}
                />
            )}
        </ConfirmContext.Provider>
    );
}

// ─── UI COMPONENT ───────────────────────────────────────────────────────

function ConfirmModal({
    title,
    message,
    confirmText,
    cancelText,
    danger,
    onConfirm,
    onCancel,
}) {
    return (
        // Backdrop full screen + center modal
        <div
            className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
            // Klik di luar modal = cancel (UX umum)
            onClick={onCancel}
        >
            <div
                className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6"
                // Stop propagation supaya klik di dalam modal tidak trigger backdrop cancel
                onClick={(e) => e.stopPropagation()}
            >
                <h2 className="text-lg font-semibold text-gray-900 mb-2">
                    {title}
                </h2>
                <p className="text-sm text-gray-600 mb-6">{message}</p>
                <div className="flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="px-4 py-2 rounded-lg text-sm border border-gray-300 text-gray-700 hover:bg-gray-50"
                    >
                        {cancelText}
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        className={
                            "px-4 py-2 rounded-lg text-sm text-white " +
                            (danger
                                ? "bg-red-600 hover:bg-red-700"
                                : "bg-gray-900 hover:bg-gray-800")
                        }
                    >
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
}
