/**
 * format — pure functions untuk format display.
 *
 * Dipakai di banyak page. Single source of truth untuk format Rupiah,
 * tanggal, dan angka ringkas.
 *
 * Semua function di sini PURE: tidak akses state/DOM, hanya transform argumen.
 *
 * Lihat CARA_BACA_CODE.md section 6.6 untuk filosofi frontend utility.
 */

/**
 * Format angka jadi "Rp 1.000.000" (locale Indonesia).
 *   formatRupiah(1500000)   // → "Rp 1.500.000"
 *   formatRupiah(null)      // → "Rp 0" (safe)
 *   formatRupiah("450000")  // → "Rp 450.000" (handle string dari API)
 */
export const formatRupiah = (value) =>
    "Rp " + Number(value ?? 0).toLocaleString("id-ID");

/**
 * Format angka besar jadi versi ringkas (untuk Y-axis chart, badge, dll).
 *   formatCompact(1500000)      // → "1.5 jt"
 *   formatCompact(2300000000)   // → "2.3 M"
 *   formatCompact(500)          // → "500"
 */
export const formatCompact = (value) => {
    const n = Number(value ?? 0);
    if (n >= 1_000_000_000) return (n / 1_000_000_000).toFixed(1) + " M";
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + " jt";
    if (n >= 1_000) return (n / 1_000).toFixed(0) + " rb";
    return n.toString();
};

/**
 * Format ISO date string ke locale Indonesia.
 * Default: "9 Mei 2026" (month short).
 * Bisa override option untuk format lain.
 *
 *   formatDate("2026-05-09")                       // → "9 Mei 2026"
 *   formatDate("2026-05-09", { month: "long" })    // → "9 Mei 2026"
 *   formatDate("2026-01-15", { month: "long" })    // → "15 Januari 2026"
 *   formatDate(null)                               // → "—" (safe)
 */
export const formatDate = (iso, options) => {
    if (!iso) return "—";
    return new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        ...(options ?? {}),
    }).format(new Date(iso));
};

/**
 * Tanggal hari ini dalam format yyyy-mm-dd (cocok untuk HTML input[type=date]).
 *   todayISO()  // → "2026-05-17"
 */
export const todayISO = () => new Date().toISOString().slice(0, 10);
