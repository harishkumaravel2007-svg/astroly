import type { Metadata } from "next";
import { Noto_Sans_Tamil, Noto_Serif_Tamil } from "next/font/google";
import "./globals.css";

const notoSansTamil = Noto_Sans_Tamil({
  subsets: ["tamil", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-tamil-sans",
});

const notoSerifTamil = Noto_Serif_Tamil({
  subsets: ["tamil", "latin"],
  weight: ["400", "600", "700"],
  variable: "--font-tamil-serif",
});

export const metadata: Metadata = {
  title: "ஆற்காடு வாக்கிய பஞ்சாங்கம் — தமிழ் ஜாதகம் | Arcot Vakya Jathagam PDF",
  description:
    "Traditional Tamil Jathagam (Horoscope) PDF Generator following Arcot Vakya Panchangam rules, 60 Tamil Years cycle, Rasi/Navamsa Kattam, Ashtavargam (337 Parals), and Vimshottari Dasa-Bukthi.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ta" className={`${notoSansTamil.variable} ${notoSerifTamil.variable}`}>
      <body className="min-h-screen bg-[#f5efe4] text-[#2a1a10] antialiased font-sans">
        {children}
      </body>
    </html>
  );
}
