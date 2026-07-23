export const ORDER_STATUSES = ["beklemede", "uretimde", "kalitede", "sevkeHazir", "sevkEdildi"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  beklemede: "Beklemede",
  uretimde: "Üretimde",
  kalitede: "Kalitede",
  sevkeHazir: "Sevke Hazır",
  sevkEdildi: "Sevk Edildi",
};

export const REASON_CATEGORY_LABELS: Record<string, string> = {
  ariza: "Arıza",
  kalipDegisimi: "Kalıp Değişimi",
  malzemeBekleme: "Malzeme Bekleme",
  operatorYok: "Operatör Yok",
  planliBakim: "Planlı Bakım",
  diger: "Diğer",
};

export const DOC_TYPE_LABELS: Record<string, string> = {
  sertifika: "Sertifika",
  prosedur: "Prosedür",
  talimat: "Talimat",
};
