import YAML from "yaml";

const HTTP_METHODS = ["get", "post", "put", "patch", "delete", "options", "head"] as const;

export type HttpMethod = (typeof HTTP_METHODS)[number];

export interface Operation {
  key: string;
  method: HttpMethod;
  path: string;
  summary: string;
  statuses: string[];
  examples: Record<string, unknown>;
}

export interface ScenarioRule {
  status: number;
  delay: number;
  body?: unknown;
}

interface SchemaObject {
  type?: string;
  example?: unknown;
  default?: unknown;
  enum?: unknown[];
  properties?: Record<string, SchemaObject>;
  items?: SchemaObject;
  format?: string;
}

function sampleFromSchema(schema?: SchemaObject): unknown {
  if (!schema) return { ok: true };
  if (schema.example !== undefined) return schema.example;
  if (schema.default !== undefined) return schema.default;
  if (schema.enum?.length) return schema.enum[0];
  if (schema.type === "array") return [sampleFromSchema(schema.items)];
  if (schema.type === "object" || schema.properties) {
    return Object.fromEntries(
      Object.entries(schema.properties ?? {}).map(([key, value]) => [key, sampleFromSchema(value)])
    );
  }
  if (schema.type === "integer" || schema.type === "number") return 42;
  if (schema.type === "boolean") return true;
  if (schema.format === "date-time") return "2026-01-01T12:00:00.000Z";
  return "string";
}

function responseExample(response: any): unknown {
  const media = response?.content?.["application/json"] ?? Object.values(response?.content ?? {})[0] as any;
  if (media?.example !== undefined) return media.example;
  const named = Object.values(media?.examples ?? {})[0] as any;
  if (named?.value !== undefined) return named.value;
  return sampleFromSchema(media?.schema);
}

export function parseOpenApi(source: string): Operation[] {
  const document = YAML.parse(source) as any;
  if (!document || typeof document !== "object" || !document.paths) {
    throw new Error("OpenAPI document must contain a paths object.");
  }

  const operations: Operation[] = [];
  for (const [path, pathItem] of Object.entries<any>(document.paths)) {
    for (const method of HTTP_METHODS) {
      const operation = pathItem?.[method];
      if (!operation) continue;
      const responses = operation.responses ?? {};
      const statuses = Object.keys(responses);
      const examples = Object.fromEntries(
        statuses.map((status) => [status, responseExample(responses[status])])
      );
      operations.push({
        key: `${method.toUpperCase()} ${path}`,
        method,
        path,
        summary: operation.summary ?? operation.operationId ?? `${method.toUpperCase()} ${path}`,
        statuses: statuses.length ? statuses : ["200"],
        examples
      });
    }
  }

  if (!operations.length) throw new Error("No supported operations were found in the document.");
  return operations;
}

export function matchesPath(template: string, actual: string): boolean {
  const templateParts = template.split("/").filter(Boolean);
  const actualParts = actual.split("/").filter(Boolean);
  if (templateParts.length !== actualParts.length) return false;
  return templateParts.every((part, index) =>
    /^\{[^}]+\}$/.test(part) || decodeURIComponent(actualParts[index]) === part
  );
}

export class MockEngine {
  operations: Operation[] = [];
  rules = new Map<string, ScenarioRule>();

  load(source: string): Operation[] {
    this.operations = parseOpenApi(source);
    this.rules.clear();
    for (const operation of this.operations) {
      const firstStatus = Number(operation.statuses[0]) || 200;
      this.rules.set(operation.key, { status: firstStatus, delay: 0 });
    }
    return this.operations;
  }

  configure(key: string, rule: ScenarioRule): void {
    if (!this.operations.some((operation) => operation.key === key)) {
      throw new Error(`Unknown operation: ${key}`);
    }
    this.rules.set(key, {
      status: Math.min(599, Math.max(100, Number(rule.status) || 200)),
      delay: Math.min(10_000, Math.max(0, Number(rule.delay) || 0)),
      body: rule.body
    });
  }

  resolve(method: string, path: string) {
    const operation = this.operations.find(
      (item) => item.method === method.toLowerCase() && matchesPath(item.path, path)
    );
    if (!operation) return null;
    const rule = this.rules.get(operation.key) ?? { status: 200, delay: 0 };
    const body = rule.body ?? operation.examples[String(rule.status)] ?? {
      ok: rule.status < 400,
      message: rule.status < 400 ? "Mock response" : "Simulated failure"
    };
    return { operation, rule, body };
  }
}
