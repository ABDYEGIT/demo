export type Role = "patron" | "planlama" | "operator" | "musteri";

export const ROLE_LABELS: Record<Role, string> = {
  patron: "Patron",
  planlama: "Planlama",
  operator: "Operatör",
  musteri: "Müşteri (Portal)",
};

export const DEFAULT_ROLE: Role = "planlama";
export const ROLE_COOKIE = "fp_role";

/** Rol değişince kullanıcının düşeceği ana ekran */
export const ROLE_HOME: Record<Role, string> = {
  patron: "/panel",
  planlama: "/panel",
  operator: "/durus",
  musteri: "/portal",
};

export interface MenuItem {
  href: string;
  label: string;
  roles: Role[];
  locked?: boolean;
}

export const MENU_ITEMS: MenuItem[] = [
  { href: "/panel", label: "Patron Paneli", roles: ["patron", "planlama"] },
  { href: "/monitor", label: "Hat Monitörü", roles: ["patron", "planlama"] },
  { href: "/portal", label: "Sipariş Portali", roles: ["patron", "planlama", "musteri"] },
  { href: "/durus", label: "Duruş Kaydı", roles: ["planlama", "operator"] },
  { href: "/durus/analiz", label: "Duruş Analizi", roles: ["patron", "planlama"] },
  { href: "/veri", label: "Veri Yönetimi", roles: ["planlama"] },
];

/** Ek modüller — pakete sonradan eklenen, artık aktif modüller */
export const EXTRA_MENU_ITEMS: MenuItem[] = [
  { href: "/bakim", label: "Bakım", roles: ["patron", "planlama"] },
  { href: "/kalip", label: "Kalıp Sicili", roles: ["patron", "planlama"] },
  { href: "/denetim", label: "Denetim Kokpiti", roles: ["patron", "planlama"] },
  { href: "/egitim", label: "Eğitim / İSG", roles: ["patron", "planlama"] },
  { href: "/rfq", label: "RFQ Satınalma", roles: ["patron", "planlama"] },
  { href: "/numune", label: "Numune Takibi", roles: ["patron", "planlama"] },
];

/** Eski kilitli rota → yeni modül rotası */
export const LOCKED_SLUG_TO_ROUTE: Record<string, string> = {
  bakim: "/bakim",
  "kalip-sicili": "/kalip",
  "denetim-kokpiti": "/denetim",
  "egitim-isg": "/egitim",
  "rfq-satinalma": "/rfq",
  "numune-takibi": "/numune",
};

export interface LockedModule {
  slug: string;
  label: string;
  tanitim: string; // 2 cümlelik modül tanıtımı
}

export const LOCKED_MODULES: LockedModule[] = [
  {
    slug: "bakim",
    label: "Bakım",
    tanitim:
      "Makine bazlı periyodik bakım planları, arıza iş emirleri ve yedek parça takibini tek ekranda toplar. Bakım geçmişi duruş verisiyle otomatik eşleşir; hangi arızanın kaça mal olduğunu görürsünüz.",
  },
  {
    slug: "kalip-sicili",
    label: "Kalıp Sicili",
    tanitim:
      "Her kalıbın baskı sayısı, revizyon geçmişi ve lokasyonu kayıt altına alınır. Kalıp ömrü dolmadan uyarı üretir, kalıp değişim duruşlarını sipariş planına bağlar.",
  },
  {
    slug: "denetim-kokpiti",
    label: "Denetim Kokpiti",
    tanitim:
      "ISO ve müşteri denetimlerine hazırlık için soru setleri, bulgu takibi ve aksiyon listelerini yönetir. Denetim tarihi yaklaşırken eksik belgeleri otomatik listeler.",
  },
  {
    slug: "egitim-isg",
    label: "Eğitim / İSG",
    tanitim:
      "Personel bazlı eğitim matrisi, İSG sertifika geçerlilikleri ve yasal zorunlu eğitim takvimini takip eder. Süresi dolan eğitimler için sorumlulara hatırlatma üretir.",
  },
  {
    slug: "rfq-satinalma",
    label: "RFQ Satınalma",
    tanitim:
      "Hammadde ve yedek parça talepleri için tedarikçilerden teklif toplar, karşılaştırma tablosu üretir. Sipariş onay akışı ve teslimat termin takibi dahildir.",
  },
  {
    slug: "numune-takibi",
    label: "Numune Takibi",
    tanitim:
      "Müşteri numune taleplerini laboratuvar test sonuçlarıyla birlikte izler. Numune onayı gelen işleri tek tıkla siparişe dönüştürür.",
  },
];
