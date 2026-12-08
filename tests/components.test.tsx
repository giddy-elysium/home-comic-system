import { act } from "react";

import { render, click } from "./render";
import { accessibilityProblems } from "./dom";
import "./helpers";

import assert from "node:assert/strict";
import { test } from "node:test";

import { BoughtButton, BoughtNotice } from "@/components/collection/bought-button";
import { CoverCard } from "@/components/collection/cover-card";
import { CopyFields, CopySaveFailed } from "@/components/collection/copy-fields";
import { ThemeChoice } from "@/components/settings/theme-choice";
import { Breadcrumbs } from "@/components/shell/breadcrumbs";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { PreviewBadge, PreviewSection } from "@/components/ui/preview";
import { PreviewForm } from "@/components/ui/preview-form";
import { Progress } from "@/components/ui/progress";
import { NewBadge, StatusLabel } from "@/components/ui/status-label";
import { StatusToggle } from "@/components/ui/status-toggle";
import type { CatalogIssue } from "@/lib/catalog";
import type { IssueStatus } from "@/lib/collection";

async function assertAccessible(element: Element) {
  assert.deepEqual(await accessibilityProblems(element), []);
}

test("the owned and wanted buttons show which one is on, and switch it", async () => {
  const changes: (IssueStatus | null)[] = [];
  const view = await render(<StatusToggle status="owned" onChange={(next) => changes.push(next)} label="New Mutants #4 status" />);
  const [owned, wanted] = view.querySelectorAll("button");

  assert.equal(view.querySelector('[role="group"]')?.getAttribute("aria-label"), "New Mutants #4 status");
  assert.equal(owned.getAttribute("aria-pressed"), "true");
  assert.equal(wanted.getAttribute("aria-pressed"), "false");

  await click(wanted);
  await click(owned);
  assert.deepEqual(changes, ["wanted", null]);
  await assertAccessible(view);
});

test("compact buttons are named for screen readers, and a failed save offers Try again", async () => {
  let retried = 0;
  const view = await render(<StatusToggle status={null} compact failed onChange={() => {}} onRetry={() => retried++} />);

  assert.deepEqual(
    [...view.querySelectorAll('[role="group"] button')].map((button) => button.getAttribute("aria-label")),
    ["Owned", "Wanted"]
  );
  assert.match(view.querySelector('[role="alert"]')?.textContent ?? "", /Not saved/);

  await click(view.querySelector('[role="alert"] button'));
  assert.equal(retried, 1);
  await assertAccessible(view);
});

test("while saving, the buttons are disabled and say so", async () => {
  const view = await render(<StatusToggle status="wanted" saving onChange={() => {}} />);

  assert.ok([...view.querySelectorAll("button")].every((button) => button.disabled));
  assert.match(view.textContent ?? "", /Saving…/);
});

test("status labels read as words, not only colour", async () => {
  const view = await render(
    <>
      {(["owned", "wanted", "missing", "not-owned", "read"] as const).map((kind) => (
        <StatusLabel key={kind} kind={kind} />
      ))}
      <NewBadge />
      <PreviewBadge />
    </>
  );

  assert.equal(view.textContent, "OwnedWantedMissingNot ownedReadNEWPreview");
  await assertAccessible(view);
});

test("progress reports how many of the run you own", async () => {
  const view = await render(
    <>
      <Progress value={7} max={33} label="New Mutants progress" />
      <Progress value={0} max={0} label="Empty run progress" />
    </>
  );
  const [bar, empty] = view.querySelectorAll('[role="progressbar"]');

  assert.equal(bar.getAttribute("aria-valuenow"), "7");
  assert.equal(bar.getAttribute("aria-valuemax"), "33");
  assert.equal((bar.firstElementChild as HTMLElement).style.width, "21%");
  assert.equal((empty.firstElementChild as HTMLElement).style.width, "0%");
  await assertAccessible(view);
});

test("breadcrumbs link back up and mark the current page", async () => {
  const view = await render(
    <Breadcrumbs items={[{ label: "Collection", href: "/collection" }, { label: "New Mutants", href: "/runs/new-mutants-2019" }, { label: "#4" }]} />
  );

  assert.deepEqual(
    [...view.querySelectorAll("a")].map((link) => link.getAttribute("href")),
    ["/collection", "/runs/new-mutants-2019"]
  );
  assert.equal(view.querySelector('[aria-current="page"]')?.textContent, "#4");
  await assertAccessible(view);
});

test("a cover card links to its issue and says whether you own it", async () => {
  const issue: CatalogIssue = {
    id: 7,
    key: "annual-1",
    label: "Annual 1",
    kind: "annual",
    title: "X-Men Annual #1",
    releaseDate: null,
    imageUrl: "",
    issueUrl: ""
  };
  const view = await render(<CoverCard series={{ key: "x-men-1991" }} issue={issue} status={null} withToggle notOwnedLabel="not-owned" />);

  assert.equal(view.querySelector("a")?.getAttribute("href"), "/runs/x-men-1991/issues/annual-1");
  assert.match(view.textContent ?? "", /Annual #1/);
  assert.equal(view.querySelector("img")?.getAttribute("alt"), `${issue.title} cover`);
  assert.match(view.textContent ?? "", /Not owned/);
  assert.equal(view.querySelectorAll('[role="group"] button').length, 2);
  await assertAccessible(view);
});

test("buttons default to type button, so they never submit a form by accident", async () => {
  const view = await render(<Button variant="primary">Save</Button>);

  assert.equal(view.querySelector("button")?.type, "button");
  await assertAccessible(view);
});

test("a link styled as a primary button keeps the primary text colour", () => {
  const classes = buttonVariants({ variant: "primary" }).split(" ");

  assert.ok(classes.includes("text-on-accent"));
  assert.ok(!classes.includes("text-text"));
});

test("I bought it says which issue, starting with the words on the button", async () => {
  const view = await render(<BoughtButton issueId={4} label="New Mutants #4" />);

  assert.equal(view.querySelector("button")?.textContent, "I bought it for New Mutants #4");
  await assertAccessible(view);
});

test("buying an issue is confirmed in a message screen readers announce", async () => {
  const view = await render(<BoughtNotice />);
  const notice = view.querySelector('[role="status"]');

  assert.equal(notice?.textContent, "");
  await act(async () => {
    window.dispatchEvent(new window.CustomEvent("comic-collection:bought", { detail: "New Mutants #12" }));
  });
  assert.equal(notice?.textContent, "New Mutants #12 is marked as owned, and is now in your collection.");
  await assertAccessible(view);
});

test("the failed-save preview explains what happened and offers Try again", async () => {
  const view = await render(<CopySaveFailed />);

  assert.match(view.textContent ?? "", /wasn't saved/);
  assert.equal(view.querySelector("button")?.textContent, "Try again");
  assert.ok(view.querySelector("button")?.closest("[inert]"));
  await assertAccessible(view);
});

test("every copy field has a label", async () => {
  const view = await render(<CopyFields values={{ grade: "9.4", box: "Box 3" }} />);

  for (const control of view.querySelectorAll("input, select, textarea")) {
    assert.ok(control.closest("label")?.textContent, `${control.outerHTML} has no label`);
  }
  assert.equal(view.querySelector<HTMLInputElement>("input")?.value, "9.4");
  await assertAccessible(view);
});

test("a preview form can't be used, but Cancel still goes back", async () => {
  const view = await render(
    <PreviewForm title="Add a copy" intro="One physical copy." submitLabel="Save copy" cancelHref="/wishlist">
      <Field label="Grade" hint="Such as 9.4">
        <TextInput />
      </Field>
    </PreviewForm>
  );

  assert.ok(view.querySelector("form")?.hasAttribute("inert"));
  assert.ok(view.querySelector<HTMLButtonElement>("button")?.disabled);
  assert.equal(view.querySelector('a[href="/wishlist"]')?.textContent, "Cancel");
  await assertAccessible(view);
});

test("a preview section is labelled and keeps its actions usable", async () => {
  const view = await render(
    <PreviewSection title="Copies" note="Sample copy" actions={<button type="button">Add a copy</button>}>
      <button type="button">Edit</button>
    </PreviewSection>
  );

  assert.equal(view.querySelector("section")?.getAttribute("aria-label"), "Copies (preview)");
  const [inside, action] = view.querySelectorAll("button");
  assert.ok(inside.closest("[inert]"));
  assert.equal(action.closest("[inert]"), null);
  await assertAccessible(view);
});

test("the theme choice is a labelled group with the current theme selected", async () => {
  const view = await render(<ThemeChoice theme="dark" />);
  const radios = [...view.querySelectorAll<HTMLInputElement>('input[type="radio"]')];

  assert.equal(view.querySelector("legend")?.textContent, "Theme");
  assert.deepEqual(
    radios.map((radio) => radio.checked),
    [false, false, true]
  );
  await assertAccessible(view);
});
