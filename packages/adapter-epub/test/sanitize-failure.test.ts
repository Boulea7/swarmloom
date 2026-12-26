import { AssetUrls, ContentBudget, FontReport, ZipArchive } from "@swarmloom/adapter-odf/kit";
import { strToU8, zipSync } from "fflate";
import { expect, it, vi } from "vitest";
import { BookRenderer } from "../src/chapter";
import { epubAdapter, readBook } from "../src/index";

vi.mock("dompurify", () => ({ default: () => ({ sanitize: () => null }) }));

function book() {
  return zipSync({
    mimetype: strToU8("application/epub+zip"),
    "META-INF/container.xml": strToU8('<container><rootfile full-path="book.opf"/></container>'),
    "book.opf": strToU8(
      '<package><manifest><item id="c" href="c.xhtml" media-type="application/xhtml+xml"/></manifest>' +
        '<spine><itemref idref="c"/></spine></package>',
    ),
    "c.xhtml": strToU8(
      "<html><head><style>p { color: red; background: url(missing.png) } " +
        "@font-face { font-family: Bad; src: url(f.otf) }</style></head><body><p>Chapter</p></body></html>",
    ),
    "f.otf": strToU8("unused"),
  });
}

it("skips a chapter DOMPurify cannot parse instead of rendering null as text", async () => {
  const bytes = book();
  await expect(epubAdapter.load({ bytes }, { document, width: 900, theme: "light" })).rejects.toMatchObject({
    code: "empty",
  });
});

it("does not register styles or resources from a rejected chapter", () => {
  const zip = ZipArchive.open(book(), "epub");
  const assets = new AssetUrls(window.URL, window.Blob);
  const renderer = new BookRenderer(zip, readBook(zip, window), assets, window, new FontReport());
  expect(() => renderer.chapter("c.xhtml", new ContentBudget())).toThrow(/could not be sanitised/);
  expect(renderer.css()).toBe("");
  expect(renderer.fonts()).toEqual([]);
  expect(renderer.stats.missingImages).toBe(0);
});
