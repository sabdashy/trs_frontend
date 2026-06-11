/**
 * invoiceGenerator — generate Invoice PDF dari transaksi.
 *
 * Dua versi:
 *   - generateCustomerInvoice(transaction)  → simple, untuk dibagikan ke customer
 *   - generateFinanceInvoice(transaction)   → struktur sama, plus P&L breakdown internal
 *
 * Header (kop) di-extract ke src/utils/pdfHelpers.js supaya konsisten dengan
 * Financial Report PDF.
 *
 * Lihat CARA_BACA_CODE.md section 10 (PDF Generation).
 */

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatDate, formatRupiah } from "./format";
import {
    COLOR_BG_SUMMARY,
    COLOR_DARK,
    COLOR_LIGHT_BORDER,
    COLOR_MUTED,
    COLOR_PRIMARY,
    COLOR_RED,
    renderPdfFooter,
    renderPdfHeader,
} from "./pdfHelpers";

// ─── HELPERS LOKAL (specific untuk invoice) ──────────────────────────────

/**
 * Render DITAGIHKAN KEPADA section. Return next Y position.
 */
function renderBillTo(doc, pageWidth, startY, customer) {
    const LEFT_X = 14;
    let y = startY;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...COLOR_MUTED);
    doc.text("DITAGIHKAN KEPADA:", LEFT_X, y);

    y += 6;
    if (customer) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(...COLOR_DARK);
        doc.text(customer.name, LEFT_X, y);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(...COLOR_MUTED);
        if (customer.address) {
            const addressLines = doc.splitTextToSize(
                customer.address,
                pageWidth - 28
            );
            doc.text(addressLines, LEFT_X, y + 5);
            y += 5 + addressLines.length * 4;
        }
        doc.text(`${customer.phone}  |  ${customer.email}`, LEFT_X, y + 5);
        y += 5;
    } else {
        doc.setFont("helvetica", "italic");
        doc.setFontSize(10);
        doc.setTextColor(...COLOR_MUTED);
        doc.text("(Customer belum terhubung)", LEFT_X, y);
    }

    return y + 8;
}

/**
 * Render items table standar. Return finalY untuk konten berikutnya.
 */
function renderItemsTable(doc, pageWidth, startY, transaction) {
    const qty = Number(transaction.qty) || 0;
    const unitPrice = Number(transaction.selling_price) || 0;
    const subtotal = Number(transaction.subtotal) || 0;

    const productName = transaction.product?.name ?? "—";
    const productCode = transaction.product?.product_code ?? "";

    autoTable(doc, {
        startY,
        head: [["Deskripsi Barang/Jasa", "Qty", "Harga Satuan", "Total"]],
        body: [
            [
                {
                    content:
                        productName + (productCode ? `\n${productCode}` : ""),
                    styles: {
                        cellPadding: { top: 5, bottom: 5, left: 4, right: 4 },
                    },
                },
                { content: qty.toString(), styles: { halign: "center" } },
                {
                    content: formatRupiah(unitPrice),
                    styles: { halign: "right" },
                },
                {
                    content: formatRupiah(subtotal),
                    styles: { halign: "right", fontStyle: "bold" },
                },
            ],
        ],
        theme: "grid",
        headStyles: {
            fillColor: [249, 250, 251],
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
            1: { cellWidth: 20, halign: "center" },
            2: { cellWidth: 40, halign: "right" },
            3: { cellWidth: 40, halign: "right" },
        },
        styles: { fontSize: 10 },
        margin: { left: 14, right: 14 },
    });

    return doc.lastAutoTable.finalY;
}

/**
 * Render summary box right-aligned dengan GRAND TOTAL.
 */
function renderSummaryBox(doc, pageWidth, startY, transaction) {
    const subtotal = Number(transaction.subtotal) || 0;
    const tax = Number(transaction.tax_amount) || 0;
    const opCost = Number(transaction.total_cost) || 0;
    const grandTotal = subtotal + tax + opCost;

    const summaryWidth = 90;
    const summaryX = pageWidth - 14 - summaryWidth;
    const boxHeight = tax > 0 || opCost > 0 ? 38 : 30;

    doc.setFillColor(...COLOR_BG_SUMMARY);
    doc.roundedRect(summaryX, startY, summaryWidth, boxHeight, 2, 2, "F");

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(...COLOR_MUTED);
    doc.text("Subtotal", summaryX + 5, startY + 8);
    doc.setTextColor(...COLOR_DARK);
    doc.text(
        formatRupiah(subtotal),
        summaryX + summaryWidth - 5,
        startY + 8,
        { align: "right" }
    );

    let infoY = startY + 14;
    if (tax > 0) {
        doc.setFontSize(9);
        doc.setTextColor(...COLOR_MUTED);
        doc.text(`Pajak (${transaction.tax_percentage}%)`, summaryX + 5, infoY);
        doc.text(formatRupiah(tax), summaryX + summaryWidth - 5, infoY, {
            align: "right",
        });
        infoY += 4;
    }
    if (opCost > 0) {
        doc.setFontSize(9);
        doc.setTextColor(...COLOR_MUTED);
        doc.text("Biaya Operasional", summaryX + 5, infoY);
        doc.text(formatRupiah(opCost), summaryX + summaryWidth - 5, infoY, {
            align: "right",
        });
    }

    const grandY = startY + boxHeight - 5;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...COLOR_DARK);
    doc.text("GRAND TOTAL", summaryX + 5, grandY);
    doc.setFontSize(13);
    doc.setTextColor(...COLOR_PRIMARY);
    doc.text(
        formatRupiah(grandTotal),
        summaryX + summaryWidth - 5,
        grandY,
        { align: "right" }
    );

    return startY + boxHeight + 10;
}

/**
 * Render footer thank you + timestamp untuk customer invoice.
 */
function renderThankYouFooter(doc, pageWidth, pageHeight, startY) {
    doc.setDrawColor(...COLOR_LIGHT_BORDER);
    doc.setLineWidth(0.3);
    doc.line(14, startY, pageWidth - 14, startY);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...COLOR_MUTED);
    doc.text(
        "Terima kasih atas kepercayaan Anda bermitra dengan PT. Trisena Rekainova Sinergi.",
        pageWidth / 2,
        startY + 7,
        { align: "center" }
    );
    doc.text(
        "Dokumen ini adalah bukti pembayaran digital yang sah.",
        pageWidth / 2,
        startY + 12,
        { align: "center" }
    );

    renderPdfFooter(doc, pageWidth, pageHeight);
}

// ─── CUSTOMER INVOICE ────────────────────────────────────────────────────

export async function generateCustomerInvoice(transaction) {
    const doc = new jsPDF();
    const PAGE_WIDTH = doc.internal.pageSize.getWidth();
    const PAGE_HEIGHT = doc.internal.pageSize.getHeight();

    // 1. Header (kop universal dari pdfHelpers)
    const afterHeaderY = await renderPdfHeader(doc, PAGE_WIDTH, {
        title: "INVOICE",
        metaLines: [
            `No. Faktur: ${transaction.transaction_code}`,
            `Tanggal: ${formatDate(transaction.transaction_date, { month: "long" })}`,
        ],
        statusBadge:
            transaction.status === "completed"
                ? {
                      text: "LUNAS & SELESAI",
                      bgColor: [220, 252, 231],
                      textColor: COLOR_PRIMARY,
                  }
                : null,
    });

    // 2. Divider tipis
    doc.setDrawColor(...COLOR_LIGHT_BORDER);
    doc.setLineWidth(0.3);
    doc.line(14, afterHeaderY, PAGE_WIDTH - 14, afterHeaderY);

    // 3. DITAGIHKAN KEPADA
    const afterBillToY = renderBillTo(
        doc,
        PAGE_WIDTH,
        afterHeaderY + 7,
        transaction.customer
    );

    // 4. Items table
    const afterTableY = renderItemsTable(
        doc,
        PAGE_WIDTH,
        afterBillToY + 4,
        transaction
    );

    // 5. Summary box
    const afterSummaryY = renderSummaryBox(
        doc,
        PAGE_WIDTH,
        afterTableY + 8,
        transaction
    );

    // 6. Footer thank you
    renderThankYouFooter(doc, PAGE_WIDTH, PAGE_HEIGHT, afterSummaryY + 5);

    doc.save(`invoice-customer-${transaction.transaction_code}.pdf`);
}

// ─── FINANCE INVOICE ─────────────────────────────────────────────────────

export async function generateFinanceInvoice(transaction) {
    const doc = new jsPDF();
    const PAGE_WIDTH = doc.internal.pageSize.getWidth();
    const PAGE_HEIGHT = doc.internal.pageSize.getHeight();

    // 1. Header — title "LAPORAN", tanpa status badge (info status nanti di body)
    const afterHeaderY = await renderPdfHeader(doc, PAGE_WIDTH, {
        title: "LAPORAN",
        metaLines: [
            `No. Faktur: ${transaction.transaction_code}`,
            `Tanggal: ${formatDate(transaction.transaction_date, { month: "long" })}`,
        ],
    });

    // Warning text internal (sebelum divider)
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8);
    doc.setTextColor(...COLOR_RED);
    doc.text(
        "(INTERNAL — Untuk arsip akuntansi, jangan dibagikan ke customer)",
        14,
        afterHeaderY - 4
    );

    // 2. Divider
    doc.setDrawColor(...COLOR_LIGHT_BORDER);
    doc.setLineWidth(0.3);
    doc.line(14, afterHeaderY, PAGE_WIDTH - 14, afterHeaderY);

    // 3. DITAGIHKAN KEPADA
    const afterBillToY = renderBillTo(
        doc,
        PAGE_WIDTH,
        afterHeaderY + 7,
        transaction.customer
    );

    // 4. Info shipping & status (1 baris kecil — khusus finance)
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...COLOR_MUTED);
    doc.text(
        `Ekspedisi: ${transaction.expedition?.name ?? "—"}  •  No. Resi: ${transaction.tracking_number ?? "—"}  •  Status: ${transaction.status}`,
        14,
        afterBillToY - 2
    );

    // 5. Items table (sama dengan customer invoice)
    const afterTableY = renderItemsTable(
        doc,
        PAGE_WIDTH,
        afterBillToY + 4,
        transaction
    );

    // 6. Snapshot Harga Modal + Operational Cost detail + P&L Box
    const qty = Number(transaction.qty) || 0;
    const sellingPrice = Number(transaction.selling_price) || 0;
    const purchasePrice = Number(transaction.purchase_price) || 0;
    const subtotal = Number(transaction.subtotal) || 0;
    const purchaseCost = purchasePrice * qty;
    const tax = Number(transaction.tax_amount) || 0;
    const opCost = Number(transaction.total_cost) || 0;
    const profit = Number(transaction.profit) || 0;
    const margin = subtotal > 0 ? (profit / subtotal) * 100 : 0;

    // Snapshot harga modal
    const snapY = afterTableY + 8;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...COLOR_DARK);
    doc.text("Snapshot Harga Modal", 14, snapY);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...COLOR_MUTED);
    doc.text(
        `Purchase Price: ${formatRupiah(purchasePrice)} × ${qty} = ${formatRupiah(purchaseCost)}`,
        14,
        snapY + 5
    );

    let nextY = snapY + 12;

    // Operational Cost detail (kalau ada)
    if (transaction.transaction_costs?.length > 0) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(...COLOR_DARK);
        doc.text("Rincian Operational Cost:", 14, nextY);
        autoTable(doc, {
            startY: nextY + 2,
            head: [["Type", "Calculation", "Amount", "Total"]],
            body: transaction.transaction_costs.map((c) => [
                c.cost_type,
                c.calculation_type,
                formatRupiah(c.amount),
                formatRupiah(c.total_amount),
            ]),
            theme: "grid",
            headStyles: {
                fillColor: [55, 65, 81],
                textColor: 255,
                fontSize: 9,
            },
            columnStyles: {
                2: { halign: "right" },
                3: { halign: "right" },
            },
            styles: { fontSize: 9, cellPadding: 3 },
            margin: { left: 14, right: 14 },
        });
        nextY = doc.lastAutoTable.finalY + 6;
    }

    // P&L Box (right-aligned)
    const pnlBoxX = PAGE_WIDTH - 14 - 110;
    const pnlBoxY = nextY;
    const pnlBoxWidth = 110;
    const pnlBoxHeight = 50;

    doc.setFillColor(...COLOR_BG_SUMMARY);
    doc.roundedRect(pnlBoxX, pnlBoxY, pnlBoxWidth, pnlBoxHeight, 2, 2, "F");

    const rows = [
        { label: "Income (Subtotal)", value: formatRupiah(subtotal), color: COLOR_DARK },
        { label: "− Purchase Cost (modal)", value: `(${formatRupiah(purchaseCost)})`, color: COLOR_RED },
        { label: `− Pajak (${transaction.tax_percentage}%)`, value: `(${formatRupiah(tax)})`, color: COLOR_RED },
        { label: "− Operational Cost", value: `(${formatRupiah(opCost)})`, color: COLOR_RED },
    ];
    let rowY = pnlBoxY + 7;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    rows.forEach((r) => {
        doc.setTextColor(...COLOR_MUTED);
        doc.text(r.label, pnlBoxX + 5, rowY);
        doc.setTextColor(...r.color);
        doc.text(r.value, pnlBoxX + pnlBoxWidth - 5, rowY, { align: "right" });
        rowY += 5;
    });

    // Separator + NET PROFIT
    doc.setDrawColor(...COLOR_LIGHT_BORDER);
    doc.setLineWidth(0.2);
    doc.line(pnlBoxX + 5, rowY, pnlBoxX + pnlBoxWidth - 5, rowY);
    rowY += 4;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...COLOR_DARK);
    doc.text("NET PROFIT", pnlBoxX + 5, rowY);
    doc.setFontSize(13);
    doc.setTextColor(...(profit >= 0 ? COLOR_PRIMARY : COLOR_RED));
    doc.text(formatRupiah(profit), pnlBoxX + pnlBoxWidth - 5, rowY, {
        align: "right",
    });
    rowY += 5;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...COLOR_MUTED);
    doc.text(
        `Margin: ${margin.toFixed(2)}%`,
        pnlBoxX + pnlBoxWidth - 5,
        rowY,
        { align: "right" }
    );

    // 7. Footer (divider + internal note + timestamp)
    const footerY = pnlBoxY + pnlBoxHeight + 10;
    doc.setDrawColor(...COLOR_LIGHT_BORDER);
    doc.setLineWidth(0.3);
    doc.line(14, footerY, PAGE_WIDTH - 14, footerY);

    doc.setFont("helvetica", "italic");
    doc.setFontSize(8);
    doc.setTextColor(...COLOR_MUTED);
    doc.text(
        "Dokumen internal — gunakan untuk arsip & rekonsiliasi akuntansi.",
        PAGE_WIDTH / 2,
        footerY + 6,
        { align: "center" }
    );

    renderPdfFooter(doc, PAGE_WIDTH, PAGE_HEIGHT);

    doc.save(`invoice-finance-${transaction.transaction_code}.pdf`);
}
