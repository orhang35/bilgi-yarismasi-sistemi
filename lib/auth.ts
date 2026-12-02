import crypto from "crypto";
import { cookies } from "next/headers";

export const OTURUM_CEREZ_ADI = "by_oturum";
const OTURUM_SURESI_SN = 60 * 60 * 24 * 7; // 7 gün

export interface OturumKullanici {
  id: string;
  adSoyad: string;
  eposta: string;
}

interface TokenPayload extends OturumKullanici {
  exp: number;
}

function getAuthSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.DATABASE_URL?.slice(0, 32) ||
    "bilgi-yarismasi-varsayilan-gizli-anahtar"
  );
}

export function sifreHashle(sifre: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(sifre, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function sifreDogrula(sifre: string, kayitliHash: string): boolean {
  const [salt, hash] = kayitliHash.split(":");
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(sifre, salt, 64);
  const hashBuf = Buffer.from(hash, "hex");
  if (derived.length !== hashBuf.length) return false;
  return crypto.timingSafeEqual(derived, hashBuf);
}

export function oturumTokenOlustur(kullanici: OturumKullanici): string {
  const payload: TokenPayload = {
    ...kullanici,
    exp: Math.floor(Date.now() / 1000) + OTURUM_SURESI_SN,
  };
  const data = Buffer.from(JSON.stringify(payload), "utf-8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

export function oturumTokenDogrula(token: string): OturumKullanici | null {
  const parcalar = token.split(".");
  if (parcalar.length !== 2) return null;
  const [data, sig] = parcalar;

  const beklenenSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(data)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const beklenenBuf = Buffer.from(beklenenSig);
  if (
    sigBuf.length !== beklenenBuf.length ||
    !crypto.timingSafeEqual(sigBuf, beklenenBuf)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(data, "base64url").toString("utf-8")
    ) as TokenPayload;
    if (!payload.id || !payload.eposta || payload.exp < Date.now() / 1000) {
      return null;
    }
    return {
      id: payload.id,
      adSoyad: payload.adSoyad,
      eposta: payload.eposta,
    };
  } catch {
    return null;
  }
}

export async function aktifKullaniciGetir(): Promise<OturumKullanici | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(OTURUM_CEREZ_ADI)?.value;
  if (!token) return null;
  return oturumTokenDogrula(token);
}

export function oturumCerezAyarlari() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: OTURUM_SURESI_SN,
  };
}
