import { describe, expect, it } from "vitest";
import { matchesPath, MockEngine, parseOpenApi } from "./mock-engine";

const spec = `
openapi: 3.0.3
info: { title: Demo, version: 1.0.0 }
paths:
  /users/{id}:
    get:
      summary: Get user
      responses:
        "200":
          description: ok
          content:
            application/json:
              schema:
                type: object
                properties:
                  id: { type: integer }
                  name: { type: string, example: Ada }
`;

describe("mock engine", () => {
  it("extracts operations and samples schemas", () => {
    const operations = parseOpenApi(spec);
    expect(operations).toHaveLength(1);
    expect(operations[0].examples["200"]).toEqual({ id: 42, name: "Ada" });
  });

  it("matches templated paths", () => {
    expect(matchesPath("/users/{id}", "/users/123")).toBe(true);
    expect(matchesPath("/users/{id}", "/products/123")).toBe(false);
  });

  it("applies a failure scenario", () => {
    const engine = new MockEngine();
    engine.load(spec);
    engine.configure("GET /users/{id}", { status: 503, delay: 250 });
    const result = engine.resolve("GET", "/users/7");
    expect(result?.rule).toMatchObject({ status: 503, delay: 250 });
  });
});
