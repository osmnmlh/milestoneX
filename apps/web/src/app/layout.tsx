import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { ConnectBar } from "@/components/ConnectBar";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "MilestoneX — Sözlere değil, ilerlemeye fonla",
  description: "Kademe onaylı fonlama ve zincir üstü proje hakları. Monad testnet.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr">
      <body className="min-h-dvh">
        <Providers>
          <ConnectBar />
          <div className="stage-dim">
            <main className="mx-auto max-w-6xl px-5">{children}</main>
            <Footer />
          </div>
        </Providers>
      </body>
    </html>
  );
}
