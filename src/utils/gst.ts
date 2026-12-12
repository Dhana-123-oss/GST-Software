// Client-side mirror of GstRules.Calculate (backend/KirubaGST.Domain/GstRules.cs).
// The server stays authoritative; this only previews tax while a row is being typed.
export const GST_RATES = [0, 0.1, 0.25, 1.5, 3, 5, 12, 18, 28];

const round2 = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;

export interface TaxPreview {
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
}

export function previewTax(taxable: number, rate: number, supply: 'Intra' | 'Inter'): TaxPreview {
  const t = round2(taxable || 0);
  if (supply === 'Intra') {
    const half = round2((t * rate) / 200);
    return { cgst: half, sgst: half, igst: 0, total: round2(t + 2 * half) };
  }
  const igst = round2((t * rate) / 100);
  return { cgst: 0, sgst: 0, igst, total: round2(t + igst) };
}
