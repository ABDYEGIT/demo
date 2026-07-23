const TRY_FMT = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 2 });
const EUR_FMT = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "EUR", maximumFractionDigits: 2 });
const NUM_FMT = new Intl.NumberFormat("tr-TR");
const DATE_FMT = new Intl.DateTimeFormat("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric" });
const DATETIME_FMT = new Intl.DateTimeFormat("tr-TR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatMoney(value: number, currency: string): string {
  return currency === "EUR" ? EUR_FMT.format(value) : TRY_FMT.format(value);
}

export function formatNumber(value: number): string {
  return NUM_FMT.format(value);
}

export function formatDate(value: Date | string): string {
  return DATE_FMT.format(new Date(value));
}

export function formatDateTime(value: Date | string): string {
  return DATETIME_FMT.format(new Date(value));
}

export function formatPercent(ratio: number, digits = 1): string {
  return `%${new Intl.NumberFormat("tr-TR", { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(ratio * 100)}`;
}

export function formatMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h > 0 ? `${h} sa ${m} dk` : `${m} dk`;
}
