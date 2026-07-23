/**
 * Veri Yönetimi tablo tanımları — istemci ve sunucu ortak meta.
 * CSV içe aktarmada FK kolonları ilişkili kaydın anahtar alanını kabul eder
 * (müşteri adı, personel sicil no gibi); sunucu bunları ID'ye çözer.
 */

export type ColumnType = "text" | "number" | "int" | "date" | "select" | "fk";

export interface ColumnDef {
  key: string;
  label: string;
  type: ColumnType;
  required?: boolean;
  options?: { value: string; label: string }[]; // select için
  fkTable?: string; // fk için hedef tablo anahtarı
  fkHint?: string; // CSV'de beklenen değer açıklaması
}

export interface TableDef {
  key: string;
  label: string;
  singular: string;
  columns: ColumnDef[];
}

const DURUM_OPTS = [
  { value: "beklemede", label: "Beklemede" },
  { value: "uretimde", label: "Üretimde" },
  { value: "kalitede", label: "Kalitede" },
  { value: "sevkeHazir", label: "Sevke Hazır" },
  { value: "sevkEdildi", label: "Sevk Edildi" },
];

export const TABLE_DEFS: TableDef[] = [
  {
    key: "musteriler",
    label: "Müşteriler",
    singular: "Müşteri",
    columns: [
      { key: "ad", label: "Ad", type: "text", required: true },
      { key: "ulke", label: "Ülke", type: "text", required: true },
      { key: "iletisimKisi", label: "İletişim Kişisi", type: "text", required: true },
      { key: "eposta", label: "E-posta", type: "text", required: true },
      {
        key: "dil",
        label: "Dil",
        type: "select",
        required: true,
        options: [
          { value: "tr", label: "Türkçe" },
          { value: "en", label: "İngilizce" },
          { value: "de", label: "Almanca" },
        ],
      },
    ],
  },
  {
    key: "urunler",
    label: "Ürünler",
    singular: "Ürün",
    columns: [
      { key: "kod", label: "Kod", type: "text", required: true },
      { key: "ad", label: "Ad", type: "text", required: true },
      { key: "birim", label: "Birim", type: "text", required: true },
      { key: "kategori", label: "Kategori", type: "text", required: true },
    ],
  },
  {
    key: "siparisler",
    label: "Siparişler",
    singular: "Sipariş",
    columns: [
      { key: "no", label: "Sipariş No", type: "text", required: true },
      {
        key: "customerId",
        label: "Müşteri",
        type: "fk",
        required: true,
        fkTable: "musteriler",
        fkHint: "müşteri adı",
      },
      { key: "tarih", label: "Tarih", type: "date", required: true },
      { key: "terminTarihi", label: "Termin", type: "date", required: true },
      { key: "durum", label: "Durum", type: "select", required: true, options: DURUM_OPTS },
      { key: "tutar", label: "Tutar", type: "number", required: true },
      {
        key: "paraBirimi",
        label: "Para Birimi",
        type: "select",
        required: true,
        options: [
          { value: "TRY", label: "TRY (₺)" },
          { value: "EUR", label: "EUR (€)" },
        ],
      },
    ],
  },
  {
    key: "makineler",
    label: "Makineler",
    singular: "Makine",
    columns: [
      { key: "kod", label: "Kod", type: "text", required: true },
      { key: "ad", label: "Ad", type: "text", required: true },
      { key: "hat", label: "Hat/Bölüm", type: "text", required: true },
      { key: "tip", label: "Tip", type: "text", required: true },
      { key: "devreyeAlmaYili", label: "Devreye Alma Yılı", type: "int", required: true },
    ],
  },
  {
    key: "personel",
    label: "Personel",
    singular: "Personel",
    columns: [
      { key: "ad", label: "Ad Soyad", type: "text", required: true },
      { key: "sicilNo", label: "Sicil No", type: "text", required: true },
      { key: "bolum", label: "Bölüm", type: "text", required: true },
      {
        key: "vardiya",
        label: "Vardiya",
        type: "select",
        required: true,
        options: [
          { value: "A", label: "A (08–16)" },
          { value: "B", label: "B (16–24)" },
          { value: "C", label: "C (00–08)" },
        ],
      },
      { key: "pozisyon", label: "Pozisyon", type: "text", required: true },
    ],
  },
  {
    key: "belgeler",
    label: "Belgeler",
    singular: "Belge",
    columns: [
      { key: "ad", label: "Ad", type: "text", required: true },
      {
        key: "tip",
        label: "Tip",
        type: "select",
        required: true,
        options: [
          { value: "sertifika", label: "Sertifika" },
          { value: "prosedur", label: "Prosedür" },
          { value: "talimat", label: "Talimat" },
        ],
      },
      { key: "gecerlilikTarihi", label: "Geçerlilik Tarihi", type: "date", required: true },
      {
        key: "sorumluId",
        label: "Sorumlu",
        type: "fk",
        required: true,
        fkTable: "personel",
        fkHint: "personel sicil no",
      },
    ],
  },
  {
    key: "durusNedenleri",
    label: "Duruş Nedenleri",
    singular: "Duruş Nedeni",
    columns: [
      { key: "kod", label: "Kod", type: "text", required: true },
      { key: "ad", label: "Ad", type: "text", required: true },
      {
        key: "kategori",
        label: "Kategori",
        type: "select",
        required: true,
        options: [
          { value: "ariza", label: "Arıza" },
          { value: "kalipDegisimi", label: "Kalıp Değişimi" },
          { value: "malzemeBekleme", label: "Malzeme Bekleme" },
          { value: "operatorYok", label: "Operatör Yok" },
          { value: "planliBakim", label: "Planlı Bakım" },
          { value: "diger", label: "Diğer" },
        ],
      },
    ],
  },
];

export function getTableDef(key: string): TableDef | undefined {
  return TABLE_DEFS.find((t) => t.key === key);
}
