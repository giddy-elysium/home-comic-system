import { Field, Select, TextArea, TextInput } from "@/components/ui/field";

type CopyFieldsProps = {
  values?: { cover?: string; grade?: string; certificate?: string; signature?: string; box?: string; paid?: string; bought?: string; notes?: string };
};

export function CopyFields({ values = {} }: CopyFieldsProps) {
  return (
    <>
      <Field label="Cover">
        <Select defaultValue={values.cover ?? "unknown"}>
          <option value="unknown">I don&apos;t know which cover</option>
          <option value="a">Cover A</option>
          <option value="b">Cover B</option>
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-5">
        <Field label="Grade" hint="Such as 9.4 or Near Mint.">
          <TextInput defaultValue={values.grade} />
        </Field>
        <Field label="Certificate" hint="CGC or CBCS number, if graded.">
          <TextInput defaultValue={values.certificate} />
        </Field>
        <Field label="Signed by">
          <TextInput defaultValue={values.signature} />
        </Field>
        <Field label="Storage box">
          <TextInput defaultValue={values.box} placeholder="Box 3" />
        </Field>
        <Field label="Price paid">
          <TextInput defaultValue={values.paid} inputMode="decimal" />
        </Field>
        <Field label="Bought on">
          <TextInput type="date" defaultValue={values.bought} />
        </Field>
      </div>
      <Field label="Notes">
        <TextArea defaultValue={values.notes} />
      </Field>
    </>
  );
}
