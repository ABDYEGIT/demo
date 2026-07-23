/** Sipariş Portali sözlüğü — müşteri kaydındaki dile göre tr/en/de. */

export type PortalLang = "tr" | "en" | "de";

const dict = {
  tr: {
    portalTitle: "Sipariş Portali",
    welcome: "Hoş geldiniz",
    yourOrders: "Siparişleriniz",
    orderNo: "Sipariş No",
    orderDate: "Sipariş Tarihi",
    dueDate: "Termin Tarihi",
    status: "Durum",
    amount: "Tutar",
    overdue: "GECİKMİŞ",
    detail: "Detay",
    close: "Kapat",
    lines: "Sipariş Kalemleri",
    product: "Ürün",
    quantity: "Miktar",
    unitPrice: "Birim Fiyat",
    lineTotal: "Ara Toplam",
    noOrders: "Henüz siparişiniz bulunmuyor.",
    poweredBy: "FabrikaPanel altyapısı ile sunulmaktadır",
    statuses: {
      beklemede: "Beklemede",
      uretimde: "Üretimde",
      kalitede: "Kalite Kontrolde",
      sevkeHazir: "Sevke Hazır",
      sevkEdildi: "Sevk Edildi",
    } as Record<string, string>,
  },
  en: {
    portalTitle: "Order Portal",
    welcome: "Welcome",
    yourOrders: "Your Orders",
    orderNo: "Order No",
    orderDate: "Order Date",
    dueDate: "Due Date",
    status: "Status",
    amount: "Amount",
    overdue: "OVERDUE",
    detail: "Details",
    close: "Close",
    lines: "Order Lines",
    product: "Product",
    quantity: "Quantity",
    unitPrice: "Unit Price",
    lineTotal: "Subtotal",
    noOrders: "You have no orders yet.",
    poweredBy: "Powered by FabrikaPanel",
    statuses: {
      beklemede: "Pending",
      uretimde: "In Production",
      kalitede: "Quality Check",
      sevkeHazir: "Ready to Ship",
      sevkEdildi: "Shipped",
    } as Record<string, string>,
  },
  de: {
    portalTitle: "Bestellportal",
    welcome: "Willkommen",
    yourOrders: "Ihre Bestellungen",
    orderNo: "Bestellnr.",
    orderDate: "Bestelldatum",
    dueDate: "Liefertermin",
    status: "Status",
    amount: "Betrag",
    overdue: "VERSPÄTET",
    detail: "Details",
    close: "Schließen",
    lines: "Bestellpositionen",
    product: "Produkt",
    quantity: "Menge",
    unitPrice: "Stückpreis",
    lineTotal: "Zwischensumme",
    noOrders: "Sie haben noch keine Bestellungen.",
    poweredBy: "Bereitgestellt durch FabrikaPanel",
    statuses: {
      beklemede: "Ausstehend",
      uretimde: "In Produktion",
      kalitede: "Qualitätsprüfung",
      sevkeHazir: "Versandbereit",
      sevkEdildi: "Versendet",
    } as Record<string, string>,
  },
};

export type PortalDict = (typeof dict)["tr"];

export function getPortalDict(lang: string): PortalDict {
  if (lang === "en" || lang === "de") return dict[lang];
  return dict.tr;
}
