/**
 * Skeleton — primitive shimmer placeholder.
 *
 * Compose untuk bikin layout skeleton yang mimic struktur konten asli.
 * Contoh:
 *   <Skeleton className="h-4 w-32" />              // 1 baris teks pendek
 *   <Skeleton className="h-12 w-12 rounded-full"/> // avatar bulat
 *   <Skeleton className="h-32 w-full rounded-2xl"/> // card
 *
 * Pakai `animate-pulse` dari Tailwind — built-in shimmer animation.
 *
 * KENAPA pakai skeleton bukan "Loading...":
 *  1. User dapat hint visual struktur apa yang lagi loading (UX lebih baik).
 *  2. Layout tidak "jumping" saat data muncul — skeleton + konten punya
 *     ukuran serupa, jadi transisi halus.
 *  3. Persepsi "lebih cepat" — riset UX menunjukkan skeleton terasa ~30%
 *     lebih cepat dibanding spinner/teks loading.
 *
 * Lihat CARA_BACA_CODE.md section 11 (Loading UX).
 */

export function Skeleton({ className = "" }) {
    return (
        <div
            className={"bg-gray-200 rounded animate-pulse " + className}
            aria-hidden="true"
        />
    );
}

export default Skeleton;
