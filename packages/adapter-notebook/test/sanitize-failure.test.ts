import { expect, it, vi } from "vitest";
import { sanitizeHtml } from "../src/sanitize";

vi.mock("dompurify", () => ({
  default: () => ({ isSupported: true, addHook: vi.fn(), sanitize: () => null }),
}));

it("drops notebook HTML when DOMPurify cannot parse it", () => {
  expect(sanitizeHtml("<p>unparsed content</p>", document)).toBe("");
});
