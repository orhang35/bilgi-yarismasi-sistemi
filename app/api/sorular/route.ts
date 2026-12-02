import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ensureTables, getPool } from "@/lib/db";
import { aktifKullaniciGetir } from "@/lib/auth";
import { Soru, Zorluk } from "@/lib/types";

function satirdanSoruya(row: Record<string, unknown>): Soru {
  const secenekler = Array.isArray(row.secenekler)
    ? (row.secenekler as [string, string, string, string])
    : (JSON.parse(String(row.secenekler || "[]")) as [
        string,
        string,
        string,
        string
      ]);

  return {
    id: String(row.id),
    soru: String(row.soru),
    secenekler,
    dogruCevap: String(row.dogru_cevap),
    aciklama: String(row.aciklama),
    zorluk: String(row.zorluk) as Zorluk,
    belgedekiYeri: String(row.belgedeki_yeri),
    konuEtiketi: String(row.konu_etiketi || "Genel"),
    sinifSeviyesi: String(row.sinif_seviyesi || ""),
    olusturmaTarihi:
      row.olusturma_tarihi instanceof Date
        ? row.olusturma_tarihi.toISOString()
        : String(row.olusturma_tarihi || new Date().toISOString()),
  };
}

export async function GET() {
  try {
    const kullanici = await aktifKullaniciGetir();
    if (!kullanici) {
      return NextResponse.json(
        { hata: "Oturum açmanız gerekiyor." },
        { status: 401 }
      );
    }

    await ensureTables();
    const pool = getPool();

    const sonuc = await pool.query(
      `SELECT id, soru, secenekler, dogru_cevap, aciklama, zorluk,
              belgedeki_yeri, konu_etiketi, sinif_seviyesi, olusturma_tarihi
       FROM sorular
       WHERE kullanici_id = $1
       ORDER BY olusturma_tarihi DESC`,
      [kullanici.id]
    );

    const sorular = sonuc.rows.map(satirdanSoruya);
    return NextResponse.json({ sorular });
  } catch (err) {
    const mesaj =
      err instanceof Error ? err.message : "Sorular yüklenirken hata oluştu.";
    return NextResponse.json({ hata: mesaj }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const kullanici = await aktifKullaniciGetir();
    if (!kullanici) {
      return NextResponse.json(
        { hata: "Oturum açmanız gerekiyor." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const liste: Partial<Soru>[] = Array.isArray(body.sorular)
      ? body.sorular
      : body.soru
      ? [body]
      : [];

    if (liste.length === 0) {
      return NextResponse.json(
        { hata: "Kaydedilecek soru bulunamadı." },
        { status: 400 }
      );
    }

    await ensureTables();
    const pool = getPool();
    const eklenenler: Soru[] = [];

    for (const item of liste) {
      const id = item.id || crypto.randomUUID();
      const soru = String(item.soru || "").trim();
      const secenekler = Array.isArray(item.secenekler)
        ? item.secenekler.map((s) => String(s || "").trim())
        : [];
      const dogruCevap = String(item.dogruCevap || "").trim();
      const aciklama = String(item.aciklama || "").trim();
      const zorluk = String(item.zorluk || "orta").trim();
      const belgedekiYeri = String(item.belgedekiYeri || "").trim();
      const konuEtiketi = String(item.konuEtiketi || "Genel").trim() || "Genel";
      const sinifSeviyesi = String(item.sinifSeviyesi || "").trim();

      if (
        !soru ||
        secenekler.length !== 4 ||
        !secenekler.includes(dogruCevap) ||
        !aciklama ||
        !belgedekiYeri
      ) {
        continue;
      }

      const res = await pool.query(
        `INSERT INTO sorular (
          id, kullanici_id, soru, secenekler, dogru_cevap, aciklama,
          zorluk, belgedeki_yeri, konu_etiketi, sinif_seviyesi
        )
        VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7, $8, $9, $10)
        RETURNING id, soru, secenekler, dogru_cevap, aciklama, zorluk,
                  belgedeki_yeri, konu_etiketi, sinif_seviyesi, olusturma_tarihi`,
        [
          id,
          kullanici.id,
          soru,
          JSON.stringify(secenekler),
          dogruCevap,
          aciklama,
          zorluk,
          belgedekiYeri,
          konuEtiketi,
          sinifSeviyesi,
        ]
      );

      if (res.rows[0]) {
        eklenenler.push(satirdanSoruya(res.rows[0]));
      }
    }

    return NextResponse.json({ sorular: eklenenler }, { status: 201 });
  } catch (err) {
    const mesaj =
      err instanceof Error ? err.message : "Soru kaydedilirken hata oluştu.";
    return NextResponse.json({ hata: mesaj }, { status: 500 });
  }
}
