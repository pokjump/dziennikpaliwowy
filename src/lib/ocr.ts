export interface ReceiptScanResult {
  liters: number | null;
  totalCost: number | null;
}

export function parseReceiptText(text: string): ReceiptScanResult {
  let foundLiters: number | null = null;
  let foundCost: number | null = null;

  const literRegexes = [
    /(\d+[.,]\d{2})\s*(?:l|litr|dm3)/i,
    /ilo(?:ś|s)ć(?:\s*)(?:[:*]?)\s*(\d+[.,]\d{2})/i,
    /ilo(?:ś|s)c(?:\s*)(?:[:*]?)\s*(\d+[.,]\d{2})/i,
  ];

  for (const regex of literRegexes) {
    const match = text.match(regex);
    if (match && match[1]) {
      const val = parseFloat(match[1].replace(",", "."));
      if (!isNaN(val) && val > 0 && val < 200) {
        foundLiters = val;
        break;
      }
    }
  }

  const costRegexes = [
    /(?:suma|razem|do zapłaty|zapłacono)[^\d]*(\d+[.,]\d{2})/i,
    /(\d+[.,]\d{2})\s*pt[uv]/i,
    /kwota[^\d]*(\d+[.,]\d{2})/i,
  ];

  const allMoneyValues: number[] = [];
  const moneyRegex = /\b(\d+[.,]\d{2})\b/g;
  let m: RegExpExecArray | null;
  while ((m = moneyRegex.exec(text)) !== null) {
    const val = parseFloat(m[1].replace(",", "."));
    if (val > 10 && val < 1000) {
      allMoneyValues.push(val);
    }
  }

  for (const regex of costRegexes) {
    const match = text.match(regex);
    if (match && match[1]) {
      const val = parseFloat(match[1].replace(",", "."));
      if (!isNaN(val) && val > 0 && val < 1000) {
        foundCost = val;
        break;
      }
    }
  }

  if (!foundCost && allMoneyValues.length > 0) {
    foundCost = Math.max(...allMoneyValues);
  }

  return { liters: foundLiters, totalCost: foundCost };
}
