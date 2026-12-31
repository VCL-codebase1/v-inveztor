// Illustrative terms from the design. These are never sent to the API.
export const sampleFx = 1550;

export function previewPayout(value: number, usd: boolean) {
  const kobo = Math.round(value * 100) * (usd ? sampleFx : 1);
  const advance = Math.round(kobo * 0.8);
  const fee = Math.round(advance * 0.01075);
  const discount = Math.round(advance * 0.0285);
  return {
    amount: kobo / 100,
    financed: advance / 100,
    fee: fee / 100,
    discount: discount / 100,
    net: (advance - fee - discount) / 100,
  };
}

export function splitPreview(total: number, parts: number) {
  const kobo = Math.round(total * 100);
  return Array.from(
    { length: parts },
    (_, i) => (Math.floor(kobo / parts) + (i < kobo % parts ? 1 : 0)) / 100,
  );
}
