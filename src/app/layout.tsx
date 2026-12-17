import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: {
    default: "RLP Agro | Gestão Rural e Cafeicultura",
    template: "%s | RLP Agro",
  },
  description:
    "Plataforma de gestão rural para propriedades cafeeiras: controle de talhões, produção, finanças, custos, estoque e equipe.",
  manifest: "/manifest.webmanifest",
  applicationName: "RLP Agro",
};

export const viewport: Viewport = {
  themeColor: "#183D2B",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F5F7F5] text-[#14241B] flex flex-col">
        {children}
      </body>
    </html>
  );
}
