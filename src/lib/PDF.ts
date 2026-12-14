import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import { formatCurrency, formatDate } from "./utils";
import { Quotation } from "@/entities/Quotation";
import { Client } from "@/entities/Client";
import { BusinessInfo } from "@/entities/BusinessInfo";

type RGB = [number, number, number];

const PRIMARY_TEAL: RGB = [0, 130, 166];
const DEEP_SLATE: RGB = [15, 53, 71];
const SOFT_MIST: RGB = [237, 244, 246];
const MUTED_TEXT: RGB = [82, 100, 109];
const BORDER_SOFT: RGB = [196, 222, 227];
const WHITE: RGB = [255, 255, 255];

const MIN_VISIBLE_ROWS = 5;

interface JsPDFWithAutoTable extends jsPDF {
  lastAutoTable?: {
    finalY: number;
  };
}

async function loadImageAsBase64(url: string): Promise<string | null> {
  if (url.startsWith("data:image/")) {
    return url;
  }

  try {
    const response = await fetch(url);
    const blob = await response.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function detectImageFormat(dataUrl: string): "PNG" | "JPEG" {
  if (dataUrl.startsWith("data:image/jpeg") || dataUrl.startsWith("data:image/jpg")) {
    return "JPEG";
  }
  return "PNG";
}

function drawWrappedTextBlock(
  doc: jsPDF,
  text: string,
  x: number,
  startY: number,
  maxWidth: number,
  lineHeight = 4.6,
): number {
  let cursorY = startY;
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  lines.forEach((rawLine) => {
    const isBullet = rawLine.startsWith("-") || rawLine.startsWith("•");
    const formatted = isBullet ? `•  ${rawLine.slice(1).trim()}` : rawLine;
    const wrapped = doc.splitTextToSize(formatted, maxWidth) as string[];
    doc.text(wrapped, x, cursorY);
    cursorY += wrapped.length * lineHeight + 0.8;
  });

  return cursorY;
}

function measureWrappedTextBlockHeight(
  doc: jsPDF,
  text: string,
  maxWidth: number,
  lineHeight = 4.6,
): number {
  let height = 0;
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  lines.forEach((rawLine) => {
    const isBullet = rawLine.startsWith("-") || rawLine.startsWith("•");
    const formatted = isBullet ? `•  ${rawLine.slice(1).trim()}` : rawLine;
    const wrapped = doc.splitTextToSize(formatted, maxWidth) as string[];
    height += wrapped.length * lineHeight + 0.8;
  });

  return height;
}

export async function generatePDF(
  quotation: Quotation,
  client: Client | undefined,
  businessInfo: BusinessInfo,
) {
  const doc = new jsPDF() as JsPDFWithAutoTable;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 18;
  const rightX = pageWidth - marginX;
  const pdfHeader = businessInfo.pdfHeader;

  let topY = 20;

  if (pdfHeader?.headerImage) {
    const headerImg = await loadImageAsBase64(pdfHeader.headerImage);
    if (headerImg) {
      const imgWidth = pageWidth - 24;
      const imgHeight = 32;
      doc.addImage(headerImg, detectImageFormat(headerImg), 12, 8, imgWidth, imgHeight);
      topY = 46;

      if (pdfHeader.showBorder !== false) {
        doc.setDrawColor(...BORDER_SOFT);
        doc.setLineWidth(0.4);
        doc.line(marginX, topY - 3, rightX, topY - 3);
        topY += 3;
      }
    }
  }

  // Title on left
  doc.setTextColor(...PRIMARY_TEAL);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(28);
  doc.text("Cotización", marginX, topY + 6);

  // Company logo + brand on right
  let brandY = topY + 2;
  if (businessInfo.logo) {
    const logoImg = await loadImageAsBase64(businessInfo.logo);
    if (logoImg) {
      doc.addImage(logoImg, detectImageFormat(logoImg), rightX - 18, topY - 4, 18, 12);
      brandY = topY + 12;
    }
  }

  doc.setTextColor(...DEEP_SLATE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(businessInfo.name || "Empresa", rightX, brandY, { align: "right" });

  if (businessInfo.taxId) {
    doc.setTextColor(...MUTED_TEXT);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.text(`NIT: ${businessInfo.taxId}`, rightX, brandY + 4.5, { align: "right" });
  }

  // Client & quotation metadata
  const infoStartY = Math.max(topY + 18, brandY + 12);
  const clientPrimaryName =
    client?.Company || client?.Name || quotation.ClientName || "Cliente";
  const clientContactName =
    client?.Company && client?.Name && client.Company !== client.Name ? client.Name : "";

  doc.setTextColor(...DEEP_SLATE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text("Cliente:", marginX, infoStartY);

  doc.setFontSize(11);
  doc.text(clientPrimaryName, marginX, infoStartY + 5.5);

  let clientY = infoStartY + 5.5;
  doc.setTextColor(...MUTED_TEXT);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);

  if (clientContactName) {
    clientY += 4.8;
    doc.text(`Atención: ${clientContactName}`, marginX, clientY);
  }
  if (client?.Email) {
    clientY += 4.8;
    doc.text(client.Email, marginX, clientY);
  }
  if (client?.Phone) {
    clientY += 4.8;
    doc.text(client.Phone, marginX, clientY);
  }

  doc.setTextColor(...DEEP_SLATE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text(`No. ${quotation.Number}`, rightX, infoStartY + 3, { align: "right" });

  doc.setTextColor(...MUTED_TEXT);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Fecha: ${formatDate(quotation.CreatedAt)}`, rightX, infoStartY + 8.5, {
    align: "right",
  });
  doc.text(`Válida hasta: ${formatDate(quotation.ValidUntil)}`, rightX, infoStartY + 13.5, {
    align: "right",
  });

  let cursorY = Math.max(clientY, infoStartY + 15) + 9;

  // Subject & scope
  if (quotation.IntroductionText?.trim()) {
    doc.setTextColor(...DEEP_SLATE);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    const introLines = doc.splitTextToSize(
      quotation.IntroductionText.trim(),
      pageWidth - marginX * 2,
    ) as string[];
    doc.text(introLines, marginX, cursorY);
    cursorY += introLines.length * 5 + 2;
  }

  if (quotation.ScopeDetails?.trim()) {
    doc.setTextColor(...MUTED_TEXT);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    const scopeLines = doc.splitTextToSize(
      quotation.ScopeDetails.trim(),
      pageWidth - marginX * 2,
    ) as string[];
    doc.text(scopeLines, marginX, cursorY);
    cursorY += scopeLines.length * 4.5 + 4;
  }

  // Items table
  const showDiscountColumn = quotation.Items.some((item) => item.Discount > 0);
  const headRow = showDiscountColumn
    ? [["Producto / Servicio", "Descripción", "Cant.", "Precio", "Desc.", "IVA", "Subtotal"]]
    : [["Producto / Servicio", "Descripción", "Cant.", "Precio", "IVA", "Subtotal"]];

  const bodyRows: string[][] = quotation.Items.map((item) => {
    const description = item.Description?.trim() || "—";

    if (showDiscountColumn) {
      return [
        item.ProductName,
        description,
        String(item.Quantity),
        formatCurrency(item.UnitPrice),
        item.Discount > 0 ? `${item.Discount}%` : "—",
        `${item.TaxRate ?? 0}%`,
        formatCurrency(item.Subtotal),
      ];
    }

    return [
      item.ProductName,
      description,
      String(item.Quantity),
      formatCurrency(item.UnitPrice),
      `${item.TaxRate ?? 0}%`,
      formatCurrency(item.Subtotal),
    ];
  });

  const emptyRowCount = Math.max(0, MIN_VISIBLE_ROWS - bodyRows.length);
  const colCount = headRow[0].length;
  for (let i = 0; i < emptyRowCount; i += 1) {
    bodyRows.push(Array.from({ length: colCount }, () => " "));
  }

  const columnStyles: Record<number, { cellWidth?: number; halign?: "left" | "center" | "right" }> =
    showDiscountColumn
      ? {
          0: { cellWidth: 34 },
          1: { cellWidth: 46 },
          2: { cellWidth: 13, halign: "center" },
          3: { cellWidth: 25, halign: "right" },
          4: { cellWidth: 14, halign: "center" },
          5: { cellWidth: 14, halign: "center" },
          6: { cellWidth: 28, halign: "right" },
        }
      : {
          0: { cellWidth: 38 },
          1: { cellWidth: 54 },
          2: { cellWidth: 14, halign: "center" },
          3: { cellWidth: 26, halign: "right" },
          4: { cellWidth: 14, halign: "center" },
          5: { cellWidth: 28, halign: "right" },
        };

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    head: headRow,
    body: bodyRows,
    theme: "grid",
    headStyles: {
      fillColor: DEEP_SLATE,
      textColor: WHITE,
      fontStyle: "bold",
      fontSize: 9,
      lineColor: WHITE,
      lineWidth: 0.7,
      cellPadding: { top: 3.5, bottom: 3.5, left: 3.5, right: 3.5 },
    },
    bodyStyles: {
      fillColor: SOFT_MIST,
      textColor: DEEP_SLATE,
      fontSize: 8.8,
      lineColor: WHITE,
      lineWidth: 0.7,
      cellPadding: { top: 3.5, bottom: 3.5, left: 3.5, right: 3.5 },
      minCellHeight: 9.5,
    },
    columnStyles,
  });

  const tableEndY = (doc.lastAutoTable?.finalY ?? cursorY + 45) + 8;

  // Totals block (right-aligned)
  const totalsLabelX = 128;
  doc.setTextColor(...MUTED_TEXT);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text("Subtotal", totalsLabelX, tableEndY);
  doc.text(formatCurrency(quotation.Subtotal), rightX, tableEndY, { align: "right" });

  const taxLabel = quotation.TaxRate > 0 ? `IVA (${quotation.TaxRate}%)` : "IVA";
  doc.text(taxLabel, totalsLabelX, tableEndY + 5.5);
  doc.text(formatCurrency(quotation.TaxAmount), rightX, tableEndY + 5.5, { align: "right" });

  doc.setDrawColor(...BORDER_SOFT);
  doc.setLineWidth(0.4);
  doc.line(totalsLabelX, tableEndY + 8.5, rightX, tableEndY + 8.5);

  doc.setTextColor(...DEEP_SLATE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("TOTAL", totalsLabelX, tableEndY + 14);
  doc.text(formatCurrency(quotation.Total), rightX, tableEndY + 14, { align: "right" });

  // Bottom contact footer parts (needed to anchor Conditions & Delivery cleanly above it)
  const footerParts = [
    businessInfo.phone,
    businessInfo.email,
    businessInfo.website || businessInfo.address,
  ]
    .map((entry) => entry?.trim())
    .filter(Boolean);

  // Conditions & Delivery two-column section anchored above bottom footer
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.8);

  let leftContentHeight = 0;
  if (quotation.PaymentTerms?.trim()) {
    leftContentHeight += measureWrappedTextBlockHeight(doc, quotation.PaymentTerms, 82);
  }
  if (quotation.Note?.trim()) {
    if (leftContentHeight > 0) {
      leftContentHeight += 1;
    }
    leftContentHeight += measureWrappedTextBlockHeight(doc, quotation.Note, 82);
  }
  if (leftContentHeight === 0) {
    leftContentHeight = 5.4;
  }

  let rightContentHeight = 0;
  if (quotation.WarrantyInfo?.trim()) {
    rightContentHeight += measureWrappedTextBlockHeight(doc, quotation.WarrantyInfo, 80) + 1.5;
  }
  rightContentHeight += 9.6;

  const termsBlockHeight = 6 + Math.max(leftContentHeight, rightContentHeight);
  const footerTopY = footerParts.length > 0 ? pageHeight - 22 : pageHeight - 14;
  const minTermsY = tableEndY + 22;
  const anchoredTermsY = footerTopY - termsBlockHeight - 10;

  let termsY: number;
  if (minTermsY + termsBlockHeight > footerTopY - 8) {
    doc.addPage();
    termsY = Math.max(24, anchoredTermsY);
  } else {
    termsY = Math.max(minTermsY, anchoredTermsY);
  }

  doc.setTextColor(...PRIMARY_TEAL);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Condiciones", marginX, termsY);
  doc.text("Entrega", 112, termsY);

  doc.setTextColor(...MUTED_TEXT);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.8);

  let leftBlockY = termsY + 6;
  if (quotation.PaymentTerms?.trim()) {
    leftBlockY = drawWrappedTextBlock(doc, quotation.PaymentTerms, marginX, leftBlockY, 82);
  }
  if (quotation.Note?.trim()) {
    drawWrappedTextBlock(doc, quotation.Note, marginX, leftBlockY + 1, 82);
  }
  if (!quotation.PaymentTerms?.trim() && !quotation.Note?.trim()) {
    doc.text("Precios sujetos a la vigencia indicada.", marginX, leftBlockY);
  }

  let rightBlockY = termsY + 6;
  if (quotation.WarrantyInfo?.trim()) {
    rightBlockY = drawWrappedTextBlock(doc, quotation.WarrantyInfo, 112, rightBlockY, 80);
    rightBlockY += 1.5;
  }
  doc.setTextColor(...DEEP_SLATE);
  doc.setFont("helvetica", "bold");
  doc.text("Vigencia", 112, rightBlockY);
  doc.setTextColor(...MUTED_TEXT);
  doc.setFont("helvetica", "normal");
  doc.text(`Válida hasta el ${formatDate(quotation.ValidUntil)}`, 112, rightBlockY + 4.8);

  // Bottom contact footer banner
  if (footerParts.length > 0) {
    const barY = pageHeight - 22;
    doc.setFillColor(...PRIMARY_TEAL);
    doc.rect(12, barY, pageWidth - 24, 12, "F");

    doc.setTextColor(...WHITE);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.8);
    doc.text(footerParts.join("    •    "), pageWidth / 2, barY + 7.4, { align: "center" });
  }

  doc.save(`${quotation.Number}.pdf`);
}
