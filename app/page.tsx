"use client";

import { useEffect, useState } from "react";
import {
  FileUp,
  Database,
  HardDriveDownload,
  Trophy,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { IncelemeSorusu, Sekme, Soru } from "@/lib/types";
import {
  ayniSoruVarMi,
  sorulariKaydet,
  sorulariYukle,
  yeniIdOlustur,
} from "@/lib/storage";
import BelgedenSoruCikar from "@/components/BelgedenSoruCikar";
import GozdenGecirmeEkrani from "@/components/GozdenGecirmeEkrani";
import SoruBankasi from "@/components/SoruBankasi";
import YedeklemeEkrani from "@/components/YedeklemeEkrani";

export default function HomePage() {
  const [aktifSekme, setAktifSekme] = useState<Sekme>("cikar");
  const [banka, setBanka] = useState<Soru[]>([]);
  const [yuklendi, setYuklendi] = useState(false);
  const [incelemeSorulari, setIncelemeSorulari] = useState<IncelemeSorusu[]>(
    []
  );
  const [bildirim, setBildirim] = useState<{
    tur: "basari" | "uyari";
    mesaj: string;
  } | null>(null);

  useEffect(() => {
    setBanka(sorulariYukle());
    setYuklendi(true);
  }, []);

  useEffect(() => {
    if (yuklendi) {
      sorulariKaydet(banka);
    }
  }, [banka, yuklendi]);

  // Kaydedilmeyen inceleme soruları varken sayfadan çıkarken uyar
  useEffect(() => {
    if (incelemeSorulari.length === 0) return;

    const uyariVer = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue =
        "Kaydedilmemiş sorularınız var. Sayfadan çıkarsanız bu sorular silinecektir.";
    };

    window.addEventListener("beforeunload", uyariVer);
    return () => window.removeEventListener("beforeunload", uyariVer);
  }, [incelemeSorulari.length]);

  const onaylananlariBankayaKaydet = () => {
    const onaylananlar = incelemeSorulari.filter((s) => s.onaylandi);
    if (onaylananlar.length === 0) return;

    let eklenenSayisi = 0;
    let tekrarSayisi = 0;
    const yeniBanka = [...banka];

    for (const s of onaylananlar) {
      if (ayniSoruVarMi(yeniBanka, s.soru)) {
        tekrarSayisi += 1;
        continue;
      }
      yeniBanka.unshift({
        id: yeniIdOlustur(),
        soru: s.soru,
        secenekler: s.secenekler,
        dogruCevap: s.dogruCevap,
        aciklama: s.aciklama,
        zorluk: s.zorluk,
        belgedekiYeri: s.belgedekiYeri,
        konuEtiketi: s.konuEtiketi || "Genel",
        sinifSeviyesi: s.sinifSeviyesi || "",
        olusturmaTarihi: new Date().toISOString(),
      });
      eklenenSayisi += 1;
    }

    setBanka(yeniBanka);
    // Onaylananları inceleme listesinden kaldır, onaylanmayanlar kalsın
    setIncelemeSorulari((onceki) => onceki.filter((s) => !s.onaylandi));

    if (tekrarSayisi > 0) {
      setBildirim({
        tur: "uyari",
        mesaj: `${eklenenSayisi} soru bankaya kaydedildi. ${tekrarSayisi} soru aynı metinle bankada zaten bulunduğu için eklenmedi.`,
      });
    } else {
      setBildirim({
        tur: "basari",
        mesaj: `${eklenenSayisi} onaylanan soru başarıyla soru bankasına kaydedildi.`,
      });
    }
  };

  const sorulariIncelemeyeAl = (yeniler: IncelemeSorusu[]) => {
    setIncelemeSorulari((onceki) => [...yeniler, ...onceki]);
    setBildirim(null);
  };

  const menuOgeleri: {
    id: Sekme;
    baslik: string;
    ikon: React.ReactNode;
    rozet?: number;
    pasif?: boolean;
  }[] = [
    {
      id: "cikar",
      baslik: "Belgeden Soru Çıkar",
      ikon: <FileUp className="h-4 w-4" />,
      rozet: incelemeSorulari.length > 0 ? incelemeSorulari.length : undefined,
    },
    {
      id: "banka",
      baslik: "Soru Bankası",
      ikon: <Database className="h-4 w-4" />,
      rozet: banka.length,
    },
    {
      id: "yedekleme",
      baslik: "Yedekleme",
      ikon: <HardDriveDownload className="h-4 w-4" />,
    },
    {
      id: "yarisma",
      baslik: "Yarışma (yakında)",
      ikon: <Trophy className="h-4 w-4" />,
      pasif: true,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-200 bg-white sticky top-0 z-30">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4 py-4">
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                Bilgi Yarışması Sistemi
              </h1>
              <p className="text-xs text-slate-500">
                Öğretmen Soru Hazırlama ve Yönetim Paneli
              </p>
            </div>

            <nav className="flex flex-wrap items-center gap-1.5">
              {menuOgeleri.map((oge) => {
                const aktif = aktifSekme === oge.id;
                return (
                  <button
                    key={oge.id}
                    type="button"
                    disabled={oge.pasif}
                    onClick={() => {
                      if (!oge.pasif) {
                        setAktifSekme(oge.id);
                        setBildirim(null);
                      }
                    }}
                    className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                      oge.pasif
                        ? "cursor-not-allowed bg-slate-100 text-slate-400"
                        : aktif
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {oge.ikon}
                    <span>{oge.baslik}</span>
                    {typeof oge.rozet === "number" && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          aktif
                            ? "bg-indigo-500 text-white"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {oge.rozet}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-6">
        {bildirim && (
          <div
            className={`mb-6 flex items-start justify-between gap-3 rounded-xl border p-4 text-sm ${
              bildirim.tur === "basari"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-amber-200 bg-amber-50 text-amber-900"
            }`}
          >
            <div className="flex items-start gap-2">
              {bildirim.tur === "basari" ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              ) : (
                <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
              )}
              <span>{bildirim.mesaj}</span>
            </div>
            <button
              type="button"
              onClick={() => setBildirim(null)}
              className="text-xs font-semibold underline"
            >
              Kapat
            </button>
          </div>
        )}

        {aktifSekme === "cikar" && (
          <>
            <BelgedenSoruCikar onSorularCikarildi={sorulariIncelemeyeAl} />
            <GozdenGecirmeEkrani
              sorular={incelemeSorulari}
              onDegistir={setIncelemeSorulari}
              onOnaylananlariKaydet={onaylananlariBankayaKaydet}
              onTemizle={() => {
                if (
                  window.confirm(
                    "Onaylanmamış tüm inceleme soruları silinecek. Devam edilsin mi?"
                  )
                ) {
                  setIncelemeSorulari([]);
                }
              }}
            />
          </>
        )}

        {aktifSekme === "banka" && (
          <SoruBankasi
            sorular={banka}
            onEkle={(yeni) => setBanka((onceki) => [yeni, ...onceki])}
            onGuncelle={(guncel) =>
              setBanka((onceki) =>
                onceki.map((s) => (s.id === guncel.id ? guncel : s))
              )
            }
            onSil={(id) =>
              setBanka((onceki) => onceki.filter((s) => s.id !== id))
            }
          />
        )}

        {aktifSekme === "yedekleme" && (
          <>
            <YedeklemeEkrani
              sorular={banka}
              onGozdenGecirmeyeGonder={(yeniler) => {
                sorulariIncelemeyeAl(yeniler);
              }}
            />
            <GozdenGecirmeEkrani
              sorular={incelemeSorulari}
              onDegistir={setIncelemeSorulari}
              onOnaylananlariKaydet={onaylananlariBankayaKaydet}
              onTemizle={() => {
                if (
                  window.confirm(
                    "Onaylanmamış tüm inceleme soruları silinecek. Devam edilsin mi?"
                  )
                ) {
                  setIncelemeSorulari([]);
                }
              }}
            />
          </>
        )}
      </main>
    </div>
  );
}
