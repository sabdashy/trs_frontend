/**
 * pdfHelpers — shared utility untuk generate PDF.
 *
 * Berisi:
 *   - Konstanta company info & brand colors
 *   - renderPdfHeader: kop universal (logo + nama PT + alamat di kanan, title + meta di kiri)
 *   - renderPdfFooter: timestamp generation di bawah halaman
 *
 * Dipakai di:
 *   - src/utils/invoiceGenerator.js (Customer + Finance Invoice)
 *   - src/pages/FinancialReportPage.jsx (Export PDF Financial Report)
 *
 * Tujuan extract: kop yang konsisten di semua PDF, kalau berubah hanya 1 file.
 */

import { loadImageAsDataUrl } from "./loadImage";
import logoImg from "../assets/logo.png";

// ─── Brand colors (konsisten dengan UI web) ──────────────────────────────
export const COLOR_PRIMARY = [22, 163, 74]; // green-600 — accent utama
export const COLOR_DARK = [17, 24, 39]; // gray-900 — text utama
export const COLOR_MUTED = [107, 114, 128]; // gray-500 — text sekunder
export const COLOR_BG_SUMMARY = [243, 244, 246]; // gray-100 — summary box
export const COLOR_LIGHT_BORDER = [229, 231, 235]; // gray-200 — borders
export const COLOR_RED = [220, 38, 38]; // red-600 — warning / negative

// ─── Company info (hardcoded — match dengan profil PT TRS) ───────────────
export const COMPANY = {
    name: "PT. Trisena Rekainova Sinergi",
    addressLine1: "Jl. Raya Tapos No. 57, Tapos, Kota",
    addressLine2: "Depok, Jawa Barat 16457",
};

/**
 * Render kop PDF universal.
 *
 * Layout:
 *   - KANAN: logo (top, 16x16mm) + company name + alamat 2 baris (rata kanan)
 *   - KIRI: title besar hijau + meta info (multiline) + optional status badge
 *
 * Return Y position dimana konten body bisa mulai (di bawah header).
 *
 * @param {jsPDF} doc
 * @param {number} pageWidth
 * @param {object} opts
 * @param {string} opts.title - Title besar di kiri (mis. "INVOICE", "LAPORAN")
 * @param {string[]} opts.metaLines - Array text untuk baris meta info di bawah title
 * @param {object} [opts.statusBadge] - Optional pill badge { text, bgColor, textColor }
 */
export async function renderPdfHeader(doc, pageWidth, opts) {
    const { title, metaLines = [], statusBadge } = opts;
    const LEFT_X = 14;
    const RIGHT_X = pageWidth - 14;

    // ─── KANAN: Logo TOP + company text BELOW ───────────────
    const LOGO_SIZE = 16;
    const LOGO_X = RIGHT_X - LOGO_SIZE;
    const LOGO_Y = 12;

    try {
        const logoData = await loadImageAsDataUrl(logoImg);
        doc.addImage(logoData, "PNG", LOGO_X, LOGO_Y, LOGO_SIZE, LOGO_SIZE);
    } catch (e) {
        console.warn("Logo skip:", e);
    }

    // Company name di bawah logo, rata kanan
    const COMPANY_TEXT_Y = LOGO_Y + LOGO_SIZE + 5;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...COLOR_DARK);
    doc.text(COMPANY.name, RIGHT_X, COMPANY_TEXT_Y, { align: "right" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...COLOR_MUTED);
    doc.text(COMPANY.addressLine1, RIGHT_X, COMPANY_TEXT_Y + 5, {
        align: "right",
    });
    doc.text(COMPANY.addressLine2, RIGHT_X, COMPANY_TEXT_Y + 9, {
        align: "right",
    });

    // ─── KIRI: Title + meta info ────────────────────────────
    const TITLE_Y = 22;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(...COLOR_PRIMARY);
    doc.text(title, LEFT_X, TITLE_Y);

    // Meta lines (multiline — bisa beberapa info, mis. No. Faktur + Tanggal)
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...COLOR_DARK);
    let metaY = TITLE_Y + 7;
    metaLines.forEach((line) => {
        doc.text(line, LEFT_X, metaY);
        metaY += 5;
    });

    // Status badge (optional) — pill dengan auto-width fit ke text
    if (statusBadge) {
        const badgeText = statusBadge.text;
        const badgeY = metaY + 1;
        const badgeHeight = 6;

        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");
        const textWidth = doc.getTextWidth(badgeText);
        const PADDING_X = 6;
        const badgeWidth = textWidth + PADDING_X * 2;

        doc.setFillColor(...(statusBadge.bgColor ?? [220, 252, 231]));
        doc.roundedRect(LEFT_X, badgeY, badgeWidth, badgeHeight, 3, 3, "F");

        doc.setTextColor(...(statusBadge.textColor ?? COLOR_PRIMARY));
        doc.text(badgeText, LEFT_X + badgeWidth / 2, badgeY + 4, {
            align: "center",
        });
    }

    // Return Y untuk konten body — fix di y=50 (cukup space untuk header full)
    return 50;
}

/**
 * Render footer kecil di bawah halaman dengan timestamp generation.
 */
export function renderPdfFooter(doc, pageWidth, pageHeight) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...COLOR_MUTED);
    doc.text(
        `Generated via PT TRS Finance System • ${new Date().toLocaleString("id-ID")}`,
        pageWidth / 2,
        pageHeight - 10,
        { align: "center" }
    );
}
