import { describe, expect, it } from "vitest";
import { currentSiteUrl, officialSiteUrl } from "@/lib/site";

describe("Mirrivo URLs", () => {
  it("moves an old official URL to the new domain and preserves its path", () => {
    expect(currentSiteUrl("https://chromemirror.rakibhq.xyz/api/auth?source=app#start"))
      .toBe(`${officialSiteUrl}/api/auth?source=app#start`);
  });

  it("keeps local and self-hosted URLs", () => {
    for (const url of [officialSiteUrl, "http://localhost:3000", "https://profiles.example.org"]) {
      expect(currentSiteUrl(url)).toBe(url);
    }
  });
});
