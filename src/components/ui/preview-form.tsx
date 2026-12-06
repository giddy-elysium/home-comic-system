import Link from "next/link";

import { Button, buttonVariants } from "./button";
import { PreviewBadge } from "./preview";

type PreviewFormProps = {
  title: string;
  intro: string;
  submitLabel: string;
  cancelHref: string;
  children: React.ReactNode;
  after?: React.ReactNode;
};

export function PreviewForm({ title, intro, submitLabel, cancelHref, children, after }: PreviewFormProps) {
  return (
    <main className="max-w-[720px] px-12 pt-6 pb-16">
      <div className="flex items-center gap-3">
        <h1 className="font-display text-h1 font-semibold">{title}</h1>
        <PreviewBadge />
      </div>
      <p className="mt-2 text-muted">{intro}</p>
      <p className="mt-2 text-small text-muted">This form shows what will be asked. Saving isn&apos;t built yet, so nothing here is stored.</p>
      <form inert className="mt-8 flex flex-col gap-5">
        {children}
      </form>
      <div className="mt-8 flex gap-3">
        <Button variant="primary" disabled>
          {submitLabel}
        </Button>
        <Link href={cancelHref} className={buttonVariants()}>
          Cancel
        </Link>
      </div>
      {after}
    </main>
  );
}
