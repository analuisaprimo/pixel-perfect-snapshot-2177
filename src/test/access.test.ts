import { afterEach, describe, expect, it, vi } from "vitest";
import { isValidAccessCode } from "@/lib/access.server";

describe("shared app access code", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("uses 623592 when no server override is configured", () => {
    vi.stubEnv("FORMA_ACCESS_CODE", "");

    expect(isValidAccessCode("623592")).toBe(true);
    expect(isValidAccessCode("623501")).toBe(false);
  });

  it("supports a server-only code override", () => {
    vi.stubEnv("FORMA_ACCESS_CODE", "804216");

    expect(isValidAccessCode("804216")).toBe(true);
    expect(isValidAccessCode("623592")).toBe(false);
  });
});
