import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import mammoth from "mammoth";
import { SORU_CIKARMA_TALIMATI } from "@/lib/talimat";
import { GeminiSoru, Zorluk } from "@/lib/types";

const MAX_DOSYA_BOYUTU = 4 * 1024 * 1024; // 4 MB
const KOTA_HATA_MESAJI =
  "Bugünkü ücretsiz kota dolmuş olabilir. Daha sonra tekrar deneyin, belgeyi bölün ya da soruları elle ekleyin.";

function kotaHatasiMi(hata: unknown): boolean {
  if (!hata || typeof hata !== "object") return false;
  const err = hata as { status?: number; code?: number; message?: string };
  if (err.status === 429 || err.code === 429) return true;
  const mesaj = (err.message || String(hata)).toLowerCase();
  return (
    mesaj.includes("429") ||
    mesaj.includes("resource_exhausted") ||
    mesaj.includes("quota") ||
    mesaj.includes("rate limit")
  );
}

function kisaHataMesaji(hata: unknown): string {
  if (hata instanceof Error && hata.message) {
    const satir = hata.message.split("\n")[0].trim();
    return satir.length > 220 ? `${satir.slice(0, 220)}...` : satir;
  }
  return "Sorular çıkarılırken beklenmeyen bir hata oluştu.";
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          hata: "GEMINI_API_KEY ortam değişkeni tanımlı değil. Lütfen .env.local dosyasına API anahtarınızı ekleyin.",
        },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const dosya = formData.get("dosya");

    if (!(dosya instanceof File)) {
      return NextResponse.json(
        { hata: "Lütfen bir PDF, DOCX veya TXT dosyası yükleyin." },
        { status: 400 }
      );
    }

    if (dosya.size > MAX_DOSYA_BOYUTU) {
      return NextResponse.json(
        {
          hata: "Dosya çok büyük. Belgeyi bölün ya da metnini TXT olarak kaydedin.",
        },
        { status: 400 }
      );
    }

    const dosyaAdi = dosya.name.toLowerCase();
    const pdfMi = dosyaAdi.endsWith(".pdf") || dosya.type === "application/pdf";
    const docxMi =
      dosyaAdi.endsWith(".docx") ||
      dosya.type ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    const txtMi = dosyaAdi.endsWith(".txt") || dosya.type === "text/plain";

    if (!pdfMi && !docxMi && !txtMi) {
      return NextResponse.json(
        { hata: "Yalnızca PDF, DOCX veya TXT dosyaları desteklenir." },
        { status: 400 }
      );
    }

    const konuEtiketi = String(formData.get("konuEtiketi") || "").trim();
    const sinifSeviyesi = String(formData.get("sinifSeviyesi") || "").trim();
    const soruSayisi = Number(formData.get("soruSayisi") || 5);
    const kolaySayisi = Number(formData.get("kolaySayisi") || 0);
    const ortaSayisi = Number(formData.get("ortaSayisi") || 0);
    const zorSayisi = Number(formData.get("zorSayisi") || 0);

    if (
      !Number.isInteger(soruSayisi) ||
      soruSayisi < 5 ||
      soruSayisi > 20
    ) {
      return NextResponse.json(
        { hata: "Soru sayısı 5 ile 20 arasında olmalıdır." },
        { status: 400 }
      );
    }

    if (kolaySayisi + ortaSayisi + zorSayisi !== soruSayisi) {
      return NextResponse.json(
        {
          hata: "Zorluk dağılımı toplamı, seçilen soru sayısına eşit olmalıdır.",
        },
        { status: 400 }
      );
    }

    const arrayBuffer = await dosya.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const istekMetni = [
      `Yüklenen belgeden toplam ${soruSayisi} adet çoktan seçmeli soru oluştur.`,
      konuEtiketi ? `Konu etiketi: ${konuEtiketi}` : "",
      sinifSeviyesi ? `Sınıf seviyesi: ${sinifSeviyesi}` : "",
      `Zorluk dağılımı: ${kolaySayisi} kolay, ${ortaSayisi} orta, ${zorSayisi} zor.`,
      "Her soru için tam 4 seçenek üret ve dogruCevap alanı seçeneklerden biriyle harfi harfine aynı olsun.",
    ]
      .filter(Boolean)
      .join("\n");

    const parcalar: Array<
      { text: string } | { inlineData: { data: string; mimeType: string } }
    > = [];

    if (pdfMi) {
      parcalar.push({
        inlineData: {
          data: buffer.toString("base64"),
          mimeType: "application/pdf",
        },
      });
      parcalar.push({ text: istekMetni });
    } else if (docxMi) {
      const sonuc = await mammoth.extractRawText({ buffer });
      const metin = sonuc.value.trim();
      if (!metin) {
        return NextResponse.json(
          { hata: "DOCX dosyasından okunabilir metin çıkarılamadı." },
          { status: 400 }
        );
      }
      parcalar.push({
        text: `${istekMetni}\n\n--- BELGE METNİ ---\n${metin}`,
      });
    } else {
      const metin = buffer.toString("utf-8").trim();
      if (!metin) {
        return NextResponse.json(
          { hata: "TXT dosyası boş." },
          { status: 400 }
        );
      }
      parcalar.push({
        text: `${istekMetni}\n\n--- BELGE METNİ ---\n${metin}`,
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

    const yanit = await ai.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: parcalar,
        },
      ],
      config: {
        systemInstruction: SORU_CIKARMA_TALIMATI,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sorular: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  soru: { type: Type.STRING },
                  secenekler: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    minItems: 4,
                    maxItems: 4,
                  },
                  dogruCevap: { type: Type.STRING },
                  aciklama: { type: Type.STRING },
                  zorluk: {
                    type: Type.STRING,
                    enum: ["kolay", "orta", "zor"],
                  },
                  belgedekiYeri: { type: Type.STRING },
                },
                required: [
                  "soru",
                  "secenekler",
                  "dogruCevap",
                  "aciklama",
                  "zorluk",
                  "belgedekiYeri",
                ],
              },
            },
          },
          required: ["sorular"],
        },
      },
    });

    const metinYanit = yanit.text;
    if (!metinYanit) {
      return NextResponse.json(
        { hata: "Gemini boş bir yanıt döndürdü." },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(metinYanit) as { sorular?: unknown[] };
    if (!parsed || !Array.isArray(parsed.sorular)) {
      return NextResponse.json(
        { hata: "Gemini beklenen şemada yanıt döndürmedi." },
        { status: 502 }
      );
    }

    const sorular: GeminiSoru[] = parsed.sorular
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
      .map((item) => {
        const hamSecenekler = Array.isArray(item.secenekler)
          ? item.secenekler.map((s) => String(s ?? "").trim()).slice(0, 4)
          : [];
        while (hamSecenekler.length < 4) {
          hamSecenekler.push("");
        }
        const zorlukDegeri = String(item.zorluk ?? "orta").trim() as Zorluk;
        const gecerliZorluk: Zorluk =
          zorlukDegeri === "kolay" || zorlukDegeri === "orta" || zorlukDegeri === "zor"
            ? zorlukDegeri
            : "orta";

        const dogru = String(item.dogruCevap ?? "").trim();
        const eslesenDogru = hamSecenekler.includes(dogru)
          ? dogru
          : hamSecenekler[0];

        return {
          soru: String(item.soru ?? "").trim(),
          secenekler: hamSecenekler as [string, string, string, string],
          dogruCevap: eslesenDogru,
          aciklama: String(item.aciklama ?? "").trim(),
          zorluk: gecerliZorluk,
          belgedekiYeri: String(item.belgedekiYeri ?? "").trim(),
        };
      });

    return NextResponse.json({ sorular });
  } catch (hata) {
    if (kotaHatasiMi(hata)) {
      return NextResponse.json({ hata: KOTA_HATA_MESAJI }, { status: 429 });
    }
    return NextResponse.json(
      { hata: kisaHataMesaji(hata) },
      { status: 500 }
    );
  }
}
