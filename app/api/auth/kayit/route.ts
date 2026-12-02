import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ensureTables, getPool } from "@/lib/db";
import {
  OTURUM_CEREZ_ADI,
  oturumCerezAyarlari,
  oturumTokenOlustur,
  sifreHashle,
} from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const adSoyad = String(body.adSoyad || "").trim();
    const eposta = String(body.eposta || "").trim().toLowerCase();
    const sifre = String(body.sifre || "");

    if (!adSoyad || adSoyad.length < 2) {
      return NextResponse.json(
        { hata: "Lütfen adınızı ve soyadınızı girin." },
        { status: 400 }
      );
    }

    if (!eposta || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(eposta)) {
      return NextResponse.json(
        { hata: "Lütfen geçerli bir e-posta adresi girin." },
        { status: 400 }
      );
    }

    if (sifre.length < 6) {
      return NextResponse.json(
        { hata: "Şifre en az 6 karakter olmalıdır." },
        { status: 400 }
      );
    }

    await ensureTables();
    const pool = getPool();

    const mevcut = await pool.query(
      "SELECT id FROM kullanicilar WHERE eposta = $1",
      [eposta]
    );
    if (mevcut.rows.length > 0) {
      return NextResponse.json(
        { hata: "Bu e-posta adresiyle zaten bir hesap mevcut." },
        { status: 409 }
      );
    }

    const id = crypto.randomUUID();
    const sifreHash = sifreHashle(sifre);

    await pool.query(
      `INSERT INTO kullanicilar (id, ad_soyad, eposta, sifre_hash)
       VALUES ($1, $2, $3, $4)`,
      [id, adSoyad, eposta, sifreHash]
    );

    const kullanici = { id, adSoyad, eposta };
    const token = oturumTokenOlustur(kullanici);

    const res = NextResponse.json({ kullanici }, { status: 201 });
    res.cookies.set(OTURUM_CEREZ_ADI, token, oturumCerezAyarlari());
    return res;
  } catch (err) {
    const mesaj =
      err instanceof Error ? err.message : "Kayıt sırasında hata oluştu.";
    return NextResponse.json({ hata: mesaj }, { status: 500 });
  }
}
