import { NextRequest, NextResponse } from "next/server";
import { ensureTables, getPool } from "@/lib/db";
import { aktifKullaniciGetir } from "@/lib/auth";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const kullanici = await aktifKullaniciGetir();
    if (!kullanici) {
      return NextResponse.json(
        { hata: "Oturum açmanız gerekiyor." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const body = await request.json();

    const soru = String(body.soru || "").trim();
    const secenekler = Array.isArray(body.secenekler)
      ? body.secenekler.map((s: unknown) => String(s || "").trim())
      : [];
    const dogruCevap = String(body.dogruCevap || "").trim();
    const aciklama = String(body.aciklama || "").trim();
    const zorluk = String(body.zorluk || "orta").trim();
    const belgedekiYeri = String(body.belgedekiYeri || "").trim();
    const konuEtiketi = String(body.konuEtiketi || "Genel").trim() || "Genel";
    const sinifSeviyesi = String(body.sinifSeviyesi || "").trim();

    if (
      !soru ||
      secenekler.length !== 4 ||
      !secenekler.includes(dogruCevap) ||
      !aciklama ||
      !belgedekiYeri
    ) {
      return NextResponse.json(
        { hata: "Lütfen tüm soru alanlarını eksiksiz doldurun." },
        { status: 400 }
      );
    }

    await ensureTables();
    const pool = getPool();

    const res = await pool.query(
      `UPDATE sorular
       SET soru = $1,
           secenekler = $2::jsonb,
           dogru_cevap = $3,
           aciklama = $4,
           zorluk = $5,
           belgedeki_yeri = $6,
           konu_etiketi = $7,
           sinif_seviyesi = $8
       WHERE id = $9 AND kullanici_id = $10
       RETURNING id`,
      [
        soru,
        JSON.stringify(secenekler),
        dogruCevap,
        aciklama,
        zorluk,
        belgedekiYeri,
        konuEtiketi,
        sinifSeviyesi,
        id,
        kullanici.id,
      ]
    );

    if (res.rows.length === 0) {
      return NextResponse.json(
        { hata: "Soru bulunamadı veya yetkiniz yok." },
        { status: 404 }
      );
    }

    return NextResponse.json({ basarili: true });
  } catch (err) {
    const mesaj =
      err instanceof Error ? err.message : "Soru güncellenirken hata oluştu.";
    return NextResponse.json({ hata: mesaj }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const kullanici = await aktifKullaniciGetir();
    if (!kullanici) {
      return NextResponse.json(
        { hata: "Oturum açmanız gerekiyor." },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    await ensureTables();
    const pool = getPool();

    const res = await pool.query(
      "DELETE FROM sorular WHERE id = $1 AND kullanici_id = $2 RETURNING id",
      [id, kullanici.id]
    );

    if (res.rows.length === 0) {
      return NextResponse.json(
        { hata: "Soru bulunamadı veya yetkiniz yok." },
        { status: 404 }
      );
    }

    return NextResponse.json({ basarili: true });
  } catch (err) {
    const mesaj =
      err instanceof Error ? err.message : "Soru silinirken hata oluştu.";
    return NextResponse.json({ hata: mesaj }, { status: 500 });
  }
}
