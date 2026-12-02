"use client";

import { useEffect, useState } from "react";
import {
  FileUp,
  Database,
  HardDriveDownload,
  Trophy,
  CheckCircle2,
  AlertTriangle,
  LogOut,
  Loader2,
  User,
} from "lucide-react";
import { IncelemeSorusu, Sekme, Soru } from "@/lib/types";
import {
  ayniSoruVarMi,
  sorulariKaydet as localSorulariKaydet,
  sorulariYukle as localSorulariYukle,
  yeniIdOlustur,
} from "@/lib/storage";
import AuthEkrani, { KullaniciBilgi } from "@/components/AuthEkrani";
import BelgedenSoruCikar from "@/components/BelgedenSoruCikar";
import GozdenGecirmeEkrani from "@/components/GozdenGecirmeEkrani";
import SoruBankasi from "@/components/SoruBankasi";
import YedeklemeEkrani from "@/components/YedeklemeEkrani";
import YarismaEkrani from "@/components/YarismaEkrani";

export default function HomePage() {
  const [oturumKontrol, setOturumKontrol] = useState(true);
  const [kullanici, setKullanici] = useState<KullaniciBilgi | null>(null);

  const [aktifSekme, setAktifSekme] = useState<Sekme>("cikar");
  const [banka, setBanka] = useState<Soru[]>([]);
  const [yerelEskiSorular, setYerelEskiSorular] = useState<Soru[]>([]);
  const [incelemeSorulari, setIncelemeSorulari] = useState<IncelemeSorusu[]>(
    []
  );
  const [bildirim, setBildirim] = useState<{
    tur: "basari" | "uyari";
    mesaj: string;
  } | null>(null);

  const bankayiVeritabanindanYukle = async () => {
    try {
      const res = await fetch("/api/sorular");
      if (res.ok) {
        const veri = await res.json();
        if (Array.isArray(veri.sorular)) {
          setBanka(veri.sorular);
        }
      }
    } catch {
      // Sessiz geç
    }
  };

  useEffect(() => {
    const baslat = async () => {
      try {
        const res = await fetch("/api/auth/ben");
        const veri = await res.json().catch(() => ({}));
        if (veri.kullanici) {
          setKullanici(veri.kullanici);
          await bankayiVeritabanindanYukle();
        }
      } finally {
        setOturumKontrol(false);
      }
    };
    baslat();
    setYerelEskiSorular(localSorulariYukle());
  }, []);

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

  const cikisYap = async () => {
    await fetch("/api/auth/cikis", { method: "POST" });
    setKullanici(null);
    setBanka([]);
    setIncelemeSorulari([]);
    setBildirim(null);
  };

  const yerelSorulariAktar = async () => {
    if (yerelEskiSorular.length === 0) return;
    const aktarilacaklar = yerelEskiSorular.filter(
      (s) => !ayniSoruVarMi(banka, s.soru)
    );
    if (aktarilacaklar.length > 0) {
      const res = await fetch("/api/sorular", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sorular: aktarilacaklar }),
      });
      if (res.ok) {
        await bankayiVeritabanindanYukle();
        localSorulariKaydet([]);
        setYerelEskiSorular([]);
        setBildirim({
          tur: "basari",
          mesaj: `${aktarilacaklar.length} yerel soru hesabınızın veritabanına aktarıldı.`,
        });
      }
    } else {
      localSorulariKaydet([]);
      setYerelEskiSorular([]);
    }
  };

  const onaylananlariBankayaKaydet = async () => {
    const onaylananlar = incelemeSorulari.filter((s) => s.onaylandi);
    if (onaylananlar.length === 0) return;

    const eklenecekler: Soru[] = [];
    let tekrarSayisi = 0;
    const kontrolListesi = [...banka];

    for (const s of onaylananlar) {
      if (ayniSoruVarMi(kontrolListesi, s.soru)) {
        tekrarSayisi += 1;
        continue;
      }
      const yeniSoru: Soru = {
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
      };
      eklenecekler.push(yeniSoru);
      kontrolListesi.unshift(yeniSoru);
    }

    if (eklenecekler.length > 0) {
      const res = await fetch("/api/sorular", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sorular: eklenecekler }),
      });
      if (!res.ok) {
        setBildirim({
          tur: "uyari",
          mesaj: "Sorular veritabanına kaydedilirken bir hata oluştu.",
        });
        return;
      }
      const veri = await res.json();
      const kayitlilar: Soru[] = Array.isArray(veri.sorular)
        ? veri.sorular
        : eklenecekler;
      setBanka((onceki) => [...kayitlilar, ...onceki]);
    }

    setIncelemeSorulari((onceki) => onceki.filter((s) => !s.onaylandi));

    if (tekrarSayisi > 0) {
      setBildirim({
        tur: "uyari",
        mesaj: `${eklenecekler.length} soru bankaya kaydedildi. ${tekrarSayisi} soru aynı metinle bankada zaten bulunduğu için eklenmedi.`,
      });
    } else {
      setBildirim({
        tur: "basari",
        mesaj: `${eklenecekler.length} onaylanan soru başarıyla veritabanına kaydedildi.`,
      });
    }
  };

  const tekSoruEkle = async (yeni: Soru) => {
    const res = await fetch("/api/sorular", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sorular: [yeni] }),
    });
    if (res.ok) {
      const veri = await res.json();
      const eklenen = veri.sorular?.[0] || yeni;
      setBanka((onceki) => [eklenen, ...onceki]);
    }
  };

  const tekSoruGuncelle = async (guncel: Soru) => {
    const res = await fetch(`/api/sorular/${guncel.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(guncel),
    });
    if (res.ok) {
      setBanka((onceki) =>
        onceki.map((s) => (s.id === guncel.id ? guncel : s))
      );
    }
  };

  const tekSoruSil = async (id: string) => {
    const res = await fetch(`/api/sorular/${id}`, { method: "DELETE" });
    if (res.ok) {
      setBanka((onceki) => onceki.filter((s) => s.id !== id));
    }
  };

  const sorulariIncelemeyeAl = (yeniler: IncelemeSorusu[]) => {
    setIncelemeSorulari((onceki) => [...yeniler, ...onceki]);
    setBildirim(null);
  };

  if (oturumKontrol) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!kullanici) {
    return (
      <AuthEkrani
        onGirisBasarili={async (k) => {
          setKullanici(k);
          await bankayiVeritabanindanYukle();
        }}
      />
    );
  }

  const menuOgeleri: {
    id: Sekme;
    baslik: string;
    ikon: React.ReactNode;
    rozet?: number;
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
      baslik: "Yarışma",
      ikon: <Trophy className="h-4 w-4" />,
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
                    onClick={() => {
                      setAktifSekme(oge.id);
                      setBildirim(null);
                    }}
                    className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                      aktif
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

            <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                <User className="h-3.5 w-3.5 text-indigo-600" />
                {kullanici.adSoyad}
              </span>
              <button
                type="button"
                onClick={cikisYap}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
                title="Çıkış Yap"
              >
                <LogOut className="h-3.5 w-3.5" />
                Çıkış
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-6">
        {yerelEskiSorular.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-900">
            <span>
              Tarayıcınızda önceden kaydedilmiş{" "}
              <strong>{yerelEskiSorular.length}</strong> soru bulundu.
              Hesabınızın veritabanına aktarmak ister misiniz?
            </span>
            <button
              type="button"
              onClick={yerelSorulariAktar}
              className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Veritabanına Aktar
            </button>
          </div>
        )}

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
            onEkle={tekSoruEkle}
            onGuncelle={tekSoruGuncelle}
            onSil={tekSoruSil}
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

        {aktifSekme === "yarisma" && <YarismaEkrani sorular={banka} />}
      </main>
    </div>
  );
}
