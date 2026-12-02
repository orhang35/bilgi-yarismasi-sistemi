"use client";

import { useState } from "react";
import { LogIn, UserPlus, AlertCircle, Loader2, BookOpenCheck } from "lucide-react";

export interface KullaniciBilgi {
  id: string;
  adSoyad: string;
  eposta: string;
}

interface AuthEkraniProps {
  onGirisBasarili: (kullanici: KullaniciBilgi) => void;
}

export default function AuthEkrani({ onGirisBasarili }: AuthEkraniProps) {
  const [mod, setMod] = useState<"giris" | "kayit">("giris");
  const [adSoyad, setAdSoyad] = useState("");
  const [eposta, setEposta] = useState("");
  const [sifre, setSifre] = useState("");
  const [sifreTekrar, setSifreTekrar] = useState("");
  const [yukleniyor, setYukleniyor] = useState(false);
  const [hata, setHata] = useState("");

  const gonder = async (e: React.FormEvent) => {
    e.preventDefault();
    setHata("");

    if (mod === "kayit") {
      if (adSoyad.trim().length < 2) {
        setHata("Lütfen adınızı ve soyadınızı girin.");
        return;
      }
      if (sifre.length < 6) {
        setHata("Şifre en az 6 karakter olmalıdır.");
        return;
      }
      if (sifre !== sifreTekrar) {
        setHata("Şifreler birbiriyle eşleşmiyor.");
        return;
      }
    }

    setYukleniyor(true);
    try {
      const uc = mod === "giris" ? "/api/auth/giris" : "/api/auth/kayit";
      const payload =
        mod === "giris"
          ? { eposta, sifre }
          : { adSoyad, eposta, sifre };

      const res = await fetch(uc, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const veri = await res.json().catch(() => ({}));
      if (!res.ok) {
        setHata(veri.hata || "İşlem başarısız oldu.");
        return;
      }

      if (veri.kullanici) {
        onGirisBasarili(veri.kullanici);
      }
    } catch {
      setHata("Sunucuya bağlanılamadı. Lütfen tekrar deneyin.");
    } finally {
      setYukleniyor(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 via-indigo-50/40 to-slate-100 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-lg">
        <div className="text-center mb-6">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <BookOpenCheck className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            Bilgi Yarışması Sistemi
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Öğretmen soru bankası ve sınıf içi yarışma paneli
          </p>
        </div>

        <div className="grid grid-cols-2 rounded-lg bg-slate-100 p-1 mb-6">
          <button
            type="button"
            onClick={() => {
              setMod("giris");
              setHata("");
            }}
            className={`rounded-md py-2 text-sm font-semibold transition ${
              mod === "giris"
                ? "bg-white text-indigo-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Giriş Yap
          </button>
          <button
            type="button"
            onClick={() => {
              setMod("kayit");
              setHata("");
            }}
            className={`rounded-md py-2 text-sm font-semibold transition ${
              mod === "kayit"
                ? "bg-white text-indigo-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Kayıt Ol
          </button>
        </div>

        {hata && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{hata}</span>
          </div>
        )}

        <form onSubmit={gonder} className="space-y-4">
          {mod === "kayit" && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Ad Soyad
              </label>
              <input
                type="text"
                required
                value={adSoyad}
                onChange={(e) => setAdSoyad(e.target.value)}
                placeholder="Örn: Ayşe Yılmaz"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              E-posta
            </label>
            <input
              type="email"
              required
              value={eposta}
              onChange={(e) => setEposta(e.target.value)}
              placeholder="ornek@okul.k12.tr"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Şifre
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={sifre}
              onChange={(e) => setSifre(e.target.value)}
              placeholder="En az 6 karakter"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {mod === "kayit" && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Şifre Tekrar
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={sifreTekrar}
                onChange={(e) => setSifreTekrar(e.target.value)}
                placeholder="Şifrenizi tekrar girin"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={yukleniyor}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
          >
            {yukleniyor ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                İşleniyor...
              </>
            ) : mod === "giris" ? (
              <>
                <LogIn className="h-4 w-4" />
                Giriş Yap
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
                Hesap Oluştur
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
