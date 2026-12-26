import { expect, it, vi } from "vitest";
import { buildNotebookBlueprint } from "../src/layers";
import type { CodeCell, Notebook } from "../src/nbformat";
import { sanitizeHtml } from "../src/sanitize";

vi.mock("dompurify", () => ({
  default: () => ({ isSupported: true, addHook: vi.fn(), sanitize: () => null }),
}));

it("drops notebook HTML when DOMPurify cannot parse it", () => {
  expect(sanitizeHtml("<p>unparsed content</p>", document)).toBe("");
});

const opts = { document, width: 900, theme: "light" as const };

it("reports a rejected Markdown cell without leaving a blank layer or gap", () => {
  const nb: Notebook = {
    language: "python",
    dropped: 0,
    notes: [],
    cells: [
      { kind: "markdown", source: "rejected", attachments: {} },
      { kind: "raw", source: "kept" },
    ],
  };
  const actual = buildNotebookBlueprint(nb, opts);
  const expected = buildNotebookBlueprint({ ...nb, cells: nb.cells.slice(1) }, opts);
  expect(actual.truncated).toMatchObject({ dropped: 1, reason: expect.stringContaining("Markdown") });
  expect(actual.layers).toHaveLength(expected.layers.length);
  expect(actual.size).toEqual(expected.size);
});

it("omits the result prompt and spacing for a rejected Markdown output", () => {
  const code: CodeCell = { kind: "code", source: "answer", count: 1, outputs: [] };
  const nb: Notebook = { language: "python", dropped: 0, notes: [], cells: [code] };
  const expected = buildNotebookBlueprint(nb, opts);
  code.outputs.push({ kind: "markdown", markdown: "rejected", result: true, count: 1 });
  const actual = buildNotebookBlueprint(nb, opts);
  expect(actual.truncated).toMatchObject({ dropped: 1, reason: expect.stringContaining("Markdown") });
  expect(actual.layers.map((l) => l.id)).toEqual(expected.layers.map((l) => l.id));
  expect(actual.size).toEqual(expected.size);
});
