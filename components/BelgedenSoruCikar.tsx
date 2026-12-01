"use client";

import { useState, useRef } from "react";
import { Upload, Sparkles, AlertCircle, FileText, Loader2 } from "lucide-react";
import {
  GeminiSoru,
  IncelemeSorusu,
  SINIF_SEVIYELERI,
} from "@/lib/types";
import { yeniIdOlustur } from "@/lib/storage";

const MAX_DOSYA_BOYUTU = 4 * 1024 * 1024; // 4 MB

interface BelgedenSoruCikarProps {
  onSorularCikarildi: (sorular: IncelemeSorusu[]) => void;
}

export default function BelgedenSoruCikar({
  onSorularCikarildi,
}: BelgedenSoruCikarProps) {
  const [dosya, setDosya] = useState<File | null>(null);
  const [dosyaHatasi, setDosyaHatasi] = useState<string>("");
  const [konuEtiketi, setKonuEtiketi] = useState<string>("");
  const [sinifSeviyesi, setSinifSeviyesi] = useState<string>("7. Sınıf");
  const [soruSayisi, setSoruSayisi] = useState<number>(10);
  const [kolaySayisi, setKolaySayisi] = useState<number>(3);
  const [ortaSayisi, setOrtaSayisi] = useState<number>(4);
  const [zorSayisi, setZorSayisi] = useState<number>(3);

  const [yukleniyor, setYukleniyor] = useState<boolean>(false);
  const [hata, setHata] = useState<string>("");
  const dosyaInputRef = useRef<HTMLInputElement>(null);

  const dagilimToplami = kolaySayisi + ortaSayisi + zorSayisi;
  const dagilimGecerli = dagilimToplami === soruSayisi;

  const soruSayisiDegistir = (yeniSayi: number) => {
    const sinirli = Math.max(5, Math.min(20, yeniSayi));
    setSoruSayisi(sinirli);
    const kolay = Math.floor(sinirli * 0.3);
    const zor = Math.floor(sinirli * 0.3);
    const orta = sinirli - kolay - zor;
    setKolaySayisi(kolay);
    setOrtaSayisi(orta);
    setZorSayisi(zor);
  };

  const dosyaSecildi = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDosyaHatasi("");
    setHata("");
    const secilen = e.target.files?.[0];
    if (!secilen) {
      setDosya(null);
      return;
    }

    if (secilen.size > MAX_DOSYA_BOYUTU) {
      setDosya(null);
      setDosyaHatasi(
        "Dosya çok büyük. Belgeyi bölün ya da metnini TXT olarak kaydedin."
      );
      if (dosyaInputRef.current) {
        dosyaInputRef.current.value = "";
      }
      return;
    }

    setDosya(secilen);
  };

  const sorulariCikar = async (e: React.FormEvent) => {
    e.preventDefault();
    setHata("");

    if (!dosya) {
      setHata("Lütfen önce bir PDF, DOCX veya TXT dosyası seçin.");
      return;
    }

    if (dosya.size > MAX_DOSYA_BOYUTU) {
      setDosyaHatasi(
        "Dosya çok büyük. Belgeyi bölün ya da metnini TXT olarak kaydedin."
      );
      return;
    }

    if (!dagilimGecerli) {
      setHata(
        `Zorluk dağılımı toplamı (${dagilimToplami}), seçilen soru sayısına (${soruSayisi}) eşit olmalıdır.`
      );
      return;
    }

    setYukleniyor(true);
    try {
      const formData = new FormData();
      formData.append("dosya", dosya);
      formData.append("konuEtiketi", konuEtiketi.trim());
      formData.append("sinifSeviyesi", sinifSeviyesi);
      formData.append("soruSayisi", String(soruSayisi));
      formData.append("kolaySayisi", String(kolaySayisi));
      formData.append("ortaSayisi", String(ortaSayisi));
      formData.append("zorSayisi", String(zorSayisi));

      const yanit = await fetch("/api/sorulari-cikar", {
        method: "POST",
        body: formData,
      });

      const veri = await yanit.json().catch(() => ({}));

      if (!yanit.ok) {
        if (yanit.status === 429) {
          setHata(
            veri.hata ||
              "Bugünkü ücretsiz kota dolmuş olabilir. Daha sonra tekrar deneyin, belgeyi bölün ya da soruları elle ekleyin."
          );
        } else {
          setHata(
            veri.hata || `İstek başarısız oldu (HTTP ${yanit.status}).`
          );
        }
        return;
      }

      const gelenSorular: GeminiSoru[] = Array.isArray(veri.sorular)
        ? veri.sorular
        : [];

      if (gelenSorular.length === 0) {
        setHata("Belgeden soru üretilemedi. Lütfen belge içeriğini kontrol edin.");
        return;
      }

      const incelemeListesi: IncelemeSorusu[] = gelenSorular.map((s) => ({
        ...s,
        geciciId: yeniIdOlustur(),
        onaylandi: false,
        konuEtiketi: konuEtiketi.trim() || "Genel",
        sinifSeviyesi,
      }));

      onSorularCikarildi(incelemeListesi);
    } catch (err) {
      setHata(
        err instanceof Error
          ? `Bağlantı hatası: ${err.message}`
          : "Sunucuya bağlanırken bir hata oluştu."
      );
    } finally {
      setYukleniyor(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">
          Belgeden Soru Çıkar
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          PDF, DOCX veya TXT ders belgenizi yükleyin; yapay zeka yalnızca
          belgedeki bilgilere dayanarak çoktan seçmeli sorular hazırlasın.
        </p>
      </div>

      <form onSubmit={sorulariCikar} className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Belge Dosyası (PDF, DOCX veya TXT — en fazla 4 MB)
          </label>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100 transition">
              <Upload className="h-4 w-4 text-indigo-600" />
              <span>Dosya Seç</span>
              <input
                ref={dosyaInputRef}
                type="file"
                accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                onChange={dosyaSecildi}
                className="hidden"
              />
            </label>

            {dosya && (
              <div className="flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm text-indigo-900">
                <FileText className="h-4 w-4 shrink-0 text-indigo-600" />
                <span className="truncate max-w-xs font-medium">
                  {dosya.name}
                </span>
                <span className="text-xs text-indigo-700">
                  ({(dosya.size / 1024).toFixed(1)} KB)
                </span>
              </div>
            )}
          </div>

          {dosyaHatasi && (
            <div className="mt-2 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{dosyaHatasi}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Konu Etiketi
            </label>
            <input
              type="text"
              value={konuEtiketi}
              onChange={(e) => setKonuEtiketi(e.target.value)}
              placeholder="Örn: 7. sınıf Fen, Kuvvet ve Enerji"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Sınıf Seviyesi
            </label>
            <select
              value={sinifSeviyesi}
              onChange={(e) => setSinifSeviyesi(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              {SINIF_SEVIYELERI.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Soru Sayısı (5–20)
            </label>
            <input
              type="number"
              min={5}
              max={20}
              value={soruSayisi}
              onChange={(e) => soruSayisiDegistir(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-emerald-700 mb-1">
              Kolay
            </label>
            <input
              type="number"
              min={0}
              max={soruSayisi}
              value={kolaySayisi}
              onChange={(e) =>
                setKolaySayisi(Math.max(0, Number(e.target.value)))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-amber-700 mb-1">
              Orta
            </label>
            <input
              type="number"
              min={0}
              max={soruSayisi}
              value={ortaSayisi}
              onChange={(e) =>
                setOrtaSayisi(Math.max(0, Number(e.target.value)))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-rose-700 mb-1">
              Zor
            </label>
            <input
              type="number"
              min={0}
              max={soruSayisi}
              value={zorSayisi}
              onChange={(e) =>
                setZorSayisi(Math.max(0, Number(e.target.value)))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        {!dagilimGecerli && (
          <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            Zorluk dağılımı toplamı ({dagilimToplami}), soru sayısına (
            {soruSayisi}) eşit olmalıdır.
          </p>
        )}

        {hata && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{hata}</span>
          </div>
        )}

        <div className="pt-2">
          <button
            type="submit"
            disabled={yukleniyor || !dosya || !dagilimGecerli}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {yukleniyor ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Sorular Çıkarılıyor...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Soruları Çıkar
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
