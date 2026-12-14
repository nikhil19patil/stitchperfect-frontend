import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import dayjs from 'dayjs';
import { STUDIO } from '../billConfig';
import type { Bill } from '../api/bills';
import { maskMobile } from './phone';

export const PRIMARY: [number, number, number] = [0, 121, 107]; // teal #009688
export const FONT = 'Hind'; // embedded Unicode font (supports the ₹ glyph)

// jsPDF needs to be told the format; a boutique logo may be PNG, JPEG or WebP.
export function imageFormat(dataUrl: string): 'PNG' | 'JPEG' | 'WEBP' {
  const mime = dataUrl.slice(5, dataUrl.indexOf(';')).toLowerCase();
  if (mime.includes('jpeg') || mime.includes('jpg')) return 'JPEG';
  if (mime.includes('webp')) return 'WEBP';
  return 'PNG';
}

export async function loadImageDataUrl(src: string): Promise<{ dataUrl: string; w: number; h: number } | null> {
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
export async function registerFont(doc: jsPDF): Promise<boolean> {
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

export const rupee = (n: number) =>
  `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

interface BillPdfMeta {
  customerName: string;
  customerMobile?: string;
  orderDate?: string | null;
  dueDate?: string | null;
  /** This boutique's own logo. When absent, its name is drawn in the logo's place. */
  logoUrl?: string | null;
  /** The boutique this bill belongs to; used for branding. */
  boutiqueName?: string | null;
  /** Instagram handle (without @); the footer is omitted when absent. */
  instagramHandle?: string | null;
  /** This boutique's address (may be multi-line); header line omitted when absent. */
  address?: string | null;
  /** This boutique's contact number; header line omitted when absent. */
  contactNumber?: string | null;
}

/**
 * The right-aligned header lines for a boutique: its address (split into lines) followed by
 * its phone. Each boutique sets its own in admin; when neither is set the block is blank
 * (no hard-coded fallback — a bill must never show another boutique's address).
 */
export function boutiqueContactLines(meta: { address?: string | null; contactNumber?: string | null }): string[] {
  const lines: string[] = [];
  if (meta.address?.trim()) {
    lines.push(...meta.address.split(/\r?\n/).map((l) => l.trim()).filter(Boolean));
  }
  if (meta.contactNumber?.trim()) {
    lines.push(`Phone: ${meta.contactNumber.trim()}`);
  }
  return lines;
}

export async function generateBillPdf(bill: Bill, meta: BillPdfMeta): Promise<Blob> {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const hasFont = await registerFont(doc);
  const font = hasFont ? FONT : 'helvetica';
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 40;
  let y = 40;

  // ---- Header: logo (left) + contact/address (right) ----
  // A boutique that has not uploaded a logo gets its name drawn in the logo's place,
  // so the bill is always branded as that boutique.
  const brandName = meta.boutiqueName?.trim() || STUDIO.name;
  const logo = meta.logoUrl ? await loadImageDataUrl(meta.logoUrl) : null;
  const logoH = 56;

  if (logo) {
    const logoW = Math.min(120, (logo.w / logo.h) * logoH);
    doc.addImage(logo.dataUrl, imageFormat(logo.dataUrl), margin, y, logoW, logoH);
  } else {
    // No logo: the name fills that space instead, wrapped so long names do not
    // collide with the contact block on the right.
    doc.setTextColor(...PRIMARY);
    doc.setFont(font, 'bold');
    doc.setFontSize(22);
    const lines: string[] = doc.splitTextToSize(brandName, pageW / 2 - margin);
    lines.slice(0, 2).forEach((line, i) => doc.text(line, margin, y + 22 + i * 24));
  }

  doc.setTextColor(...PRIMARY);
  doc.setFont(font, 'bold');
  doc.setFontSize(16);
  // With a logo the name sits underneath it; without one it is already the header.
  if (logo) doc.text(brandName, margin, y + logoH + 16);

  doc.setTextColor(80);
  doc.setFont(font, 'normal');
  doc.setFontSize(9);
  // Bottom-align the contact block with the studio name baseline on the left.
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
      it.name,
      it.remark ?? '',
      rupee(it.price),
    ]),
    foot: [['', 'Total', '', rupee(bill.totalAmount)]],
    theme: 'grid',
    headStyles: { fillColor: PRIMARY, textColor: 255, fontStyle: 'bold' },
    footStyles: { fillColor: [240, 240, 240], textColor: 20, fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 28, halign: 'center' },
      // Widened to match the Android bill; autoTable wraps rather than overflowing, so a
      // long garment name gains a second line here instead of running into Comment.
      1: { halign: 'left', cellWidth: 165 },
      2: { halign: 'left' },
      3: { halign: 'right', cellWidth: 100 },
    },
    margin: { left: margin, right: margin },
    styles: { font, fontSize: 10, cellPadding: 6 },
  });

  // ---- Footer: Instagram follow (centered, clickable) ----
  const afterTableY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  drawInstagramFollow(doc, pageW, afterTableY + 30, font, meta.instagramHandle);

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

// "Follow us on [Instagram glyph] @handle" — centered, clickable link.
// Draws nothing when the boutique has no Instagram handle, so the footer is omitted
// rather than falling back to a default account.
export function drawInstagramFollow(
  doc: jsPDF,
  pageW: number,
  y: number,
  font: string,
  instagramHandle?: string | null,
) {
  const clean = instagramHandle?.trim().replace(/^@+/, '').trim();
  if (!clean) return;
  const url = `https://www.instagram.com/${clean}`;

  doc.setFont(font, 'normal');
  doc.setFontSize(10);
  const lead = 'Follow us on ';
  const handle = `@${clean}`;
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

// Save the PDF to the device. Used on its own for customers viewing their own bill —
// they have nobody to send it to, they just want a copy.
export function downloadBillPdf(blob: Blob, bill: Bill) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Bill-${bill.billNumber}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/**
 * Can this browser hand a PDF to another app?
 *
 * Only the Web Share API can attach a real file — a wa.me link carries text and nothing
 * else, which is why sending the bill "via WhatsApp" used to open a tab and deliver a
 * note with no PDF on it. Where sharing files isn't supported (most desktop browsers),
 * we offer Download instead of pretending.
 *
 * Probed with a throwaway file because canShare() inspects the actual payload.
 */
export function canShareFiles(): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.canShare !== 'function') return false;
  try {
    const probe = new File([new Blob(['1'], { type: 'application/pdf' })], 'probe.pdf', {
      type: 'application/pdf',
    });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

/**
 * Hand the bill to the OS share sheet, which attaches the real PDF and lets the sender
 * pick WhatsApp — or any other app — and the contact.
 *
 * Returns false if the sheet couldn't open, so the caller can save the file instead.
 * A share the user dismissed returns true: they chose not to send it, and downloading
 * a file they just cancelled would be the wrong thing to do.
 */
export async function shareBillPdf(blob: Blob, bill: Bill, boutiqueName?: string | null): Promise<boolean> {
  const file = new File([blob], `Bill-${bill.billNumber}.pdf`, { type: 'application/pdf' });
  if (!canShareFiles()) return false;

  try {
    await navigator.share({
      files: [file],
      title: `Bill #${bill.billNumber}`,
      text: `Bill #${bill.billNumber}${boutiqueName ? ` — ${boutiqueName}` : ''}`,
    });
    return true;
  } catch (err) {
    return (err as DOMException)?.name === 'AbortError';
  }
}
