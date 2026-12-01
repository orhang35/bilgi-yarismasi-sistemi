"use client";

import { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  X,
  AlertTriangle,
  Database,
} from "lucide-react";
import {
  SINIF_SEVIYELERI,
  Soru,
  Zorluk,
  ZORLUK_SECENEKLERI,
} from "@/lib/types";
import { ayniSoruVarMi, yeniIdOlustur } from "@/lib/storage";

interface SoruBankasiProps {
  sorular: Soru[];
  onEkle: (yeniSoru: Soru) => void;
  onGuncelle: (guncelSoru: Soru) => void;
  onSil: (id: string) => void;
}

const HARFLER = ["A", "B", "C", "D"];

const ZORLUK_RENK: Record<Zorluk, string> = {
  kolay: "bg-emerald-100 text-emerald-800",
  orta: "bg-amber-100 text-amber-800",
  zor: "bg-rose-100 text-rose-800",
};

interface FormVerisi {
  id?: string;
  soru: string;
  secenekler: [string, string, string, string];
  dogruCevap: string;
  aciklama: string;
  zorluk: Zorluk;
  belgedekiYeri: string;
  konuEtiketi: string;
  sinifSeviyesi: string;
}

const BOS_FORM: FormVerisi = {
  soru: "",
  secenekler: ["", "", "", ""],
  dogruCevap: "",
  aciklama: "",
  zorluk: "orta",
  belgedekiYeri: "Elle eklendi",
  konuEtiketi: "",
  sinifSeviyesi: "7. Sınıf",
};

export default function SoruBankasi({
  sorular,
  onEkle,
  onGuncelle,
  onSil,
}: SoruBankasiProps) {
  const [arama, setArama] = useState("");
  const [seciliKonu, setSeciliKonu] = useState("HEPSI");
  const [seciliZorluk, setSeciliZorluk] = useState<string>("HEPSI");

  const [formAcik, setFormAcik] = useState(false);
  const [form, setForm] = useState<FormVerisi>(BOS_FORM);
  const [formHatasi, setFormHatasi] = useState("");
  const [tekrarOnayi, setTekrarOnayi] = useState(false);

  const konuEtiketleri = useMemo(() => {
    const set = new Set<string>();
    sorular.forEach((s) => {
      if (s.konuEtiketi) set.add(s.konuEtiketi);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "tr"));
  }, [sorular]);

  const suzulenSorular = useMemo(() => {
    const q = arama.trim().toLocaleLowerCase("tr-TR");
    return sorular.filter((s) => {
      if (seciliKonu !== "HEPSI" && s.konuEtiketi !== seciliKonu) return false;
      if (seciliZorluk !== "HEPSI" && s.zorluk !== seciliZorluk) return false;
      if (!q) return true;
      return (
        s.soru.toLocaleLowerCase("tr-TR").includes(q) ||
        s.aciklama.toLocaleLowerCase("tr-TR").includes(q) ||
        s.konuEtiketi.toLocaleLowerCase("tr-TR").includes(q) ||
        s.belgedekiYeri.toLocaleLowerCase("tr-TR").includes(q) ||
        s.secenekler.some((sec) => sec.toLocaleLowerCase("tr-TR").includes(q))
      );
    });
  }, [sorular, arama, seciliKonu, seciliZorluk]);

  const yeniSoruAc = () => {
    setForm(BOS_FORM);
    setFormHatasi("");
    setTekrarOnayi(false);
    setFormAcik(true);
  };

  const duzenleAc = (s: Soru) => {
    setForm({
      id: s.id,
      soru: s.soru,
      secenekler: [...s.secenekler] as [string, string, string, string],
      dogruCevap: s.dogruCevap,
      aciklama: s.aciklama,
      zorluk: s.zorluk,
      belgedekiYeri: s.belgedekiYeri,
      konuEtiketi: s.konuEtiketi,
      sinifSeviyesi: s.sinifSeviyesi,
    });
    setFormHatasi("");
    setTekrarOnayi(false);
    setFormAcik(true);
  };

  const secenekDegistir = (indeks: number, yeniDeger: string) => {
    const eski = form.secenekler[indeks];
    const yeniSecenekler = [...form.secenekler] as [
      string,
      string,
      string,
      string
    ];
    yeniSecenekler[indeks] = yeniDeger;
    let yeniDogru = form.dogruCevap;
    if (form.dogruCevap === eski || !form.dogruCevap) {
      yeniDogru = yeniDeger;
    }
    setForm({ ...form, secenekler: yeniSecenekler, dogruCevap: yeniDogru });
  };

  const ayniMetinMevcut = useMemo(() => {
    if (!form.soru.trim()) return false;
    return ayniSoruVarMi(sorular, form.soru, form.id);
  }, [sorular, form.soru, form.id]);

  const formKaydet = (e: React.FormEvent) => {
    e.preventDefault();
    setFormHatasi("");

    const temizSoru = form.soru.trim();
    const temizSecenekler = form.secenekler.map((s) => s.trim()) as [
      string,
      string,
      string,
      string
    ];
    const temizDogru = form.dogruCevap.trim();
    const temizAciklama = form.aciklama.trim();
    const temizYer = form.belgedekiYeri.trim();
    const temizKonu = form.konuEtiketi.trim() || "Genel";

    if (!temizSoru) {
      setFormHatasi("Soru metni zorunludur.");
      return;
    }
    if (temizSecenekler.some((s) => !s)) {
      setFormHatasi("Tüm 4 seçenek doldurulmalıdır.");
      return;
    }
    if (!temizSecenekler.includes(temizDogru)) {
      setFormHatasi("Doğru cevap seçeneklerden biri olarak seçilmelidir.");
      return;
    }
    if (!temizAciklama) {
      setFormHatasi("Açıklama zorunludur.");
      return;
    }
    if (!temizYer) {
      setFormHatasi("Belgedeki yeri zorunludur.");
      return;
    }

    if (ayniMetinMevcut && !tekrarOnayi) {
      setFormHatasi(
        "Aynı soru metni bankada zaten var! Yine de kaydetmek için aşağıdaki onay kutusunu işaretleyin."
      );
      return;
    }

    if (form.id) {
      const mevcut = sorular.find((s) => s.id === form.id);
      onGuncelle({
        id: form.id,
        soru: temizSoru,
        secenekler: temizSecenekler,
        dogruCevap: temizDogru,
        aciklama: temizAciklama,
        zorluk: form.zorluk,
        belgedekiYeri: temizYer,
        konuEtiketi: temizKonu,
        sinifSeviyesi: form.sinifSeviyesi,
        olusturmaTarihi: mevcut?.olusturmaTarihi || new Date().toISOString(),
      });
    } else {
      onEkle({
        id: yeniIdOlustur(),
        soru: temizSoru,
        secenekler: temizSecenekler,
        dogruCevap: temizDogru,
        aciklama: temizAciklama,
        zorluk: form.zorluk,
        belgedekiYeri: temizYer,
        konuEtiketi: temizKonu,
        sinifSeviyesi: form.sinifSeviyesi,
        olusturmaTarihi: new Date().toISOString(),
      });
    }

    setFormAcik(false);
    setForm(BOS_FORM);
    setTekrarOnayi(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Soru Bankası</h2>
          <p className="text-sm text-slate-600">
            Toplam {sorular.length} soru kayıtlı (gösterilen:{" "}
            {suzulenSorular.length})
          </p>
        </div>
        <button
          type="button"
          onClick={yeniSoruAc}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Yeni Soru
        </button>
      </div>

      {/* Filtreler */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={arama}
            onChange={(e) => setArama(e.target.value)}
            placeholder="Soru, seçenek veya açıklama ara..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <select
          value={seciliKonu}
          onChange={(e) => setSeciliKonu(e.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        >
          <option value="HEPSI">Tüm Konu Etiketleri</option>
          {konuEtiketleri.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>

        <select
          value={seciliZorluk}
          onChange={(e) => setSeciliZorluk(e.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        >
          <option value="HEPSI">Tüm Zorluklar</option>
          {ZORLUK_SECENEKLERI.map((z) => (
            <option key={z.value} value={z.value}>
              {z.label}
            </option>
          ))}
        </select>
      </div>

      {/* Tablo */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {suzulenSorular.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 px-4 text-center">
            <Database className="h-10 w-10 text-slate-300 mb-3" />
            <p className="text-sm font-medium text-slate-700">
              {sorular.length === 0
                ? "Soru bankanızda henüz soru yok."
                : "Seçilen filtrelere uygun soru bulunamadı."}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Belgeden soru çıkarabilir, JSON içe aktarabilir veya &quot;Yeni
              Soru&quot; düğmesiyle elle ekleyebilirsiniz.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3">Soru ve Seçenekler</th>
                  <th className="px-4 py-3">Konu / Sınıf</th>
                  <th className="px-4 py-3">Zorluk</th>
                  <th className="px-4 py-3">Belgedeki Yeri</th>
                  <th className="px-4 py-3 text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {suzulenSorular.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70 align-top">
                    <td className="px-4 py-3 max-w-md">
                      <p className="font-medium text-slate-900">{s.soru}</p>
                      <ul className="mt-1.5 space-y-0.5 text-xs text-slate-600">
                        {s.secenekler.map((sec, idx) => (
                          <li
                            key={idx}
                            className={
                              sec === s.dogruCevap
                                ? "font-semibold text-emerald-700"
                                : ""
                            }
                          >
                            {HARFLER[idx]}) {sec}
                            {sec === s.dogruCevap ? " ✓" : ""}
                          </li>
                        ))}
                      </ul>
                      <p className="mt-1.5 text-xs text-slate-500">
                        <strong className="text-slate-700">Açıklama:</strong>{" "}
                        {s.aciklama}
                      </p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-medium text-slate-800">
                        {s.konuEtiketi || "Genel"}
                      </div>
                      {s.sinifSeviyesi && (
                        <div className="text-xs text-slate-500">
                          {s.sinifSeviyesi}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                          ZORLUK_RENK[s.zorluk]
                        }`}
                      >
                        {s.zorluk}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {s.belgedekiYeri}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => duzenleAc(s)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-indigo-600"
                          title="Düzenle"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                "Bu soruyu bankadan silmek istediğinize emin misiniz?"
                              )
                            ) {
                              onSil(s.id);
                            }
                          }}
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          title="Sil"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Yeni Soru / Düzenle Modalı */}
      {formAcik && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {form.id ? "Soruyu Düzenle" : "Yeni Soru Ekle"}
              </h3>
              <button
                type="button"
                onClick={() => setFormAcik(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formHatasi && (
              <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                {formHatasi}
              </div>
            )}

            {ayniMetinMevcut && (
              <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 space-y-2">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                  <span>
                    Uyarı: Bu soru metni soru bankasında zaten bulunuyor.
                  </span>
                </div>
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tekrarOnayi}
                    onChange={(e) => setTekrarOnayi(e.target.checked)}
                    className="rounded border-amber-400"
                  />
                  Aynı soru metniyle yine de kaydetmek istiyorum.
                </label>
              </div>
            )}

            <form onSubmit={formKaydet} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Soru Metni
                </label>
                <textarea
                  rows={2}
                  value={form.soru}
                  onChange={(e) => setForm({ ...form, soru: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {form.secenekler.map((sec, idx) => (
                  <div key={idx}>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      {HARFLER[idx]} Seçeneği
                    </label>
                    <input
                      type="text"
                      value={sec}
                      onChange={(e) => secenekDegistir(idx, e.target.value)}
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
                    value={form.dogruCevap}
                    onChange={(e) =>
                      setForm({ ...form, dogruCevap: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="">Seçiniz</option>
                    {form.secenekler.map((sec, idx) => (
                      <option key={idx} value={sec} disabled={!sec.trim()}>
                        {HARFLER[idx]}) {sec || "(boş)"}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Zorluk
                  </label>
                  <select
                    value={form.zorluk}
                    onChange={(e) =>
                      setForm({ ...form, zorluk: e.target.value as Zorluk })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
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
                    value={form.belgedekiYeri}
                    onChange={(e) =>
                      setForm({ ...form, belgedekiYeri: e.target.value })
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
                    value={form.konuEtiketi}
                    onChange={(e) =>
                      setForm({ ...form, konuEtiketi: e.target.value })
                    }
                    placeholder="Örn: 7. sınıf Fen, Kuvvet ve Enerji"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Sınıf Seviyesi
                  </label>
                  <select
                    value={form.sinifSeviyesi}
                    onChange={(e) =>
                      setForm({ ...form, sinifSeviyesi: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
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
                  value={form.aciklama}
                  onChange={(e) =>
                    setForm({ ...form, aciklama: e.target.value })
                  }
                  placeholder="Tek cümlelik açıklama"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormAcik(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  {form.id ? "Güncelle" : "Bankaya Ekle"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
