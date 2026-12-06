import Image from "next/image";

import { cn } from "@/lib/utils";

const widths = { s: 48, m: 150, l: 280 } as const;

type CoverImageProps = {
  src: string;
  alt: string;
  size: keyof typeof widths;
  fit?: "width" | "height";
  className?: string;
};

export function CoverImage({ src, alt, size, fit = "width", className }: CoverImageProps) {
  const width = widths[size];
  const height = Math.round(width * 1.5);

  return (
    <Image
      src={src}
      alt={alt}
      width={width * 2}
      height={height * 2}
      sizes={fit === "width" ? `${width}px` : `${width * 2}px`}
      className={cn("block rounded-cover shadow-cover", fit === "width" ? "h-auto" : "w-auto max-w-none", className)}
      style={fit === "width" ? { width } : { height }}
    />
  );
}
