import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import dayjs from 'dayjs';
import { STUDIO } from '../billConfig';
import type { OrderDetails } from '../api/orders';
import { maskMobile } from './phone';
import {
  FONT, PRIMARY, boutiqueContactLines, drawInstagramFollow, imageFormat, loadImageDataUrl, registerFont, rupee,
} from './billPdf';

/**
 * The order receipt — the acknowledgement a customer gets when they hand work in.
 *
 * Distinct from the bill: it records what was RECEIVED and what will be stitched, with
 * an ESTIMATE, before any work is done. The bill comes later with the amount actually
 * charged. Branding, fonts and footer are shared with the bill so the two read as one
 * set of documents.
 */

interface ReceiptMeta {
  /** This boutique's own logo. When absent, its name is drawn in the logo's place. */
  logoUrl?: string | null;
  boutiqueName?: string | null;
  /** Instagram handle (without @); the footer is omitted when absent. */
  instagramHandle?: string | null;
  /** This boutique's address (may be multi-line); header line omitted when absent. */
  address?: string | null;
  /** This boutique's contact number; header line omitted when absent. */
  contactNumber?: string | null;
  /** Reference photos are only included when the caller passes them. */
  includeImages?: boolean;
}

const THUMB = 68;
const THUMB_GAP = 8;
/**
 * Photos arrive from a phone camera at ~4032x3024 (12 MP, several MB each) but print at
 * 68pt — under an inch. jsPDF embeds whatever it is handed, so the originals produced a
 * multi-megabyte receipt. 320px is still ~300 DPI at the printed size.
 */
const PHOTO_MAX_PX = 320;

/** Re-encode an image down to [PHOTO_MAX_PX] on its longest side, as JPEG. */
async function shrinkToThumbnail(
  src: { dataUrl: string; w: number; h: number },
): Promise<{ dataUrl: string; w: number; h: number }> {
  const longest = Math.max(src.w, src.h);
  if (longest <= PHOTO_MAX_PX) return src;

  const scale = PHOTO_MAX_PX / longest;
  const w = Math.max(1, Math.round(src.w * scale));
  const h = Math.max(1, Math.round(src.h * scale));

  const bitmap = await new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src.dataUrl;
  });
  if (!bitmap) return src;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return src;
  // White ground: JPEG has no alpha, and a transparent PNG would otherwise go black.
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  return { dataUrl: canvas.toDataURL('image/jpeg', 0.8), w, h };
}

export async function generateReceiptPdf(order: OrderDetails, meta: ReceiptMeta): Promise<Blob> {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const hasFont = await registerFont(doc);
  const font = hasFont ? FONT : 'helvetica';
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 40;
  let y = 40;

  /** Start a new page when the next block would not fit. */
  const ensure = (needed: number) => {
    if (y + needed <= pageH - margin) return;
    doc.addPage();
    y = margin;
  };

  // ---- Header: logo (left) + contact block (right) — identical to the bill ----
  const brandName = meta.boutiqueName?.trim() || STUDIO.name;
  const logo = meta.logoUrl ? await loadImageDataUrl(meta.logoUrl) : null;
  const logoH = 56;

  if (logo) {
    const logoW = Math.min(120, (logo.w / logo.h) * logoH);
    doc.addImage(logo.dataUrl, imageFormat(logo.dataUrl), margin, y, logoW, logoH);
  } else {
    doc.setTextColor(...PRIMARY);
    doc.setFont(font, 'bold');
    doc.setFontSize(22);
    const lines: string[] = doc.splitTextToSize(brandName, pageW / 2 - margin);
    lines.slice(0, 2).forEach((line, i) => doc.text(line, margin, y + 22 + i * 24));
  }

  doc.setTextColor(...PRIMARY);
  doc.setFont(font, 'bold');
  doc.setFontSize(16);
  if (logo) doc.text(brandName, margin, y + logoH + 16);

  doc.setTextColor(80);
  doc.setFont(font, 'normal');
  doc.setFontSize(9);
  const lineGap = 12;
  const lastBaseline = y + logoH + 16;
  const contactLines = boutiqueContactLines(meta);
  const n = contactLines.length;
  contactLines.forEach((line, i) => {
    doc.text(line, pageW - margin, lastBaseline - (n - 1 - i) * lineGap, { align: 'right' });
  });

  y += logoH + 30;
  doc.setDrawColor(...PRIMARY);
  doc.setLineWidth(1);
  doc.line(margin, y, pageW - margin, y);
  y += 20;

  // ---- What this document is, and which order it belongs to ----
  doc.setTextColor(30);
  doc.setFont(font, 'bold');
  doc.setFontSize(13);
  // Falls back to the date when an order predates order numbers.
  const heading = order.orderNumber != null ? `Order Receipt #${order.orderNumber}` : 'Order Receipt';
  doc.text(heading, margin, y);
  doc.setFont(font, 'normal');
  doc.setFontSize(10);
  doc.text(
    `Date: ${order.orderDate ? dayjs(order.orderDate).format('DD MMM YYYY') : '—'}`,
    pageW - margin, y, { align: 'right' },
  );
  y += 18;

  doc.setFontSize(10);
  doc.setTextColor(60);
  doc.text(`Received from: ${order.customerName}`, margin, y);
  if (order.customerMobile) {
    doc.text(`Mobile: ${maskMobile(order.customerMobile)}`, pageW - margin, y, { align: 'right' });
  }
  y += 16;

  if (order.dueDate) {
    doc.text(`Expected delivery: ${dayjs(order.dueDate).format('DD MMM YYYY')}`, margin, y);
    y += 16;
  }

  // ---- Garments received ----
  // The per-garment note is what staff already use to record the cloth handed over,
  // so it is printed as-is under "Details".
  autoTable(doc, {
    startY: y,
    head: [['#', 'Garment', 'Details']],
    // Garment is the order type; Details is the nickname identifying this particular
    // piece. The internal note is deliberately left off — it is working detail for the
    // boutique, not something the customer needs on their receipt.
    body: order.orderItems.map((it, idx) => [
      String(idx + 1),
      it.orderType?.name ?? 'Item',
      it.nickname ?? '',
    ]),
    theme: 'grid',
    headStyles: { fillColor: PRIMARY, textColor: 255, fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 28, halign: 'center' },
      1: { halign: 'left', cellWidth: 165 },
      2: { halign: 'left' },
    },
    margin: { left: margin, right: margin },
    styles: { font, fontSize: 10, cellPadding: 6 },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;

  // ---- Estimate ----
  ensure(46);
  doc.setFillColor(240, 240, 240);
  doc.rect(margin, y, pageW - 2 * margin, 28, 'F');
  doc.setTextColor(20);
  doc.setFont(font, 'bold');
  doc.setFontSize(11);
  doc.text('Estimated cost', margin + 8, y + 19);
  doc.text(rupee(order.estimatedCost), pageW - margin - 8, y + 19, { align: 'right' });
  y += 28;

  doc.setFont(font, 'normal');
  doc.setFontSize(8);
  doc.setTextColor(120);
  doc.text(
    'This is an estimate for the work described above, not a bill. The final amount is confirmed on delivery.',
    margin, y + 12,
  );
  y += 26;

  // ---- Reference photos ----
  // Loaded in parallel; any that fail (an expired storage URL, say) are simply skipped
  // rather than failing the whole receipt.
  if (meta.includeImages !== false) {
    const withImages = order.orderItems.filter((it) => (it.images?.length ?? 0) > 0);
    if (withImages.length > 0) {
      ensure(30);
      doc.setFont(font, 'bold');
      doc.setFontSize(11);
      doc.setTextColor(30);
      doc.text('Reference photos', margin, y + 12);
      y += 24;

      for (const item of withImages) {
        const fetched = (
          await Promise.all((item.images ?? []).map((img) => loadImageDataUrl(img.imageUrl)))
        ).filter((img): img is NonNullable<typeof img> => img !== null);
        const loaded = await Promise.all(fetched.map(shrinkToThumbnail));
        if (loaded.length === 0) continue;

        ensure(16 + THUMB);
        doc.setFont(font, 'normal');
        doc.setFontSize(9);
        doc.setTextColor(90);
        doc.text(item.orderType?.name ?? 'Item', margin, y + 9);
        y += 14;

        let x = margin;
        for (const img of loaded) {
          if (x + THUMB > pageW - margin) {
            x = margin;
            y += THUMB + THUMB_GAP;
            ensure(THUMB);
          }
          // Fitted inside a square box so portrait and landscape photos line up.
          const scale = Math.min(THUMB / img.w, THUMB / img.h);
          const w = img.w * scale;
          const h = img.h * scale;
          doc.addImage(img.dataUrl, imageFormat(img.dataUrl), x + (THUMB - w) / 2, y + (THUMB - h) / 2, w, h);
          doc.setDrawColor(225);
          doc.setLineWidth(0.5);
          doc.rect(x, y, THUMB, THUMB, 'S');
          x += THUMB + THUMB_GAP;
        }
        y += THUMB + 14;
      }
    }
  }

  // ---- Footer ----
  ensure(60);
  doc.setFont(font, 'normal');
  doc.setFontSize(8);
  doc.setTextColor(120);
  doc.text('Please bring this receipt when collecting your order.', margin, y + 10);
  y += 24;

  drawInstagramFollow(doc, pageW, Math.min(y + 16, pageH - margin - 10), font, meta.instagramHandle);

  return doc.output('blob');
}

/** Save the receipt to the device. */
export function downloadReceiptPdf(blob: Blob, order: OrderDetails) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Receipt-${order.orderNumber ?? order.uid.slice(0, 8)}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/**
 * Hand the receipt to the OS share sheet so it can be sent with the file attached.
 * Returns false when the browser cannot share files, so the caller saves it instead.
 * A share the user dismissed returns true — they chose not to send it.
 */
export async function shareReceiptPdf(blob: Blob, order: OrderDetails, boutiqueName?: string | null): Promise<boolean> {
  const file = new File([blob], `Receipt-${order.orderNumber ?? order.uid.slice(0, 8)}.pdf`, {
    type: 'application/pdf',
  });
  if (typeof navigator.canShare !== 'function' || !navigator.canShare({ files: [file] })) return false;
  try {
    await navigator.share({
      files: [file],
      title: `Order Receipt${order.orderNumber != null ? ` #${order.orderNumber}` : ''}`,
      text: `Your order receipt${boutiqueName ? ` — ${boutiqueName}` : ''}`,
    });
    return true;
  } catch (err) {
    return (err as DOMException)?.name === 'AbortError';
  }
}
