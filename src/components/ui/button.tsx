import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex h-10 cursor-pointer items-center gap-2 rounded-control border px-4 font-sans text-small font-semibold whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-60",
  {
    variants: {
      variant: {
        primary: "border-transparent bg-accent text-on-accent",
        secondary: "border-border-strong bg-surface text-text",
        quiet: "border-transparent px-2 text-text underline underline-offset-3"
      }
    },
    defaultVariants: { variant: "secondary" }
  }
);

export function Button({ className, variant, type = "button", ...props }: ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {
  return <button type={type} className={cn(buttonVariants({ variant }), className)} {...props} />;
}
