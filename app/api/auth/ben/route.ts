import { NextResponse } from "next/server";
import { aktifKullaniciGetir } from "@/lib/auth";

export async function GET() {
  const kullanici = await aktifKullaniciGetir();
  return NextResponse.json({ kullanici });
}
