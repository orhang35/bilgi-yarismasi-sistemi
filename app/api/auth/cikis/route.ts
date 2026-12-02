import { NextResponse } from "next/server";
import { OTURUM_CEREZ_ADI } from "@/lib/auth";

export async function POST() {
  const res = NextResponse.json({ basarili: true });
  res.cookies.set(OTURUM_CEREZ_ADI, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
