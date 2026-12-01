import { IncelemeSorusu, Zorluk } from "./types";
import { yeniIdOlustur } from "./storage";

const GECERLI_ZORLUKLAR: Zorluk[] = ["kolay", "orta", "zor"];

export interface HataliKayit {
  satir: number;
  nedenler: string[];
}

export interface IceAktarmaSonucu {
  gecerliSorular: IncelemeSorusu[];
  hataliKayitlar: HataliKayit[];
  genelHata?: string;
}

export function jsonIceAktarmaDenetle(hamMetin: string): IceAktarmaSonucu {
  const temiz = hamMetin.trim();
  if (!temiz) {
    return {
      gecerliSorular: [],
      hataliKayitlar: [],
      genelHata: "JSON içeriği boş.",
    };
  }

  let veri: unknown;
  try {
    veri = JSON.parse(temiz);
  } catch {
    return {
      gecerliSorular: [],
      hataliKayitlar: [],
      genelHata: "Geçersiz JSON biçimi. Lütfen dosyanın veya metnin geçerli JSON olduğundan emin olun.",
    };
  }

  let liste: unknown[];
  if (Array.isArray(veri)) {
    liste = veri;
  } else if (
    veri &&
    typeof veri === "object" &&
    "sorular" in veri &&
    Array.isArray((veri as { sorular: unknown }).sorular)
  ) {
    liste = (veri as { sorular: unknown[] }).sorular;
  } else {
    return {
      gecerliSorular: [],
      hataliKayitlar: [],
      genelHata: 'JSON bir soru dizisi ([...]) veya { "sorular": [...] } yapısında olmalıdır.',
    };
  }

  if (liste.length === 0) {
    return {
      gecerliSorular: [],
      hataliKayitlar: [],
      genelHata: "İçe aktarılacak soru bulunamadı (liste boş).",
    };
  }

  const gecerliSorular: IncelemeSorusu[] = [];
  const hataliKayitlar: HataliKayit[] = [];

  liste.forEach((kayit, indeks) => {
    const satir = indeks + 1;
    const nedenler: string[] = [];

    if (!kayit || typeof kayit !== "object" || Array.isArray(kayit)) {
      hataliKayitlar.push({ satir, nedenler: ["Kayıt geçerli bir nesne değil."] });
      return;
    }

    const obj = kayit as Record<string, unknown>;

    const soru = typeof obj.soru === "string" ? obj.soru.trim() : "";
    if (!soru) {
      nedenler.push('"soru" alanı eksik veya boş.');
    }

    let secenekler: string[] = [];
    if (!Array.isArray(obj.secenekler)) {
      nedenler.push('"secenekler" alanı dizi olmalıdır.');
    } else if (obj.secenekler.length !== 4) {
      nedenler.push(`"secenekler" tam 4 tane olmalıdır (bulunan: ${obj.secenekler.length}).`);
    } else {
      const temizSecenekler = obj.secenekler.map((s) =>
        typeof s === "string" ? s.trim() : ""
      );
      if (temizSecenekler.some((s) => !s)) {
        nedenler.push("Tüm seçenekler dolu metin olmalıdır.");
      } else {
        secenekler = temizSecenekler;
      }
    }

    const dogruCevap =
      typeof obj.dogruCevap === "string" ? obj.dogruCevap.trim() : "";
    if (!dogruCevap) {
      nedenler.push('"dogruCevap" alanı eksik veya boş.');
    } else if (secenekler.length === 4 && !secenekler.includes(dogruCevap)) {
      nedenler.push('"dogruCevap" değeri seçeneklerden biriyle birebir eşleşmiyor.');
    }

    const aciklama =
      typeof obj.aciklama === "string" ? obj.aciklama.trim() : "";
    if (!aciklama) {
      nedenler.push('"aciklama" alanı eksik veya boş.');
    }

    const zorluk = typeof obj.zorluk === "string" ? obj.zorluk.trim() : "";
    if (!GECERLI_ZORLUKLAR.includes(zorluk as Zorluk)) {
      nedenler.push('"zorluk" alanı "kolay", "orta" veya "zor" olmalıdır.');
    }

    const belgedekiYeri =
      typeof obj.belgedekiYeri === "string" ? obj.belgedekiYeri.trim() : "";
    if (!belgedekiYeri) {
      nedenler.push('"belgedekiYeri" alanı eksik veya boş.');
    }

    if (nedenler.length > 0) {
      hataliKayitlar.push({ satir, nedenler });
      return;
    }

    const konuEtiketi =
      typeof obj.konuEtiketi === "string" && obj.konuEtiketi.trim()
        ? obj.konuEtiketi.trim()
        : "Genel";
    const sinifSeviyesi =
      typeof obj.sinifSeviyesi === "string" ? obj.sinifSeviyesi.trim() : "";

    gecerliSorular.push({
      geciciId: yeniIdOlustur(),
      onaylandi: false,
      soru,
      secenekler: secenekler as [string, string, string, string],
      dogruCevap,
      aciklama,
      zorluk: zorluk as Zorluk,
      belgedekiYeri,
      konuEtiketi,
      sinifSeviyesi,
    });
  });

  return { gecerliSorular, hataliKayitlar };
}
