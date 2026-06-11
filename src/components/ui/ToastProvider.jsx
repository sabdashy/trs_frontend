/**
 * ToastProvider — sistem notifikasi global (pop-up non-blocking).
 *
 * Pattern: React Context API + Custom Hook.
 *  - <ToastProvider> dibungkus sekali di root (App.jsx), menyimpan state daftar toast.
 *  - useToast() hook di komponen mana saja → return object { success, error, info }.
 *  - Toast auto-hilang setelah 3 detik.
 *
 * Cara pakai:
 *   import { useToast } from "../components/ui/ToastProvider";
 *   const toast = useToast();
 *   toast.success("Berhasil!");
 *   toast.error("Gagal!");
 *
 * Lihat CARA_BACA_CODE.md section 11 (Context API) untuk penjelasan konsep.
 */

import { createContext, useCallback, useContext, useState } from "react";

// ─── CONTEXT ────────────────────────────────────────────────────────────
// Context = "wadah" untuk shared state yang bisa diakses semua descendant.
// Default value (null) hanya dipakai kalau useToast dipanggil DI LUAR Provider.
const ToastContext = createContext(null);

// ─── HOOK ───────────────────────────────────────────────────────────────
/**
 * Hook untuk akses toast API dari komponen mana saja.
 * Throw error kalau dipakai di luar ToastProvider — mencegah silent bug.
 */
export function useToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) {
        throw new Error("useToast harus dipakai di dalam <ToastProvider>");
    }
    return ctx;
}

// ─── PROVIDER ───────────────────────────────────────────────────────────
export function ToastProvider({ children }) {
    // State daftar toast aktif. Setiap toast punya id unik, message, & type.
    const [toasts, setToasts] = useState([]);

    /**
     * Tambah toast baru ke list. Auto-remove setelah 3 detik.
     * useCallback supaya reference function stabil — komponen yang depend
     * pada toast tidak ikut re-render kalau ToastProvider re-render.
     */
    const show = useCallback((message, type) => {
        // ID unik berdasarkan timestamp + random — sederhana, cukup untuk MVP.
        const id = Date.now() + Math.random();
        setToasts((prev) => [...prev, { id, message, type }]);

        // Auto-hilang setelah 3 detik.
        setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== id));
        }, 3000);
    }, []);

    // API yang di-expose ke consumer.
    // Spread methods supaya bisa pakai toast.success() langsung tanpa toast.show("...", "success").
    const api = {
        success: (msg) => show(msg, "success"),
        error: (msg) => show(msg, "error"),
        info: (msg) => show(msg, "info"),
    };

    return (
        <ToastContext.Provider value={api}>
            {children}
            <ToastContainer
                toasts={toasts}
                onClose={(id) =>
                    setToasts((prev) => prev.filter((t) => t.id !== id))
                }
            />
        </ToastContext.Provider>
    );
}

// ─── UI COMPONENT ───────────────────────────────────────────────────────

/**
 * Container yang render daftar toast di sudut kanan atas.
 * Fixed position supaya tetap visible saat user scroll.
 */
function ToastContainer({ toasts, onClose }) {
    return (
        <div className="fixed top-4 right-4 z-50 space-y-2 pointer-events-none">
            {toasts.map((toast) => (
                <Toast key={toast.id} toast={toast} onClose={onClose} />
            ))}
        </div>
    );
}

/**
 * Satu toast: icon + message + tombol close.
 * Warna sesuai type (success=green, error=red, info=blue).
 */
function Toast({ toast, onClose }) {
    // Mapping type → styling.
    const styles = {
        success: {
            bg: "bg-green-50 border-green-200",
            text: "text-green-800",
            icon: "✓",
        },
        error: {
            bg: "bg-red-50 border-red-200",
            text: "text-red-800",
            icon: "✕",
        },
        info: {
            bg: "bg-blue-50 border-blue-200",
            text: "text-blue-800",
            icon: "ℹ",
        },
    };

    // Fallback ke info kalau type tidak dikenali.
    const style = styles[toast.type] ?? styles.info;

    return (
        <div
            className={
                "min-w-[280px] max-w-md flex items-start gap-3 px-4 py-3 rounded-xl shadow-lg border pointer-events-auto " +
                style.bg
            }
        >
            <span className={"text-lg leading-none " + style.text}>
                {style.icon}
            </span>
            <p className={"flex-1 text-sm " + style.text}>{toast.message}</p>
            <button
                onClick={() => onClose(toast.id)}
                className={
                    "text-sm opacity-60 hover:opacity-100 " + style.text
                }
                aria-label="Close"
            >
                ✕
            </button>
        </div>
    );
}
