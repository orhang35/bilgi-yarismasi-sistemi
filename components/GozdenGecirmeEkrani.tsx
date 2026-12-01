"use client";

import { useState } from "react";
import {
  Check,
  Edit3,
  Trash2,
  Save,
  X,
  AlertTriangle,
  BookOpen,
} from "lucide-react";
import {
  IncelemeSorusu,
  SINIF_SEVIYELERI,
  Zorluk,
  ZORLUK_SECENEKLERI,
} from "@/lib/types";

interface GozdenGecirmeEkraniProps {
  sorular: IncelemeSorusu[];
  onDegistir: (yeniListe: IncelemeSorusu[]) => void;
  onOnaylananlariKaydet: () => void;
  onTemizle: () => void;
}

const ZORLUK_RENK: Record<Zorluk, string> = {
  kolay: "bg-emerald-100 text-emerald-800 border-emerald-200",
  orta: "bg-amber-100 text-amber-800 border-amber-200",
  zor: "bg-rose-100 text-rose-800 border-rose-200",
};

const HARFLER = ["A", "B", "C", "D"];

export default function GozdenGecirmeEkrani({
  sorular,
  onDegistir,
  onOnaylananlariKaydet,
  onTemizle,
}: GozdenGecirmeEkraniProps) {
  const [duzenlenenId, setDuzenlenenId] = useState<string | null>(null);
  const [taslak, setTaslak] = useState<IncelemeSorusu | null>(null);
  const [duzenlemeHatasi, setDuzenlemeHatasi] = useState<string>("");

  const onaylananSayisi = sorular.filter((s) => s.onaylandi).length;

  const onayToggle = (geciciId: string) => {
    onDegistir(
      sorular.map((s) =>
        s.geciciId === geciciId ? { ...s, onaylandi: !s.onaylandi } : s
      )
    );
  };

  const hepsiniOnayla = () => {
    onDegistir(sorular.map((s) => ({ ...s, onaylandi: true })));
  };

  const sil = (geciciId: string) => {
    onDegistir(sorular.filter((s) => s.geciciId !== geciciId));
    if (duzenlenenId === geciciId) {
      setDuzenlenenId(null);
      setTaslak(null);
    }
  };

  const duzenlemeBaslat = (soru: IncelemeSorusu) => {
    setDuzenlenenId(soru.geciciId);
    setTaslak({
      ...soru,
      secenekler: [...soru.secenekler] as [string, string, string, string],
    });
    setDuzenlemeHatasi("");
  };

  const duzenlemeIptal = () => {
    setDuzenlenenId(null);
    setTaslak(null);
    setDuzenlemeHatasi("");
  };

  const duzenlemeKaydet = () => {
    if (!taslak) return;
    const temizSecenekler = taslak.secenekler.map((s) => s.trim()) as [
      string,
      string,
      string,
      string
    ];
    if (!taslak.soru.trim()) {
      setDuzenlemeHatasi("Soru metni boş olamaz.");
      return;
    }
    if (temizSecenekler.some((s) => !s)) {
      setDuzenlemeHatasi("Tüm 4 seçenek dolu olmalıdır.");
      return;
    }
    if (!temizSecenekler.includes(taslak.dogruCevap.trim())) {
      setDuzenlemeHatasi("Doğru cevap seçeneklerden biri olmalıdır.");
      return;
    }
    if (!taslak.aciklama.trim()) {
      setDuzenlemeHatasi("Açıklama boş olamaz.");
      return;
    }
    if (!taslak.belgedekiYeri.trim()) {
      setDuzenlemeHatasi("Belgedeki yeri boş olamaz.");
      return;
    }

    const guncel: IncelemeSorusu = {
      ...taslak,
      soru: taslak.soru.trim(),
      secenekler: temizSecenekler,
      dogruCevap: taslak.dogruCevap.trim(),
      aciklama: taslak.aciklama.trim(),
      belgedekiYeri: taslak.belgedekiYeri.trim(),
      konuEtiketi: taslak.konuEtiketi.trim() || "Genel",
    };

    onDegistir(
      sorular.map((s) => (s.geciciId === guncel.geciciId ? guncel : s))
    );
    setDuzenlenenId(null);
    setTaslak(null);
    setDuzenlemeHatasi("");
  };

  const secenekGuncelle = (indeks: number, yeniDeger: string) => {
    if (!taslak) return;
    const eskiDeger = taslak.secenekler[indeks];
    const yeniSecenekler = [...taslak.secenekler] as [
      string,
      string,
      string,
      string
    ];
    yeniSecenekler[indeks] = yeniDeger;
    const yeniDogru =
      taslak.dogruCevap === eskiDeger ? yeniDeger : taslak.dogruCevap;
    setTaslak({
      ...taslak,
      secenekler: yeniSecenekler,
      dogruCevap: yeniDogru,
    });
  };

  if (sorular.length === 0) return null;

  return (
    <section className="mt-8 space-y-4">
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
        <div>
          <p className="font-semibold">Gözden Geçirme Ekranı</p>
          <p className="mt-0.5 text-amber-800">
            Sorular onaylanmadan soru bankasına kaydedilmez. Kaydedilmeyen
            sorular sayfadan çıkıldığında silinir.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            İncelenecek Sorular ({sorular.length})
          </h2>
          <p className="text-sm text-slate-600">
            {onaylananSayisi} / {sorular.length} soru onaylandı
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={hepsiniOnayla}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Tümünü Onayla
          </button>
          <button
            type="button"
            onClick={onTemizle}
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100"
          >
            Listeyi Temizle
          </button>
          <button
            type="button"
            disabled={onaylananSayisi === 0}
            onClick={onOnaylananlariKaydet}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            Onaylananları Bankaya Kaydet ({onaylananSayisi})
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {sorular.map((soru, index) => {
          const duzenleniyor = duzenlenenId === soru.geciciId && taslak;

          if (duzenleniyor) {
            return (
              <div
                key={soru.geciciId}
                className="rounded-xl border-2 border-indigo-300 bg-white p-5 shadow-sm space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-indigo-900">
                    Soru #{index + 1} Düzenleniyor
                  </h3>
                  <button
                    type="button"
                    onClick={duzenlemeIptal}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {duzenlemeHatasi && (
                  <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 border border-rose-200">
                    {duzenlemeHatasi}
                  </p>
                )}

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Soru Metni
                  </label>
                  <textarea
                    rows={2}
                    value={taslak.soru}
                    onChange={(e) =>
                      setTaslak({ ...taslak, soru: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {taslak.secenekler.map((secenek, sIdx) => (
                    <div key={sIdx}>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        {HARFLER[sIdx]} Seçeneği
                      </label>
                      <input
                        type="text"
                        value={secenek}
                        onChange={(e) => secenekGuncelle(sIdx, e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Doğru Cevap
                    </label>
                    <select
                      value={taslak.dogruCevap}
                      onChange={(e) =>
                        setTaslak({ ...taslak, dogruCevap: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
                    >
                      {taslak.secenekler.map((secenek, sIdx) => (
                        <option key={sIdx} value={secenek}>
                          {HARFLER[sIdx]}) {secenek || "(boş)"}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Zorluk
                    </label>
                    <select
                      value={taslak.zorluk}
                      onChange={(e) =>
                        setTaslak({
                          ...taslak,
                          zorluk: e.target.value as Zorluk,
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
                    >
                      {ZORLUK_SECENEKLERI.map((z) => (
                        <option key={z.value} value={z.value}>
                          {z.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Belgedeki Yeri
                    </label>
                    <input
                      type="text"
                      value={taslak.belgedekiYeri}
                      onChange={(e) =>
                        setTaslak({ ...taslak, belgedekiYeri: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Konu Etiketi
                    </label>
                    <input
                      type="text"
                      value={taslak.konuEtiketi}
                      onChange={(e) =>
                        setTaslak({ ...taslak, konuEtiketi: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Sınıf Seviyesi
                    </label>
                    <select
                      value={taslak.sinifSeviyesi}
                      onChange={(e) =>
                        setTaslak({ ...taslak, sinifSeviyesi: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="">Seçilmedi</option>
                      {SINIF_SEVIYELERI.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Açıklama
                  </label>
                  <input
                    type="text"
                    value={taslak.aciklama}
                    onChange={(e) =>
                      setTaslak({ ...taslak, aciklama: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={duzenlemeIptal}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="button"
                    onClick={duzenlemeKaydet}
                    className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                  >
                    Değişiklikleri Kaydet
                  </button>
                </div>
              </div>
            );
          }

          return (
            <article
              key={soru.geciciId}
              className={`rounded-xl border bg-white p-5 shadow-sm transition ${
                soru.onaylandi
                  ? "border-emerald-300 ring-1 ring-emerald-200"
                  : "border-slate-200"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-500">
                    #{index + 1}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
                      ZORLUK_RENK[soru.zorluk]
                    }`}
                  >
                    {soru.zorluk}
                  </span>
                  {soru.konuEtiketi && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                      {soru.konuEtiketi}
                    </span>
                  )}
                  {soru.sinifSeviyesi && (
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                      {soru.sinifSeviyesi}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onayToggle(soru.geciciId)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      soru.onaylandi
                        ? "bg-emerald-600 text-white hover:bg-emerald-700"
                        : "border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    {soru.onaylandi ? "Onaylandı" : "Onayla"}
                  </button>
                  <button
                    type="button"
                    onClick={() => duzenlemeBaslat(soru)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Düzenle
                  </button>
                  <button
                    type="button"
                    onClick={() => sil(soru.geciciId)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Sil
                  </button>
                </div>
              </div>

              <h3 className="text-base font-semibold text-slate-900 mb-3">
                {soru.soru}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                {soru.secenekler.map((secenek, sIdx) => {
                  const dogruMu = secenek === soru.dogruCevap;
                  return (
                    <div
                      key={sIdx}
                      className={`rounded-lg border px-3 py-2 text-sm flex items-center gap-2 ${
                        dogruMu
                          ? "border-emerald-400 bg-emerald-50 font-semibold text-emerald-900"
                          : "border-slate-200 bg-slate-50 text-slate-700"
                      }`}
                    >
                      <span
                        className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          dogruMu
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {HARFLER[sIdx]}
                      </span>
                      <span>{secenek}</span>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700 space-y-1 border border-slate-100">
                <p>
                  <span className="font-medium text-slate-900">Açıklama:</span>{" "}
                  {soru.aciklama}
                </p>
                <p className="flex items-center gap-1.5 text-xs text-slate-500">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>
                    <strong className="font-medium text-slate-700">
                      Belgedeki yeri:
                    </strong>{" "}
                    {soru.belgedekiYeri}
                  </span>
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
