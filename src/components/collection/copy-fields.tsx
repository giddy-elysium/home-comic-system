import { AlertCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, Select, TextArea, TextInput } from "@/components/ui/field";
import { PreviewSection } from "@/components/ui/preview";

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

export function CopySaveFailed() {
  return (
    <PreviewSection title="If saving fails" note="What you'll see if the copy can't be saved. Everything you typed stays in the form.">
      <div className="flex items-start gap-3 rounded-control border-2 border-danger bg-surface p-4">
        <AlertCircle aria-hidden className="mt-0.5 size-5 shrink-0 text-danger" />
        <div>
          <p className="font-semibold">Your copy wasn&apos;t saved</p>
          <p className="mt-1 text-small text-muted">
            The collection couldn&apos;t be reached. Nothing was stored, so trying again won&apos;t add a second copy.
          </p>
          <Button variant="primary" className="mt-3">
            Try again
          </Button>
        </div>
      </div>
    </PreviewSection>
  );
}
