import { readFile } from "node:fs/promises";
import path from "node:path";

const bundle = path.join(process.cwd(), "node_modules", "@scalar", "api-reference", "dist", "browser", "standalone.js");

export async function GET() {
  return new Response(await readFile(bundle), {
    headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "public, max-age=86400" }
  });
}
