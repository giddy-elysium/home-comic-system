import Link from "next/link";
import { Fragment } from "react";

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-2 px-12 pt-4 text-small text-muted">
      {items.map((item, index) => (
        <Fragment key={item.label}>
          {index > 0 && <span aria-hidden>›</span>}
          {item.href ? (
            <Link href={item.href} className="text-text underline underline-offset-3">
              {item.label}
            </Link>
          ) : (
            <span aria-current="page">{item.label}</span>
          )}
        </Fragment>
      ))}
    </nav>
  );
}
