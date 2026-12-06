import { CopyFields, CopySaveFailed } from "@/components/collection/copy-fields";
import { Breadcrumbs } from "@/components/shell/breadcrumbs";
import { PreviewForm } from "@/components/ui/preview-form";
import { catalog } from "@/lib/catalog";

export const metadata = { title: "Edit a copy · Comic Collection" };

export default function EditCopyPage() {
  const series = catalog[0];
  const issue = series.issues[0];
  const issueHref = `/runs/${series.id}/issues/${issue.issueNumber}`;

  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Collection", href: "/collection" },
          { label: series.title, href: `/runs/${series.id}` },
          { label: `#${issue.issueNumber}`, href: issueHref },
          { label: "Edit copy" }
        ]}
      />
      <PreviewForm
        title={`Edit your copy of ${series.title} #${issue.issueNumber}`}
        intro="Copies aren't stored yet, so this shows a sample copy."
        submitLabel="Save changes"
        after={<CopySaveFailed />}
        cancelHref={issueHref}
      >
        <CopyFields values={{ cover: "a", grade: "9.4", box: "Box 3", paid: "4.99", bought: "2024-03-02" }} />
      </PreviewForm>
    </>
  );
}
