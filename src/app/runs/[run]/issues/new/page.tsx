import { notFound } from "next/navigation";

import { Breadcrumbs } from "@/components/shell/breadcrumbs";
import { Field, TextInput } from "@/components/ui/field";
import { PreviewForm } from "@/components/ui/preview-form";
import { findSeries, runHref, runName } from "@/lib/catalog";

export const metadata = { title: "Add issues · Comic Collection" };

export default async function NewIssuesPage({ params }: { params: Promise<{ run: string }> }) {
  const series = findSeries((await params).run);
  if (!series) notFound();

  return (
    <>
      <Breadcrumbs items={[{ label: "Collection", href: "/collection" }, { label: runName(series), href: runHref(series) }, { label: "Add issues" }]} />
      <PreviewForm
        title={`Add issues to ${series.title}`}
        intro="Add one issue, or a range such as 1-10 to add several at once."
        submitLabel="Add issues"
        cancelHref={runHref(series)}
      >
        <Field label="Issue or range" hint="As printed on the cover: 1, 0, ½, Annual 1, or a range like 1-10.">
          <TextInput placeholder="1-10" className="w-48" />
        </Field>
        <Field label="Release date" hint="Optional. Leave it blank if you don't know it.">
          <TextInput type="date" className="w-48" />
        </Field>
        <Field label="Cover image" hint="Optional. A photo or scan of the cover.">
          <TextInput type="file" accept="image/*" className="pt-2" />
        </Field>
      </PreviewForm>
    </>
  );
}
