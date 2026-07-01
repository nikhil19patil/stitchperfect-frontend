import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import dayjs from 'dayjs';
import { STUDIO } from '../billConfig';
import type { Bill } from '../api/bills';
import { maskMobile } from './phone';

const PRIMARY: [number, number, number] = [0, 121, 107]; // teal #009688
const FONT = 'Hind'; // embedded Unicode font (supports the ₹ glyph)

async function loadImageDataUrl(src: string): Promise<{ dataUrl: string; w: number; h: number } | null> {
  try {
    const res = await fetch(src);
    const blob = await res.blob();
    const dataUrl: string = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    const dims = await new Promise<{ w: number; h: number }>((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
      img.onerror = () => resolve({ w: 1, h: 1 });
      img.src = dataUrl;
    });
    return { dataUrl, w: dims.w, h: dims.h };
  } catch {
    return null;
  }
}

async function fetchFontBase64(src: string): Promise<string> {
  const res = await fetch(src);
  const buf = new Uint8Array(await res.arrayBuffer());
  let binary = '';
  for (let i = 0; i < buf.length; i++) binary += String.fromCharCode(buf[i]);
  return btoa(binary);
}

// Register the Unicode font so the rupee symbol renders. Falls back silently to
// helvetica if the font can't be loaded (rupee would then be missing, but the
// document still generates).
async function registerFont(doc: jsPDF): Promise<boolean> {
  try {
    const [reg, bold] = await Promise.all([
      fetchFontBase64('/fonts/Hind-Regular.ttf'),
      fetchFontBase64('/fonts/Hind-Bold.ttf'),
    ]);
    doc.addFileToVFS('Hind-Regular.ttf', reg);
    doc.addFont('Hind-Regular.ttf', FONT, 'normal');
    doc.addFileToVFS('Hind-Bold.ttf', bold);
    doc.addFont('Hind-Bold.ttf', FONT, 'bold');
    return true;
  } catch {
    return false;
  }
}

const rupee = (n: number) =>
  `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

interface BillPdfMeta {
  customerName: string;
  customerMobile?: string;
  orderDate?: string | null;
  dueDate?: string | null;
}

export async function generateBillPdf(bill: Bill, meta: BillPdfMeta): Promise<Blob> {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const hasFont = await registerFont(doc);
  const font = hasFont ? FONT : 'helvetica';
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 40;
  let y = 40;

  // ---- Header: logo (left) + contact/address (right) ----
  const logo = await loadImageDataUrl(STUDIO.logo);
  const logoH = 56;
  if (logo) {
    const logoW = Math.min(120, (logo.w / logo.h) * logoH);
    doc.addImage(logo.dataUrl, 'PNG', margin, y, logoW, logoH);
  }
  doc.setTextColor(...PRIMARY);
  doc.setFont(font, 'bold');
  doc.setFontSize(16);
  doc.text(STUDIO.name, margin, y + logoH + 16);

  doc.setTextColor(80);
  doc.setFont(font, 'normal');
  doc.setFontSize(9);
  // Bottom-align the contact block with the studio name baseline on the left.
  const lineGap = 12;
  const lastBaseline = y + logoH + 16;
  const n = STUDIO.contactLines.length;
  STUDIO.contactLines.forEach((line, i) => {
    doc.text(line, pageW - margin, lastBaseline - (n - 1 - i) * lineGap, { align: 'right' });
  });

  y += logoH + 30;
  doc.setDrawColor(...PRIMARY);
  doc.setLineWidth(1);
  doc.line(margin, y, pageW - margin, y);
  y += 20;

  // ---- Bill + customer info ----
  doc.setTextColor(30);
  doc.setFont(font, 'bold');
  doc.setFontSize(13);
  doc.text(`Bill #${bill.billNumber}`, margin, y);
  doc.setFont(font, 'normal');
  doc.setFontSize(10);
  doc.text(`Date: ${dayjs(bill.createdAt).format('DD MMM YYYY')}`, pageW - margin, y, { align: 'right' });
  y += 18;

  doc.setFontSize(10);
  doc.setTextColor(60);
  doc.text(`Billing to: ${meta.customerName}`, margin, y);
  if (meta.customerMobile) {
    doc.text(`Mobile: ${maskMobile(meta.customerMobile)}`, pageW - margin, y, { align: 'right' });
  }
  y += 16;

  // ---- Items table (all amounts right-aligned) ----
  autoTable(doc, {
    startY: y,
    head: [['#', 'Item', 'Comment', 'Amount']],
    body: bill.items.map((it, idx) => [
      String(idx + 1),
      it.orderTypeName ?? 'Item',
      it.remark ?? '',
      rupee(it.price),
    ]),
    foot: [['', 'Total', '', rupee(bill.totalAmount)]],
    theme: 'grid',
    headStyles: { fillColor: PRIMARY, textColor: 255, fontStyle: 'bold' },
    footStyles: { fillColor: [240, 240, 240], textColor: 20, fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 28, halign: 'center' },
      1: { halign: 'left', cellWidth: 130 },
      2: { halign: 'left' },
      3: { halign: 'right', cellWidth: 100 },
    },
    margin: { left: margin, right: margin },
    styles: { font, fontSize: 10, cellPadding: 6 },
  });

  // ---- Footer: Instagram follow (centered, clickable) ----
  const afterTableY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  drawInstagramFollow(doc, pageW, afterTableY + 30, font);

  return doc.output('blob');
}

// A more realistic Instagram glyph: filled rounded square with a white camera
// outline, lens and flash dot.
function drawInstagramGlyph(doc: jsPDF, x: number, y: number, s: number) {
  // Background rounded square (Instagram magenta/purple)
  doc.setFillColor(214, 41, 118); // #D62976
  doc.roundedRect(x, y, s, s, s * 0.3, s * 0.3, 'F');

  // White camera body (inset rounded square outline)
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(s * 0.075);
  const inset = s * 0.17;
  doc.roundedRect(x + inset, y + inset, s - 2 * inset, s - 2 * inset, s * 0.2, s * 0.2, 'S');

  // White lens
  doc.circle(x + s / 2, y + s / 2, s * 0.19, 'S');

  // White flash dot (top-right)
  doc.setFillColor(255, 255, 255);
  doc.circle(x + s * 0.73, y + s * 0.27, s * 0.055, 'F');
}

// "Follow us on [Instagram glyph] @nupurdesignerstudio" — centered, clickable link.
function drawInstagramFollow(doc: jsPDF, pageW: number, y: number, font: string) {
  const url = 'https://www.instagram.com/nupurdesignerstudio';

  doc.setFont(font, 'normal');
  doc.setFontSize(10);
  const lead = 'Follow us on ';
  const handle = '@nupurdesignerstudio';
  const leadW = doc.getTextWidth(lead);
  const handleW = doc.getTextWidth(handle);
  const s = 14;
  const gapAfterIcon = 6;
  const total = leadW + s + gapAfterIcon + handleW;
  const startX = (pageW - total) / 2;

  doc.setTextColor(60);
  doc.text(lead, startX, y);

  const iconX = startX + leadW;
  const iconY = y - s + 2;
  drawInstagramGlyph(doc, iconX, iconY, s);

  doc.setTextColor(214, 41, 118);
  const handleX = iconX + s + gapAfterIcon;
  doc.text(handle, handleX, y);

  // Whole row clickable
  doc.link(startX, y - s, total, s + 4, { url });
}

// Share the PDF via the Web Share API (file) when available; otherwise download
// it and open the customer's WhatsApp chat with a note.
export async function shareBillPdf(blob: Blob, bill: Bill, customerMobile: string | undefined) {
  const fileName = `Bill-${bill.billNumber}.pdf`;
  const file = new File([blob], fileName, { type: 'application/pdf' });

  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
  if (nav.canShare && nav.canShare({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: `Bill #${bill.billNumber}`,
        text: `Bill #${bill.billNumber} — Nupur Designer Studio`,
      });
      return;
    } catch {
      // user cancelled or share failed → fall through to download
    }
  }

  // Fallback: download the PDF, then open WhatsApp chat with a text note.
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);

  const digits = (customerMobile ?? '').replace(/[^0-9]/g, '');
  const num = digits.length === 10 ? `91${digits}` : digits.replace(/^0+/, '');
  const text = encodeURIComponent(`Hello, please find your bill #${bill.billNumber} from Nupur Designer Studio (attached).`);
  window.open(num ? `https://wa.me/${num}?text=${text}` : `https://wa.me/?text=${text}`, '_blank');
}
