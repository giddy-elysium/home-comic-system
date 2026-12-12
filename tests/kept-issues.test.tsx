import { useState } from "react";

import { render, click } from "./render";
import "./helpers";

import assert from "node:assert/strict";
import { test } from "node:test";

import { KeptIssues, NoneShown, Shown, useKeepIssue } from "@/components/collection/kept-issues";

function Mark({ issueId, onMark }: { issueId: number; onMark: () => void }) {
  const keep = useKeepIssue();
  return (
    <button
      type="button"
      onClick={() => {
        keep?.(issueId);
        onMark();
      }}
    >
      Mark #{issueId}
    </button>
  );
}

function MissingList() {
  const [missing, setMissing] = useState([1, 2]);
  const markOwned = (issueId: number) => () => setMissing((current) => current.filter((id) => id !== issueId));
  return (
    <>
      <Mark issueId={1} onMark={markOwned(1)} />
      <Mark issueId={2} onMark={markOwned(2)} />
      <NoneShown issueIds={[1, 2]} matching={missing}>
        <p>No missing issues</p>
      </NoneShown>
      {[1, 2].map((id) => (
        <Shown key={id} issueIds={[id]} matching={missing.filter((m) => m === id)}>
          <p>Row #{id}</p>
        </Shown>
      ))}
    </>
  );
}

const rows = (view: Element) => [...view.querySelectorAll("p")].map((p) => p.textContent);

test("an issue marked on this visit stays in a filtered list after it stops matching", async () => {
  const view = await render(
    <KeptIssues>
      <MissingList />
    </KeptIssues>
  );
  const [markOne, markTwo] = view.querySelectorAll("button");
  assert.deepEqual(rows(view), ["Row #1", "Row #2"]);

  await click(markOne);
  assert.deepEqual(rows(view), ["Row #1", "Row #2"]);

  await click(markOne);
  await click(markTwo);
  assert.deepEqual(rows(view), ["Row #1", "Row #2"]);
});

test("without the provider, rows follow the filter and the empty message shows", async () => {
  const view = await render(<MissingList />);
  const [markOne, markTwo] = view.querySelectorAll("button");

  await click(markOne);
  assert.deepEqual(rows(view), ["Row #2"]);

  await click(markTwo);
  assert.deepEqual(rows(view), ["No missing issues"]);
});
