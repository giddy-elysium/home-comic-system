import { notFound } from "next/navigation";

import { CopyFields, CopySaveFailed } from "@/components/collection/copy-fields";
import { Breadcrumbs } from "@/components/shell/breadcrumbs";
import { PreviewForm } from "@/components/ui/preview-form";
import { findIssue, issueHref, issueName, runHref, runName } from "@/lib/catalog";
import { pickString } from "@/lib/query";

export const metadata = { title: "Add a copy · Comic Collection" };

type Props = {
  params: Promise<{ run: string; issue: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function NewCopyPage({ params, searchParams }: Props) {
  const { run, issue: issueKey } = await params;
  const found = findIssue(run, issueKey);
  if (!found) notFound();

  const { series, issue } = found;
  const fromWishlist = pickString((await searchParams).from) === "wishlist";
  const href = issueHref(series, issue);
  const name = issueName(issue);

  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Collection", href: "/collection" },
          { label: runName(series), href: runHref(series) },
          { label: name, href },
          { label: "Add a copy" }
        ]}
      />
      <PreviewForm
        title={`Add a copy of ${series.title} ${name}`}
        intro={fromWishlist ? "Saving this marks the wishlist entry as bought." : "One physical copy. If you own two covers, add a copy for each."}
        submitLabel="Save copy"
        after={<CopySaveFailed />}
        cancelHref={fromWishlist ? "/wishlist" : href}
      >
        <CopyFields />
      </PreviewForm>
    </>
  );
}
