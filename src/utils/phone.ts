// Masks a mobile number for at-a-glance privacy on lists.
// Masks the 3rd, 4th, 7th and 8th digits (counting digits only), e.g.
//   "9876543210" -> "98XX54XX10"
const MASK_POSITIONS = new Set([3, 4, 7, 8]);

export function maskMobile(mobile: string | null | undefined): string {
  if (!mobile) return '';
  let digitIndex = 0;
  return mobile
    .split('')
    .map((ch) => {
      if (ch >= '0' && ch <= '9') {
        digitIndex += 1;
        return MASK_POSITIONS.has(digitIndex) ? 'X' : ch;
      }
      return ch;
    })
    .join('');
}
