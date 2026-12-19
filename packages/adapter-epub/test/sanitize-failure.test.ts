import { strToU8, zipSync } from "fflate";
import { expect, it, vi } from "vitest";
import { epubAdapter } from "../src/index";

vi.mock("dompurify", () => ({ default: () => ({ sanitize: () => null }) }));

it("skips a chapter DOMPurify cannot parse instead of rendering null as text", async () => {
  const bytes = zipSync({
    mimetype: strToU8("application/epub+zip"),
    "META-INF/container.xml": strToU8('<container><rootfile full-path="book.opf"/></container>'),
    "book.opf": strToU8(
      '<package><manifest><item id="c" href="c.xhtml" media-type="application/xhtml+xml"/></manifest>' +
        '<spine><itemref idref="c"/></spine></package>',
    ),
    "c.xhtml": strToU8("<html><body><p>Chapter</p></body></html>"),
  });
  await expect(epubAdapter.load({ bytes }, { document, width: 900, theme: "light" })).rejects.toMatchObject({
    code: "empty",
  });
});
