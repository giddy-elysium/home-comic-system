import { seriesEvent, type SeriesEvent } from "@/lib/api/contracts";

/** Reads the preview route's stream, one JSON event a line, calling `onEvent` as each line arrives. */
export async function readSeriesEvents(body: ReadableStream<Uint8Array>, onEvent: (event: SeriesEvent) => void) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffered = "";
  for (;;) {
    const { done, value } = await reader.read();
    buffered += decoder.decode(value, { stream: !done });
    const lines = buffered.split("\n");
    buffered = done ? "" : (lines.pop() ?? "");
    for (const line of lines) if (line.trim()) onEvent(seriesEvent.parse(JSON.parse(line)));
    if (done) return;
  }
}
