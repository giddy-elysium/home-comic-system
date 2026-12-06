import type { Metadata } from "next";
import { Inter, Source_Serif_4 } from "next/font/google";
import { cookies } from "next/headers";
import { connection } from "next/server";

import { LegacyImport } from "@/components/shell/legacy-import";
import { TopBar } from "@/components/shell/top-bar";
import { countCollectionStatus } from "@/lib/collection";
import { readCollection } from "@/lib/collection-store";
import { readTheme, themeCookie } from "@/lib/theme";

import "./globals.css";

const serif = Source_Serif_4({ subsets: ["latin"], variable: "--font-source-serif" });
const sans = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Comic Collection",
  description: "Browse your comic covers, see what's missing from a run, and check whether you own an issue before buying it."
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection();
  const wantedCount = countCollectionStatus(readCollection(), "wanted");
  const theme = readTheme((await cookies()).get(themeCookie)?.value);

  return (
    <html lang="en" data-theme={theme === "system" ? undefined : theme} className={`${serif.variable} ${sans.variable}`}>
      <body>
        <LegacyImport />
        <TopBar wantedCount={wantedCount} />
        <div id="main" tabIndex={-1} className="outline-none">
          {children}
        </div>
      </body>
    </html>
  );
}
