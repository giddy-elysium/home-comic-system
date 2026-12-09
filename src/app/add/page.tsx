import { redirect } from "next/navigation";

import { pickString } from "@/lib/query";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AddPage({ searchParams }: Props) {
  const query = pickString((await searchParams).q);
  redirect(query ? `/find?q=${encodeURIComponent(query)}` : "/find");
}
