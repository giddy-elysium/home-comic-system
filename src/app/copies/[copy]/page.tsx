import { notFound } from "next/navigation";
import { connection } from "next/server";

import { CopyFields, CopySaveFailed } from "@/components/collection/copy-fields";
import { Breadcrumbs } from "@/components/shell/breadcrumbs";
import { PreviewForm } from "@/components/ui/preview-form";
import { issueHref, issueName, readCatalog, runHref, runName } from "@/lib/catalog";

export const metadata = { title: "Edit a copy · Comic Collection" };

export default async function EditCopyPage() {
  await connection();
  const series = readCatalog()[0];
  const issue = series?.issues[0];
  if (!issue) notFound();
  const href = issueHref(series, issue);
  const name = issueName(issue);

  return (
    <>
      <Breadcrumbs
        items={[{ label: "Collection", href: "/collection" }, { label: runName(series), href: runHref(series) }, { label: name, href }, { label: "Edit copy" }]}
      />
      <PreviewForm
        title={`Edit your copy of ${series.title} ${name}`}
        intro="Copies aren't stored yet, so this shows a sample copy."
        submitLabel="Save changes"
        after={<CopySaveFailed />}
        cancelHref={href}
      >
        <CopyFields values={{ cover: "a", grade: "9.4", box: "Box 3", paid: "4.99", bought: "2024-03-02" }} />
      </PreviewForm>
    </>
  );
}
