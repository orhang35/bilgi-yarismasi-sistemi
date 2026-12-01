export type Zorluk = "kolay" | "orta" | "zor";

export const ZORLUK_SECENEKLERI: { value: Zorluk; label: string }[] = [
  { value: "kolay", label: "Kolay" },
  { value: "orta", label: "Orta" },
  { value: "zor", label: "Zor" },
];

export const SINIF_SEVIYELERI = [
  "1. Sınıf",
  "2. Sınıf",
  "3. Sınıf",
  "4. Sınıf",
  "5. Sınıf",
  "6. Sınıf",
  "7. Sınıf",
  "8. Sınıf",
  "9. Sınıf",
  "10. Sınıf",
  "11. Sınıf",
  "12. Sınıf",
  "Diğer",
];

export interface GeminiSoru {
  soru: string;
  secenekler: [string, string, string, string];
  dogruCevap: string;
  aciklama: string;
  zorluk: Zorluk;
  belgedekiYeri: string;
}

export interface IncelemeSorusu extends GeminiSoru {
  geciciId: string;
  onaylandi: boolean;
  konuEtiketi: string;
  sinifSeviyesi: string;
}

export interface Soru extends GeminiSoru {
  id: string;
  konuEtiketi: string;
  sinifSeviyesi: string;
  olusturmaTarihi: string;
}

export type Sekme = "cikar" | "banka" | "yedekleme" | "yarisma";
