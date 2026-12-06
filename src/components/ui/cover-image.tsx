import Image from "next/image";

import { cn } from "@/lib/utils";

const widths = { s: 48, m: 150, l: 280 } as const;

export function CoverImage({ src, alt, size, className }: { src: string; alt: string; size: keyof typeof widths; className?: string }) {
  const width = widths[size];

  return (
    <Image
      src={src}
      alt={alt}
      width={width * 2}
      height={width * 3}
      sizes={`${width}px`}
      className={cn("block h-auto rounded-cover shadow-cover", className)}
      style={{ width }}
    />
  );
}
