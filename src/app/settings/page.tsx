import Link from "next/link";
import { cookies } from "next/headers";

import { ThemeChoice } from "@/components/settings/theme-choice";
import { Button } from "@/components/ui/button";
import { PreviewSection } from "@/components/ui/preview";
import { readTheme, themeCookie } from "@/lib/theme";

export const metadata = { title: "Settings · Comic Collection" };

export default async function SettingsPage() {
  const theme = readTheme((await cookies()).get(themeCookie)?.value);

  return (
    <main className="max-w-[880px] px-12 pt-8 pb-16">
      <h1 className="font-display text-display font-semibold">Settings</h1>

      <section aria-labelledby="theme-heading" className="mt-10">
        <h2 id="theme-heading" className="font-display text-h2 font-semibold">
          Theme
        </h2>
        <p className="mt-1 mb-4 text-small text-muted">Saved on this computer.</p>
        <ThemeChoice theme={theme} />
      </section>

      <PreviewSection
        title="Back up and restore"
        note="Save a copy of your collection to a file, and restore it later. Until this is built, copy data/collection.db while the app is stopped."
      >
        <div className="flex gap-3">
          <Button variant="primary">Back up now</Button>
          <Button>Restore from a backup…</Button>
        </div>
        <p className="mt-3 text-small text-muted">Last backup: never</p>
      </PreviewSection>

      <section aria-labelledby="import-heading" className="mt-10">
        <h2 id="import-heading" className="font-display text-h2 font-semibold">
          Marks from version 0.3.0
        </h2>
        <p className="mt-1 text-small text-muted">
          Version 0.3.0 kept your marks in the browser. They are copied into your collection automatically the first time you open this version, without
          replacing anything you have marked since.
        </p>
      </section>

      <section aria-labelledby="api-heading" className="mt-10">
        <h2 id="api-heading" className="font-display text-h2 font-semibold">
          For developers
        </h2>
        <p className="mt-1 text-small text-muted">
          The routes and actions the app offers, what each expects and returns, and the outside services it uses.{" "}
          <Link href="/api-docs" className="text-text underline underline-offset-3">
            Open the API reference
          </Link>
        </p>
      </section>
    </main>
  );
}
