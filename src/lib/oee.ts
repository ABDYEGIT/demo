/**
 * OEE hesabı — veri modeline göre:
 *  - planlananAdet: vardiyanın tamamında (480 dk) ideal hızda üretilebilecek adet
 *  - kullanılabilirlik (A) = (planlı süre - duruş) / planlı süre
 *  - performans (P) = üretilen / (planlanan × A)  → çalışılan sürede ideal hıza oranı
 *  - kalite (Q) = (üretilen - hatalı) / üretilen
 *  - OEE = A × P × Q
 */

export const SHIFT_MINUTES = 480;

export interface OeeInput {
  plannedMinutes: number; // vardiya sayısı × 480
  downtimeMinutes: number;
  planlananAdet: number;
  uretilenAdet: number;
  hataliAdet: number;
}

export interface OeeResult {
  availability: number;
  performance: number;
  quality: number;
  oee: number;
}

export function computeOee(input: OeeInput): OeeResult {
  const availability =
    input.plannedMinutes > 0 ? Math.max(0, input.plannedMinutes - input.downtimeMinutes) / input.plannedMinutes : 0;
  const idealDuringRun = input.planlananAdet * availability;
  const performance = idealDuringRun > 0 ? Math.min(1, input.uretilenAdet / idealDuringRun) : 0;
  const quality = input.uretilenAdet > 0 ? (input.uretilenAdet - input.hataliAdet) / input.uretilenAdet : 0;
  return { availability, performance, quality, oee: availability * performance * quality };
}

/** Bir DowntimeEvent'in verilen aralıkla kesişen süresini dakika cinsinden döndürür. */
export function overlapMinutes(
  eventStart: Date,
  eventEnd: Date | null,
  rangeStart: Date,
  rangeEnd: Date
): number {
  const end = eventEnd ?? new Date();
  const s = Math.max(eventStart.getTime(), rangeStart.getTime());
  const e = Math.min(end.getTime(), rangeEnd.getTime());
  return Math.max(0, (e - s) / 60000);
}
