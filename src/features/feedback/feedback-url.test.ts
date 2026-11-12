import { describe, expect, it } from "vitest";
import { feedbackUrl } from "./feedback-url";

describe("feedback page context", () => {
  it("prefills only a canonical page path, without queries or fragments", () => {
    const url = new URL(feedbackUrl("/notes/js-promises?token=private#answer"));
    expect(url.origin).toBe("https://docs.google.com");
    expect(url.searchParams.get("entry.2090054890")).toBe("https://lab.fantajin.com/notes/js-promises");
    expect(url.href).not.toContain("private");
  });
  it("keeps external origins out and encodes Korean paths", () => {
    for (const value of ["//evil.test/path", "https://evil.test", "\\evil.test"]) {
      expect(new URL(feedbackUrl(value)).searchParams.get("entry.2090054890")).toBe("https://lab.fantajin.com/");
    }
    expect(new URL(feedbackUrl("/notes/자바스크립트")).searchParams.get("entry.2090054890")).toBe("https://lab.fantajin.com/notes/자바스크립트");
  });
});
