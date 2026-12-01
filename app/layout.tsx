import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bilgi Yarışması Sistemi",
  description:
    "Öğretmenler için belgeden soru çıkarma, soru bankası ve yedekleme uygulaması",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
