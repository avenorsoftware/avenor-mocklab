import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchSpec } from "./spec-loader";

describe("fetchSpec", () => {
  afterEach(() => vi.restoreAllMocks());

  it("rejects unsupported URL protocols", async () => {
    await expect(fetchSpec("file:///tmp/openapi.yaml")).rejects.toThrow("Only HTTP and HTTPS");
  });

  it("returns a remote OpenAPI document", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      new Response("openapi: 3.0.3", { status: 200 })
    ));
    await expect(fetchSpec("https://example.com/openapi.yaml")).resolves.toBe("openapi: 3.0.3");
  });

  it("reports non-success responses", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("missing", { status: 404 })));
    await expect(fetchSpec("https://example.com/missing.yaml")).rejects.toThrow("returned 404");
  });
});
