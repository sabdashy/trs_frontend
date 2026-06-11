/**
 * Pagination — komponen reusable untuk navigasi page di list page.
 *
 * Props:
 *   - pagination: object { current_page, last_page, per_page, total } dari backend
 *                 (response.pagination dari Laravel paginatedResponse)
 *   - onPageChange: callback(newPage) saat user klik prev/next
 *
 * Tampilkan:
 *   - "Menampilkan 1-10 dari 50" (info)
 *   - Prev | Page X / Y | Next
 *
 * Auto-disable Prev di page 1, Next di page terakhir.
 *
 * Lihat CARA_BACA_CODE.md section 6.4 (Response shape Laravel paginated).
 */

export function Pagination({ pagination, onPageChange }) {
    // Defensive: kalau pagination tidak ada atau cuma 1 page, jangan tampilkan
    if (!pagination || pagination.last_page <= 1) return null;

    const { current_page, last_page, per_page, total } = pagination;

    // Hitung range item yang sedang ditampilkan
    const start = (current_page - 1) * per_page + 1;
    const end = Math.min(current_page * per_page, total);

    const isFirst = current_page <= 1;
    const isLast = current_page >= last_page;

    return (
        <div className="flex flex-col sm:flex-row justify-between items-center gap-3 mt-4 text-sm">
            <p className="text-gray-500">
                Menampilkan <strong>{start}</strong>–<strong>{end}</strong> dari{" "}
                <strong>{total}</strong> data
            </p>
            <div className="flex items-center gap-2">
                <button
                    type="button"
                    onClick={() => onPageChange(current_page - 1)}
                    disabled={isFirst}
                    className="px-3 py-1.5 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                    ← Prev
                </button>
                <span className="px-3 py-1.5 bg-gray-100 rounded-lg text-gray-700">
                    Page <strong>{current_page}</strong> /{" "}
                    <strong>{last_page}</strong>
                </span>
                <button
                    type="button"
                    onClick={() => onPageChange(current_page + 1)}
                    disabled={isLast}
                    className="px-3 py-1.5 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                    Next →
                </button>
            </div>
        </div>
    );
}

export default Pagination;
