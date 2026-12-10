import type { Metadata, Viewport } from "next";
import { Outfit, Roboto } from "next/font/google";
import "./globals.css";
import { APP_NAME } from "@/lib/config";

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  style: ["normal", "italic"],
  variable: "--font-roboto",
});

const outfit = Outfit({ subsets: ["latin"], weight: ["600"], variable: "--font-outfit" });

export const metadata: Metadata = {
  title: APP_NAME,
  description: "O jogo de avistamentos da viagem de mergulho.",
};

export const viewport: Viewport = {
  themeColor: "#00658F",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${roboto.variable} ${outfit.variable}`}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
