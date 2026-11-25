import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Roastify", template: "%s · Roastify" },
  description:
    "Digite seu username do Last.fm e receba um roast irônico do seu gosto musical.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
        <footer className="px-4 pb-8 text-center text-xs text-zinc-500">
          <a
            href="https://www.last.fm"
            target="_blank"
            rel="noreferrer"
            className="hover:text-zinc-300"
          >
            powered by AudioScrobbler
          </a>{" "}
          · Dados musicais do Last.fm. O Roastify não é afiliado ao Last.fm nem ao
          Spotify.
        </footer>
      </body>
    </html>
  );
}
