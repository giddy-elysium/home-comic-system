import { Field, Select, TextInput } from "@/components/ui/field";
import { PreviewForm } from "@/components/ui/preview-form";
import { pickString } from "@/lib/query";

export const metadata = { title: "Add a series · Comic Collection" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function NewRunPage({ searchParams }: Props) {
  const title = pickString((await searchParams).title) ?? "";

  return (
    <PreviewForm
      title="Add a series"
      intro="A run the catalogue doesn't know yet. If a run with the same title and start year exists, you'll be taken to it instead."
      submitLabel="Add series and continue"
      cancelHref={title ? `/find?q=${encodeURIComponent(title)}` : "/find"}
    >
      <Field label="Publisher">
        <Select defaultValue="">
          <option value="">Choose a publisher</option>
          <option>Marvel</option>
          <option>Image</option>
          <option>DC</option>
        </Select>
      </Field>
      <Field label="Title">
        <TextInput defaultValue={title} placeholder="Saga" />
      </Field>
      <Field label="Start year" hint="The year the first issue came out, such as 2012.">
        <TextInput inputMode="numeric" placeholder="2012" className="w-32" />
      </Field>
    </PreviewForm>
  );
}
