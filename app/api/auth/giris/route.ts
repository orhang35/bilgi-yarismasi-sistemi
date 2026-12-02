import { NextRequest, NextResponse } from "next/server";
import { ensureTables, getPool } from "@/lib/db";
import {
  OTURUM_CEREZ_ADI,
  oturumCerezAyarlari,
  oturumTokenOlustur,
  sifreDogrula,
} from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const eposta = String(body.eposta || "").trim().toLowerCase();
    const sifre = String(body.sifre || "");

    if (!eposta || !sifre) {
      return NextResponse.json(
        { hata: "E-posta ve şifre alanları zorunludur." },
        { status: 400 }
      );
    }

    await ensureTables();
    const pool = getPool();

    const sonuc = await pool.query(
      "SELECT id, ad_soyad, eposta, sifre_hash FROM kullanicilar WHERE eposta = $1",
      [eposta]
    );

    if (sonuc.rows.length === 0) {
      return NextResponse.json(
        { hata: "E-posta veya şifre hatalı." },
        { status: 401 }
      );
    }

    const satir = sonuc.rows[0];
    if (!sifreDogrula(sifre, satir.sifre_hash)) {
      return NextResponse.json(
        { hata: "E-posta veya şifre hatalı." },
        { status: 401 }
      );
    }

    const kullanici = {
      id: satir.id,
      adSoyad: satir.ad_soyad,
      eposta: satir.eposta,
    };
    const token = oturumTokenOlustur(kullanici);

    const res = NextResponse.json({ kullanici });
    res.cookies.set(OTURUM_CEREZ_ADI, token, oturumCerezAyarlari());
    return res;
  } catch (err) {
    const mesaj =
      err instanceof Error ? err.message : "Giriş sırasında hata oluştu.";
    return NextResponse.json({ hata: mesaj }, { status: 500 });
  }
}
