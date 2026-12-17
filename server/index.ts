import express from "express";
import { rateLimit } from "express-rate-limit";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { MockEngine } from "./mock-engine";
import { fetchSpec } from "./spec-loader";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const engine = new MockEngine();
const sample = readFileSync(join(root, "samples/store.yaml"), "utf8");
engine.load(sample);

type LogEntry = {
  id: string;
  method: string;
  path: string;
  status: number;
  duration: number;
  time: string;
};

const logs: LogEntry[] = [];
const app = express();
app.use(rateLimit({ windowMs: 60_000, limit: 180, standardHeaders: "draft-8", legacyHeaders: false }));
app.use(express.json({ limit: "2mb" }));

app.get("/api/state", (_request, response) => {
  response.json({
    operations: engine.operations,
    rules: Object.fromEntries(engine.rules),
    logs
  });
});

app.post("/api/spec", (request, response) => {
  try {
    const operations = engine.load(String(request.body?.source ?? ""));
    logs.splice(0, logs.length);
    response.json({ operations, rules: Object.fromEntries(engine.rules) });
  } catch (error) {
    response.status(400).json({ error: error instanceof Error ? error.message : "Invalid OpenAPI document" });
  }
});

app.post("/api/spec-url", async (request, response) => {
  try {
    const source = await fetchSpec(String(request.body?.url ?? ""));
    const operations = engine.load(source);
    logs.splice(0, logs.length);
    response.json({ source, operations, rules: Object.fromEntries(engine.rules) });
  } catch (error) {
    response.status(400).json({ error: error instanceof Error ? error.message : "Could not load OpenAPI URL" });
  }
});

app.put("/api/scenarios/:key", (request, response) => {
  try {
    engine.configure(decodeURIComponent(request.params.key), request.body);
    response.json({ ok: true, rule: engine.rules.get(decodeURIComponent(request.params.key)) });
  } catch (error) {
    response.status(400).json({ error: error instanceof Error ? error.message : "Invalid scenario" });
  }
});

app.delete("/api/logs", (_request, response) => {
  logs.splice(0, logs.length);
  response.status(204).end();
});

app.all(/^\/mock(?:\/.*)?$/, async (request, response) => {
  const path = request.path.replace(/^\/mock/, "") || "/";
  const result = engine.resolve(request.method, path);
  if (!result) {
    response.status(404).json({ error: "No mock operation matches this request", method: request.method, path });
    return;
  }

  const startedAt = Date.now();
  if (result.rule.delay) await new Promise((resolve) => setTimeout(resolve, result.rule.delay));
  const duration = Date.now() - startedAt;
  logs.unshift({
    id: crypto.randomUUID(),
    method: request.method,
    path,
    status: result.rule.status,
    duration,
    time: new Date().toISOString()
  });
  logs.splice(50);
  response.status(result.rule.status).json(result.body);
});

app.use(express.static(join(root, "dist")));
app.get(/^\/(?!api|mock).*/, (_request, response) => {
  response.sendFile(join(root, "dist/index.html"));
});

const port = Number(process.env.PORT ?? 8787);
app.listen(port, () => {
  console.log(`Avenor MockLab server running on http://localhost:${port}`);
});
