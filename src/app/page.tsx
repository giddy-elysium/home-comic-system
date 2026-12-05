import { connection } from "next/server";

import { Dashboard } from "@/components/dashboard/dashboard";
import { catalog } from "@/lib/catalog";
import { readCollection } from "@/lib/collection-store";

export default async function HomePage() {
  await connection();

  return <Dashboard series={catalog} collection={readCollection()} />;
}
