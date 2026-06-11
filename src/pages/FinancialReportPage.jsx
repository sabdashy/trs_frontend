/**
 * FinancialReportPage — Laporan keuangan dengan filter rentang tanggal.
 *
 * Data dari endpoint GET /api/dashboard/financial
 * Backend hitung: income, purchase_cost, tax, operational_cost, net_profit
 * Filter: start_date & end_date (optional — kalau kosong, semua data).
 *
 * Konsep yang dipakai (lihat CARA_BACA_CODE.md):
 *  - useState untuk form filter (section 4.3)
 *  - Tidak pakai useEffect untuk fetch otomatis — user yang trigger via tombol Apply,
 *    karena report butuh decision sadar dari user (bukan saat halaman baru dibuka).
 *  - Service layer untuk panggil endpoint (section 6.3)
 */

import { useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { getFinancialReport } from "../services/dashboardService";
import { useToast } from "../components/ui/ToastProvider";
import { formatDate, formatRupiah, todayISO } from "../utils/format";
import {
    COLOR_BG_SUMMARY,
    COLOR_DARK,
    COLOR_LIGHT_BORDER,
    COLOR_MUTED,
    COLOR_PRIMARY,
    COLOR_RED,
    renderPdfFooter,
    renderPdfHeader,
} from "../utils/pdfHelpers";

function FinancialReportPage() {
    const toast = useToast();

    // ─── STATE ──────────────────────────────────────────────────────────
    // Form filter — start_date & end_date di-bind ke input[type=date].
    // Default: start = awal tahun ini, end = hari ini. User bisa ubah.
    const [filter, setFilter] = useState({
        start_date: new Date(new Date().getFullYear(), 0, 1)
            .toISOString()
            .slice(0, 10),
        end_date: todayISO(),
    });

    // Data hasil report. null = belum pernah fetch, object = sudah ada hasilnya.
    const [report, setReport] = useState(null);

    // Loading state — disable tombol & tampilkan teks "Loading…" saat request berjalan.
    const [loading, setLoading] = useState(false);

    // Error state — kalau backend return error atau network gagal.
    const [error, setError] = useState(null);

    // ─── HANDLERS ───────────────────────────────────────────────────────

    /**
     * Dipanggil saat user klik tombol Apply Filter atau saat pertama buka.
     * Cara kerja: kirim start_date & end_date sebagai query params ke /api/dashboard/financial.
     * Kalau salah satu kosong, backend skip filter (lihat DashboardController.financialReport).
     */
    const handleApply = async (e) => {
        // preventDefault() penting kalau dipanggil dari form submit — cegah reload page.
        if (e) e.preventDefault();

        setLoading(true);
        setError(null);
        try {
            // Kirim filter sebagai params — axios convert jadi ?start_date=...&end_date=...
            const response = await getFinancialReport(filter);
            setReport(response.data);
        } catch (err) {
            setError(
                err.response?.data?.message ?? "Gagal memuat laporan keuangan."
            );
        } finally {
            setLoading(false);
        }
    };

    /**
     * Export report ke PDF pakai jsPDF + jspdf-autotable.
     *
     * Flow:
     *   1. Bikin doc kosong (jsPDF instance) — default size A4 portrait.
     *   2. Tulis header (nama perusahaan, judul, periode, tanggal cetak) pakai doc.text().
     *   3. Render tabel breakdown pakai autoTable() (plugin).
     *   4. Tulis footer kecil di bawah halaman.
     *   5. doc.save() trigger download browser dengan nama file.
     *
     * jsPDF koordinat: (x, y) dalam millimeter, origin (0,0) di kiri-atas halaman.
     * A4 portrait = 210mm × 297mm. Margin standar yang umum: 14mm.
     */
    const handleExportPDF = async () => {
        if (!report) return;
        try {
            const doc = new jsPDF();
            const PAGE_WIDTH = doc.internal.pageSize.getWidth();
            const PAGE_HEIGHT = doc.internal.pageSize.getHeight();

            // 1. Header universal (kop dari pdfHelpers) — sama struktur
            //    dengan Invoice (logo kanan-atas, title kiri, meta info).
            const afterHeaderY = await renderPdfHeader(doc, PAGE_WIDTH, {
                title: "LAPORAN",
                metaLines: [
                    `Periode: ${formatDate(filter.start_date, { month: "long" })} — ${formatDate(filter.end_date, { month: "long" })}`,
                    `Dicetak: ${formatDate(todayISO(), { month: "long" })}`,
                ],
            });

            // 2. Sub-title (di bawah header — "Laporan Keuangan" sebagai context)
            doc.setFont("helvetica", "bold");
            doc.setFontSize(11);
            doc.setTextColor(...COLOR_DARK);
            doc.text("Laporan Keuangan Periode Berjalan", 14, afterHeaderY - 4);

            // 3. Divider
            doc.setDrawColor(...COLOR_LIGHT_BORDER);
            doc.setLineWidth(0.3);
            doc.line(14, afterHeaderY, PAGE_WIDTH - 14, afterHeaderY);

            // 4. Tabel breakdown P&L
            //    Style mirip items table di Invoice (header light gray + body white)
            autoTable(doc, {
                startY: afterHeaderY + 8,
                head: [["Komponen", "Jumlah"]],
                body: [
                    ["Income (Subtotal)", formatRupiah(report.income)],
                    ["− Purchase Cost", `(${formatRupiah(report.purchase_cost)})`],
                    ["− Pajak", `(${formatRupiah(report.tax)})`],
                    [
                        "− Operational Cost",
                        `(${formatRupiah(report.operational_cost)})`,
                    ],
                    // Baris Net Profit di-highlight bg abu + bold + colored
                    [
                        {
                            content: "NET PROFIT",
                            styles: {
                                fontStyle: "bold",
                                fillColor: COLOR_BG_SUMMARY,
                                textColor: COLOR_DARK,
                            },
                        },
                        {
                            content: formatRupiah(report.net_profit),
                            styles: {
                                fontStyle: "bold",
                                fillColor: COLOR_BG_SUMMARY,
                                textColor:
                                    Number(report.net_profit) >= 0
                                        ? COLOR_PRIMARY
                                        : COLOR_RED,
                            },
                        },
                    ],
                ],
                theme: "grid",
                headStyles: {
                    fillColor: [249, 250, 251], // gray-50 — match Invoice items table
                    textColor: COLOR_DARK,
                    fontStyle: "bold",
                    fontSize: 9,
                    lineColor: COLOR_LIGHT_BORDER,
                    lineWidth: 0.3,
                },
                bodyStyles: {
                    textColor: COLOR_DARK,
                    lineColor: COLOR_LIGHT_BORDER,
                    lineWidth: 0.3,
                },
                columnStyles: {
                    0: { cellWidth: "auto" },
                    1: { halign: "right", cellWidth: 60 },
                },
                styles: { fontSize: 10, cellPadding: 4 },
                margin: { left: 14, right: 14 },
            });

            // 5. Note kecil di bawah tabel (kontekstualisasi)
            const noteY = doc.lastAutoTable.finalY + 6;
            doc.setFont("helvetica", "italic");
            doc.setFontSize(8);
            doc.setTextColor(...COLOR_MUTED);
            doc.text(
                "Catatan: Net Profit = Income − Purchase Cost − Pajak − Operational Cost",
                14,
                noteY
            );

            // 6. Footer divider + timestamp
            const footerY = noteY + 10;
            doc.setDrawColor(...COLOR_LIGHT_BORDER);
            doc.setLineWidth(0.3);
            doc.line(14, footerY, PAGE_WIDTH - 14, footerY);

            doc.setFont("helvetica", "italic");
            doc.setFontSize(8);
            doc.setTextColor(...COLOR_MUTED);
            doc.text(
                "Dokumen laporan keuangan resmi PT. Trisena Rekainova Sinergi.",
                PAGE_WIDTH / 2,
                footerY + 6,
                { align: "center" }
            );

            renderPdfFooter(doc, PAGE_WIDTH, PAGE_HEIGHT);

            // 7. Save
            const filename = `financial-report-${filter.start_date}-to-${filter.end_date}.pdf`;
            doc.save(filename);

            toast.success("PDF berhasil di-export!");
        } catch (err) {
            console.error(err);
            toast.error("Gagal export PDF.");
        }
    };

    // ─── RENDER ─────────────────────────────────────────────────────────
    return (
        <div className="space-y-6 max-w-4xl">
            {/* ─── HEADER ───────────────────────────────────────────── */}
            <div>
                <h1 className="text-2xl font-bold text-gray-900">
                    Financial Report
                </h1>
                <p className="text-sm text-gray-500 mt-1">
                    Ringkasan pendapatan, biaya, dan profit bersih dalam rentang
                    tanggal tertentu.
                </p>
            </div>

            {/* ─── FORM FILTER ──────────────────────────────────────── */}
            <form
                onSubmit={handleApply}
                className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 grid grid-cols-1 md:grid-cols-3 gap-4 items-end"
            >
                <div>
                    <label className="block text-sm font-medium mb-2">
                        Start Date
                    </label>
                    <input
                        type="date"
                        className="w-full border rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-black"
                        value={filter.start_date}
                        // Spread operator: copy semua field filter, override start_date.
                        // Ini cara aman update salah satu field di object state.
                        onChange={(e) =>
                            setFilter({ ...filter, start_date: e.target.value })
                        }
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium mb-2">
                        End Date
                    </label>
                    <input
                        type="date"
                        className="w-full border rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-black"
                        value={filter.end_date}
                        onChange={(e) =>
                            setFilter({ ...filter, end_date: e.target.value })
                        }
                    />
                </div>
                <button
                    type="submit"
                    disabled={loading}
                    className="bg-gray-900 text-white px-6 py-2.5 rounded-lg hover:bg-gray-800 disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                    {loading ? "Loading…" : "Apply Filter"}
                </button>
            </form>

            {/* ─── ERROR MESSAGE ────────────────────────────────────── */}
            {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                    {error}
                </div>
            )}

            {/* ─── REPORT RESULT ────────────────────────────────────── */}
            {/* Conditional rendering bertingkat:
                - !report → tampilkan placeholder
                - report ada → tampilkan tabel breakdown */}
            {!report ? (
                <div className="bg-white p-10 rounded-2xl shadow-sm border border-gray-100 text-center text-gray-500 text-sm">
                    Klik <strong>Apply Filter</strong> untuk memuat laporan.
                </div>
            ) : (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    {/* Header report — periode di kiri, tombol Export PDF di kanan */}
                    <div className="px-6 py-4 border-b bg-gray-50 flex justify-between items-center gap-3">
                        <div>
                            <p className="text-xs uppercase tracking-wider text-gray-500">
                                Periode
                            </p>
                            <p className="text-sm font-medium text-gray-900 mt-1">
                                {formatDate(filter.start_date, { month: "long" })} →{" "}
                                {formatDate(filter.end_date, { month: "long" })}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={handleExportPDF}
                            className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-red-700 flex items-center gap-2"
                            title="Download laporan sebagai file PDF"
                        >
                            📥 Export PDF
                        </button>
                    </div>

                    {/* Breakdown table — tampilkan tiap komponen P&L. */}
                    <div className="p-6 space-y-3">
                        <ReportRow
                            label="Income (Subtotal)"
                            value={report.income}
                            tone="positive"
                        />
                        <ReportRow
                            label="Purchase Cost"
                            value={report.purchase_cost}
                            tone="negative"
                        />
                        <ReportRow
                            label="Tax"
                            value={report.tax}
                            tone="negative"
                        />
                        <ReportRow
                            label="Operational Cost"
                            value={report.operational_cost}
                            tone="negative"
                        />

                        {/* Garis pemisah + Net Profit */}
                        <div className="border-t pt-4 mt-2">
                            <ReportRow
                                label="Net Profit"
                                value={report.net_profit}
                                tone={
                                    Number(report.net_profit) >= 0
                                        ? "positive"
                                        : "negative"
                                }
                                emphasis
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

/**
 * Satu baris di tabel report.
 * Props:
 *   - label: nama baris
 *   - value: angka (rupiah)
 *   - tone: "positive" (income) atau "negative" (cost) — kontrol warna & tanda
 *   - emphasis: kalau true, font lebih besar (dipakai untuk Net Profit)
 */
function ReportRow({ label, value, tone, emphasis }) {
    // Warna teks berdasarkan tone.
    const valueColor =
        tone === "positive" ? "text-green-600" : "text-red-600";

    // Untuk negative, tambah tanda minus di depan untuk visual hint.
    const prefix = tone === "negative" ? "− " : "";

    return (
        <div className="flex justify-between items-baseline">
            <span
                className={
                    emphasis
                        ? "text-base font-semibold text-gray-900"
                        : "text-sm text-gray-600"
                }
            >
                {label}
            </span>
            <span
                className={
                    (emphasis ? "text-xl font-bold " : "text-sm font-medium ") +
                    valueColor
                }
            >
                {prefix}
                {formatRupiah(value)}
            </span>
        </div>
    );
}

export default FinancialReportPage;
