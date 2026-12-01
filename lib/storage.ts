import { Soru } from "./types";

const STORAGE_KEY = "bilgi_yarismasi_soru_bankasi_v1";

export function yeniIdOlustur(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `soru_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function soruMetniNormalize(metin: string): string {
  return metin.trim().replace(/\s+/g, " ").toLocaleLowerCase("tr-TR");
}

export function ayniSoruVarMi(
  sorular: Soru[],
  soruMetni: string,
  haricId?: string
): boolean {
  const hedef = soruMetniNormalize(soruMetni);
  if (!hedef) return false;
  return sorular.some(
    (s) => s.id !== haricId && soruMetniNormalize(s.soru) === hedef
  );
}

export function sorulariYukle(): Soru[] {
  if (typeof window === "undefined") return [];
  try {
    const ham = window.localStorage.getItem(STORAGE_KEY);
    if (!ham) return [];
    const veri = JSON.parse(ham);
    if (!Array.isArray(veri)) return [];
    return veri;
  } catch {
    return [];
  }
}

export function sorulariKaydet(sorular: Soru[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sorular));
  } catch {
    // localStorage dolu veya erişilemez olabilir
  }
}
