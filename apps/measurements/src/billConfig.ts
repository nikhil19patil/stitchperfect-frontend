// Default branding shown on a PDF when the boutique hasn't set its own.
// Address/phone are NOT here any more — they come per-boutique from its settings
// (see boutiqueContactLines in billPdf.ts); an unset boutique simply prints a blank
// header block rather than some other boutique's address.
export const STUDIO = {
  name: 'Stitch Perfect',
  logo: '/app_logo.png',
};
