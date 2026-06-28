// Normalizes a stored mobile number to a WhatsApp-compatible international format.
// wa.me requires the full number with country code and no leading zero.
// Mirrors the Android app's normalizeWhatsAppNumber logic.
//   "9876543210"    -> "919876543210"  (10-digit Indian, add 91)
//   "09876543210"   -> "919876543210"  (leading 0 -> strip, add 91)
//   "+919876543210" -> "919876543210"  (already has code)
//   "919876543210"  -> "919876543210"
export function normalizeWhatsAppNumber(mobile: string): string {
  const digits = (mobile || '').replace(/[^0-9]/g, '');
  if (digits.startsWith('91') && digits.length === 12) return digits;
  if (digits.startsWith('0') && digits.length === 11) return `91${digits.substring(1)}`;
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function openWhatsApp(mobile: string, text?: string) {
  const number = normalizeWhatsAppNumber(mobile);
  const base = number ? `https://wa.me/${number}` : 'https://wa.me/';
  const url = text ? `${base}?text=${encodeURIComponent(text)}` : base;
  window.open(url, '_blank');
}
