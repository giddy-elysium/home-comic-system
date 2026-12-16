import { imageSeriesRef, seriesEvent, type SeriesEvent } from "@/lib/api/contracts";
import { readCatalog } from "@/lib/catalog";
import { FetchError } from "@/lib/sources/fetcher";
import { liveImageComics } from "@/lib/sources/image-comics/live";
import { previewRuns } from "@/lib/sources/preview";

type Context = { params: Promise<{ series: string }> };

function friendly(error: unknown) {
  if (error instanceof FetchError) return "Image Comics couldn't be reached. Try again in a minute.";
  return error instanceof Error ? error.message : "Something went wrong reading this series.";
}

/** Reads a series from Image Comics, sending progress as it goes, then the preview. One JSON object a line. */
export async function GET(request: Request, { params }: Context) {
  const ref = imageSeriesRef.safeParse((await params).series);
  if (!ref.success) return Response.json({ error: "That isn't an Image Comics series name." }, { status: 400 });

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: SeriesEvent) => {
        if (!request.signal.aborted) controller.enqueue(encoder.encode(`${JSON.stringify(seriesEvent.parse(event))}\n`));
      };
      try {
        const result = await liveImageComics().readSeries(ref.data, {
          signal: request.signal,
          onProgress: ({ done, total }) => send({ type: "progress", done, total })
        });
        if (result.runs.length === 0) send({ type: "error", message: result.problems[0]?.message ?? "Image Comics lists nothing for this series." });
        else send({ type: "preview", runs: previewRuns(result, readCatalog()), problems: result.problems });
      } catch (error) {
        if (!request.signal.aborted) send({ type: "error", message: friendly(error) });
      }
      controller.close();
    }
  });

  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}
