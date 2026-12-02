"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Play,
  RotateCcw,
  Trophy,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Users,
} from "lucide-react";
import { Soru, ZORLUK_SECENEKLERI } from "@/lib/types";

interface YarismaEkraniProps {
  sorular: Soru[];
}

const HARFLER = ["A", "B", "C", "D"];
const TAKIM_ADLARI = ["Takım A", "Takım B", "Takım C", "Takım D"];

function karistir<T>(dizi: T[]): T[] {
  const kopya = [...dizi];
  for (let i = kopya.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [kopya[i], kopya[j]] = [kopya[j], kopya[i]];
  }
  return kopya;
}

export default function YarismaEkrani({ sorular }: YarismaEkraniProps) {
  const [seciliKonu, setSeciliKonu] = useState("TUMU");
  const [seciliZorluk, setSeciliZorluk] = useState("TUMU");
  const [soruLimiti, setSoruLimiti] = useState(10);
  const [sureSaniye, setSureSaniye] = useState(30);
  const [takimSayisi, setTakimSayisi] = useState(2);

  const [asama, setAsama] = useState<"kurulum" | "oyun" | "sonuc">("kurulum");
  const [yarismaSorulari, setYarismaSorulari] = useState<Soru[]>([]);
  const [mevcutIndeks, setMevcutIndeks] = useState(0);
  const [secilenCevap, setSecilenCevap] = useState<string | null>(null);
  const [kalanSure, setKalanSure] = useState<number>(30);
  const [sureDoldu, setSureDoldu] = useState(false);
  const [dogruSayisi, setDogruSayisi] = useState(0);
  const [takimPuanlari, setTakimPuanlari] = useState<number[]>([0, 0]);

  const konuEtiketleri = useMemo(() => {
    const set = new Set<string>();
    sorular.forEach((s) => {
      if (s.konuEtiketi) set.add(s.konuEtiketi);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "tr"));
  }, [sorular]);

  const uygunSorular = useMemo(() => {
    return sorular.filter((s) => {
      if (seciliKonu !== "TUMU" && s.konuEtiketi !== seciliKonu) return false;
      if (seciliZorluk !== "TUMU" && s.zorluk !== seciliZorluk) return false;
      return true;
    });
  }, [sorular, seciliKonu, seciliZorluk]);

  const aktifSoru = yarismaSorulari[mevcutIndeks];
  const aktifTakimIndeks = takimSayisi > 1 ? mevcutIndeks % takimSayisi : 0;

  useEffect(() => {
    if (
      asama !== "oyun" ||
      sureSaniye === 0 ||
      secilenCevap !== null ||
      sureDoldu
    ) {
      return;
    }

    if (kalanSure <= 0) {
      setSureDoldu(true);
      return;
    }

    const timer = window.setTimeout(() => {
      setKalanSure((s) => s - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [asama, sureSaniye, kalanSure, secilenCevap, sureDoldu]);

  const yarismayiBaslat = () => {
    if (uygunSorular.length === 0) return;
    const secilenler = karistir(uygunSorular).slice(
      0,
      Math.min(soruLimiti, uygunSorular.length)
    );
    setYarismaSorulari(secilenler);
    setMevcutIndeks(0);
    setSecilenCevap(null);
    setSureDoldu(false);
    setKalanSure(sureSaniye);
    setDogruSayisi(0);
    setTakimPuanlari(Array(takimSayisi).fill(0));
    setAsama("oyun");
  };

  const cevapSec = (secenek: string) => {
    if (secilenCevap !== null || sureDoldu || !aktifSoru) return;
    setSecilenCevap(secenek);
    if (secenek === aktifSoru.dogruCevap) {
      setDogruSayisi((d) => d + 1);
      setTakimPuanlari((onceki) => {
        const yeni = [...onceki];
        yeni[aktifTakimIndeks] = (yeni[aktifTakimIndeks] || 0) + 10;
        return yeni;
      });
    }
  };

  const sonrakiSoru = () => {
    if (mevcutIndeks + 1 >= yarismaSorulari.length) {
      setAsama("sonuc");
      return;
    }
    setMevcutIndeks((i) => i + 1);
    setSecilenCevap(null);
    setSureDoldu(false);
    setKalanSure(sureSaniye);
  };

  if (asama === "kurulum") {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Sınıf İçi Bilgi Yarışması
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Soru bankanızdaki sorulardan bir yarışma oluşturun ve akıllı tahta
            uyumlu ekranda sınıfınızla oynayın.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Konu Etiketi
            </label>
            <select
              value={seciliKonu}
              onChange={(e) => setSeciliKonu(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="TUMU">Tüm Konular</option>
              {konuEtiketleri.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Zorluk
            </label>
            <select
              value={seciliZorluk}
              onChange={(e) => setSeciliZorluk(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="TUMU">Tüm Zorluklar</option>
              {ZORLUK_SECENEKLERI.map((z) => (
                <option key={z.value} value={z.value}>
                  {z.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Soru Sayısı (Uygun: {uygunSorular.length})
            </label>
            <input
              type="number"
              min={1}
              max={Math.max(1, uygunSorular.length)}
              value={soruLimiti}
              onChange={(e) =>
                setSoruLimiti(Math.max(1, Number(e.target.value)))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Soru Başına Süre
            </label>
            <select
              value={sureSaniye}
              onChange={(e) => setSureSaniye(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value={0}>Süresiz</option>
              <option value={15}>15 saniye</option>
              <option value={30}>30 saniye</option>
              <option value={45}>45 saniye</option>
              <option value={60}>60 saniye</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Takım Sayısı
            </label>
            <select
              value={takimSayisi}
              onChange={(e) => setTakimSayisi(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value={1}>Tekil (Tüm Sınıf)</option>
              <option value={2}>2 Takım (Takım A - B)</option>
              <option value={3}>3 Takım (Takım A - B - C)</option>
              <option value={4}>4 Takım (Takım A - B - C - D)</option>
            </select>
          </div>
        </div>

        {uygunSorular.length === 0 ? (
          <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            Seçili kriterlere uygun soru bulunamadı. Önce Soru Bankasına soru
            ekleyin.
          </p>
        ) : (
          <button
            type="button"
            onClick={yarismayiBaslat}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 text-base font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <Play className="h-5 w-5" />
            Yarışmayı Başlat
          </button>
        )}
      </div>
    );
  }

  if (asama === "sonuc") {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm text-center space-y-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-600">
          <Trophy className="h-8 w-8" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Yarışma Tamamlandı!
          </h2>
          <p className="mt-1 text-slate-600">
            Toplam {yarismaSorulari.length} sorudan{" "}
            <strong className="text-emerald-700">{dogruSayisi}</strong> doğru
            cevap verildi.
          </p>
        </div>

        {takimSayisi > 1 && (
          <div className="mx-auto max-w-md grid grid-cols-2 gap-3">
            {takimPuanlari.map((puan, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <div className="text-sm font-medium text-slate-600">
                  {TAKIM_ADLARI[idx]}
                </div>
                <div className="mt-1 text-2xl font-bold text-indigo-700">
                  {puan} puan
                </div>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => setAsama("kurulum")}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <RotateCcw className="h-4 w-4" />
          Yeni Yarışma Başlat
        </button>
      </div>
    );
  }

  if (!aktifSoru) return null;

  const cevaplandi = secilenCevap !== null || sureDoldu;

  return (
    <div className="space-y-5">
      {/* Üst Bilgi Çubuğu */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-indigo-100 px-3 py-1 text-sm font-bold text-indigo-800">
            Soru {mevcutIndeks + 1} / {yarismaSorulari.length}
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 capitalize">
            {aktifSoru.zorluk}
          </span>
          {takimSayisi > 1 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
              <Users className="h-3.5 w-3.5" />
              Sıra: {TAKIM_ADLARI[aktifTakimIndeks]}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {sureSaniye > 0 && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-sm font-bold ${
                kalanSure <= 5
                  ? "bg-rose-100 text-rose-700"
                  : "bg-slate-100 text-slate-800"
              }`}
            >
              <Clock className="h-4 w-4" />
              {kalanSure} sn
            </span>
          )}
          <button
            type="button"
            onClick={() => setAsama("kurulum")}
            className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Bitir
          </button>
        </div>
      </div>

      {/* Takım Puanları */}
      {takimSayisi > 1 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {takimPuanlari.map((puan, idx) => (
            <div
              key={idx}
              className={`rounded-xl border p-3 text-center transition ${
                idx === aktifTakimIndeks
                  ? "border-indigo-400 bg-indigo-50 ring-1 ring-indigo-300"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="text-xs font-semibold text-slate-600">
                {TAKIM_ADLARI[idx]}
              </div>
              <div className="text-lg font-bold text-slate-900">
                {puan} puan
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Soru Kartı */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <h3 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
          {aktifSoru.soru}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {aktifSoru.secenekler.map((secenek, idx) => {
            const dogruMu = secenek === aktifSoru.dogruCevap;
            const seciliMi = secenek === secilenCevap;

            let stil =
              "border-slate-200 bg-slate-50 hover:border-indigo-400 hover:bg-indigo-50 text-slate-900";
            if (cevaplandi) {
              if (dogruMu) {
                stil =
                  "border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold ring-2 ring-emerald-200";
              } else if (seciliMi) {
                stil =
                  "border-rose-400 bg-rose-50 text-rose-900 ring-2 ring-rose-200";
              } else {
                stil = "border-slate-200 bg-slate-50 text-slate-400";
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={cevaplandi}
                onClick={() => cevapSec(secenek)}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left text-base transition ${stil}`}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white border border-slate-300 text-sm font-bold text-slate-800">
                  {HARFLER[idx]}
                </span>
                <span className="flex-1">{secenek}</span>
                {cevaplandi && dogruMu && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                )}
                {cevaplandi && seciliMi && !dogruMu && (
                  <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
                )}
              </button>
            );
          })}
        </div>

        {cevaplandi && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900">
                {sureDoldu
                  ? "Süre doldu!"
                  : secilenCevap === aktifSoru.dogruCevap
                  ? "Doğru cevap!"
                  : "Yanlış cevap."}
              </p>
              <p className="text-sm text-slate-700">{aktifSoru.aciklama}</p>
            </div>
            <button
              type="button"
              onClick={sonrakiSoru}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {mevcutIndeks + 1 >= yarismaSorulari.length
                ? "Sonuçları Gör"
                : "Sonraki Soru"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
