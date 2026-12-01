"use client";

import { useMemo, useState } from "react";
import { Download, Upload, AlertCircle, CheckCircle2 } from "lucide-react";
import { IncelemeSorusu, Soru } from "@/lib/types";
import { HataliKayit, jsonIceAktarmaDenetle } from "@/lib/validation";

interface YedeklemeEkraniProps {
  sorular: Soru[];
  onGozdenGecirmeyeGonder: (sorular: IncelemeSorusu[]) => void;
}

export default function YedeklemeEkrani({
  sorular,
  onGozdenGecirmeyeGonder,
}: YedeklemeEkraniProps) {
  const [disaAktarKonu, setDisaAktarKonu] = useState<string>("TUMU");
  const [jsonMetni, setJsonMetni] = useState<string>("");
  const [genelHata, setGenelHata] = useState<string>("");
  const [hataliKayitlar, setHataliKayitlar] = useState<HataliKayit[]>([]);
  const [basariMesaji, setBasariMesaji] = useState<string>("");

  const konuEtiketleri = useMemo(() => {
    const set = new Set<string>();
    sorular.forEach((s) => {
      if (s.konuEtiketi) set.add(s.konuEtiketi);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "tr"));
  }, [sorular]);

  const disaAktar = () => {
    const secilenler =
      disaAktarKonu === "TUMU"
        ? sorular
        : sorular.filter((s) => s.konuEtiketi === disaAktarKonu);

    const icerik = JSON.stringify(secilenler, null, 2);
    const blob = new Blob([icerik], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const tarih = new Date().toISOString().slice(0, 10);
    const etiketAdi =
      disaAktarKonu === "TUMU"
        ? "tum-sorular"
        : disaAktarKonu
            .toLowerCase()
            .replace(/[^a-z0-9ğüşıöç]+/gi, "-")
            .replace(/^-|-$/g, "");
    a.href = url;
    a.download = `soru-bankasi-${etiketAdi}-${tarih}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const jsonDosyaYukle = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const dosya = e.target.files?.[0];
    if (!dosya) return;
    const metin = await dosya.text();
    setJsonMetni(metin);
    setGenelHata("");
    setHataliKayitlar([]);
    setBasariMesaji("");
  };

  const iceAktarDenetle = () => {
    setGenelHata("");
    setHataliKayitlar([]);
    setBasariMesaji("");

    const sonuc = jsonIceAktarmaDenetle(jsonMetni);
    if (sonuc.genelHata) {
      setGenelHata(sonuc.genelHata);
      return;
    }

    setHataliKayitlar(sonuc.hataliKayitlar);

    if (sonuc.gecerliSorular.length > 0) {
      onGozdenGecirmeyeGonder(sonuc.gecerliSorular);
      setBasariMesaji(
        `${sonuc.gecerliSorular.length} geçerli soru gözden geçirme ekranına gönderildi.`
      );
    } else if (sonuc.hataliKayitlar.length > 0) {
      setGenelHata("Geçerli kayıt bulunamadığı için hiçbir soru aktarılmadı.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Dışa Aktarma */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900">
          Soruları Dışa Aktar
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Soru bankanızın tamamını veya seçtiğiniz bir konu etiketini JSON
          dosyası olarak bilgisayarınıza indirebilirsiniz.
        </p>

        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-[240px] flex-1 max-w-md">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Dışa Aktarılacak Kapsam
            </label>
            <select
              value={disaAktarKonu}
              onChange={(e) => setDisaAktarKonu(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="TUMU">
                Bankanın Tamamı ({sorular.length} soru)
              </option>
              {konuEtiketleri.map((k) => {
                const sayi = sorular.filter((s) => s.konuEtiketi === k).length;
                return (
                  <option key={k} value={k}>
                    {k} ({sayi} soru)
                  </option>
                );
              })}
            </select>
          </div>

          <button
            type="button"
            disabled={sorular.length === 0}
            onClick={disaAktar}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            JSON Olarak İndir
          </button>
        </div>
      </section>

      {/* İçe Aktarma */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Soruları İçe Aktar
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            JSON dosyası yükleyin veya içeriği aşağıdaki kutuya yapıştırın. Her
            kayıt denetlenir; yalnızca geçerli sorular gözden geçirme ekranına
            gönderilir.
          </p>
        </div>

        <div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100">
            <Upload className="h-4 w-4 text-indigo-600" />
            <span>JSON Dosyası Seç</span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={jsonDosyaYukle}
              className="hidden"
            />
          </label>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            JSON İçeriği
          </label>
          <textarea
            rows={8}
            value={jsonMetni}
            onChange={(e) => setJsonMetni(e.target.value)}
            placeholder='[{"soru": "...", "secenekler": ["A", "B", "C", "D"], "dogruCevap": "A", "aciklama": "...", "zorluk": "kolay", "belgedekiYeri": "Sayfa 1"}]'
            className="w-full rounded-lg border border-slate-300 p-3 font-mono text-xs focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={iceAktarDenetle}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          Denetle ve Gözden Geçirmeye Gönder
        </button>

        {genelHata && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{genelHata}</span>
          </div>
        )}

        {basariMesaji && (
          <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{basariMesaji}</span>
          </div>
        )}

        {hataliKayitlar.length > 0 && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 space-y-2">
            <h3 className="text-sm font-semibold text-rose-900">
              Hatalı Kayıtlar ({hataliKayitlar.length} kayıt atlandı)
            </h3>
            <ul className="space-y-1.5 text-xs text-rose-800">
              {hataliKayitlar.map((h) => (
                <li key={h.satir} className="leading-relaxed">
                  <strong>Kayıt #{h.satir}:</strong> {h.nedenler.join(" ")}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
