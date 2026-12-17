import { useEffect, useMemo, useState } from "react";

type Operation = {
  key: string;
  method: string;
  path: string;
  summary: string;
  statuses: string[];
  examples: Record<string, unknown>;
};

type Rule = { status: number; delay: number; body?: unknown };
type LogEntry = { id: string; method: string; path: string; status: number; duration: number; time: string };

const starterSpec = `openapi: 3.0.3
info:
  title: Avenor Store API
  version: 1.0.0
paths:
  /products:
    get:
      summary: List products
      responses:
        "200":
          description: Product list
          content:
            application/json:
              schema:
                type: array
                items:
                  type: object
                  properties:
                    id: { type: integer, example: 101 }
                    name: { type: string, example: Aurora Keyboard }
                    price: { type: number, example: 129.9 }
  /products/{id}:
    get:
      summary: Get product
      responses:
        "200":
          description: Product details
          content:
            application/json:
              example: { id: 101, name: Aurora Keyboard, price: 129.9 }
        "404":
          description: Product not found
          content:
            application/json:
              example: { error: Product not found }
  /orders:
    post:
      summary: Create order
      responses:
        "201":
          description: Created
          content:
            application/json:
              example: { id: ord_demo_42, status: accepted }
`;

const methodColors: Record<string, string> = {
  get: "method-get",
  post: "method-post",
  put: "method-put",
  patch: "method-patch",
  delete: "method-delete"
};

function App() {
  const [source, setSource] = useState(starterSpec);
  const [specUrl, setSpecUrl] = useState("");
  const [operations, setOperations] = useState<Operation[]>([]);
  const [rules, setRules] = useState<Record<string, Rule>>({});
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [selectedKey, setSelectedKey] = useState("");
  const [notice, setNotice] = useState("Sample API ready");
  const [result, setResult] = useState<string>("Run an endpoint to inspect its response.");
  const [busy, setBusy] = useState(false);

  const selected = useMemo(
    () => operations.find((operation) => operation.key === selectedKey) ?? operations[0],
    [operations, selectedKey]
  );

  async function refresh() {
    const response = await fetch("/api/state");
    const state = await response.json();
    setOperations(state.operations);
    setRules(state.rules);
    setLogs(state.logs);
    setSelectedKey((current) => current || state.operations[0]?.key || "");
  }

  useEffect(() => {
    refresh().catch(() => setNotice("Mock server is offline"));
  }, []);

  async function loadSpec() {
    setBusy(true);
    try {
      const response = await fetch("/api/spec", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error);
      setOperations(payload.operations);
      setRules(payload.rules);
      setLogs([]);
      setSelectedKey(payload.operations[0]?.key ?? "");
      setNotice(`${payload.operations.length} operations loaded`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not load spec");
    } finally {
      setBusy(false);
    }
  }

  async function loadSpecFromUrl() {
    if (!specUrl.trim()) {
      setNotice("Enter an OpenAPI URL");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/spec-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: specUrl.trim() })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error);
      setSource(payload.source);
      setOperations(payload.operations);
      setRules(payload.rules);
      setLogs([]);
      setSelectedKey(payload.operations[0]?.key ?? "");
      setNotice(`${payload.operations.length} operations imported`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not import URL");
    } finally {
      setBusy(false);
    }
  }

  async function saveRule(next: Rule) {
    if (!selected) return;
    setRules((current) => ({ ...current, [selected.key]: next }));
    await fetch(`/api/scenarios/${encodeURIComponent(selected.key)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(next)
    });
    setNotice("Scenario updated");
  }

  async function runRequest() {
    if (!selected) return;
    setBusy(true);
    const path = selected.path.replace(/\{[^}]+\}/g, "101");
    const started = performance.now();
    try {
      const response = await fetch(`/mock${path}`, { method: selected.method.toUpperCase() });
      const data = await response.json();
      setResult(JSON.stringify({ status: response.status, duration: `${Math.round(performance.now() - started)}ms`, body: data }, null, 2));
      setNotice(`${selected.method.toUpperCase()} ${path} → ${response.status}`);
      await refresh();
    } catch {
      setNotice("Request failed");
    } finally {
      setBusy(false);
    }
  }

  const rule = selected ? rules[selected.key] ?? { status: 200, delay: 0 } : { status: 200, delay: 0 };
  const successCount = logs.filter((log) => log.status < 400).length;
  const errorCount = logs.length - successCount;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">A</div>
          <div>
            <strong>Avenor</strong>
            <span>MockLab</span>
          </div>
        </div>
        <nav className="topnav">
          <span className="server-status"><i /> Server running</span>
          <a href="#workspace">Workspace</a>
          <a href="https://github.com/avenorsoftware" target="_blank" rel="noreferrer">GitHub</a>
        </nav>
      </header>

      <main>
        <section className="hero">
          <div>
            <div className="product-label">OpenAPI mock server</div>
            <h1>Test API behavior without waiting for a backend</h1>
            <p>Load an OpenAPI document, configure response scenarios, and call the generated endpoints from one local workspace.</p>
          </div>
          <div className="metrics">
            <Metric label="Routes" value={operations.length} />
            <Metric label="Requests" value={logs.length} />
            <Metric label="Errors" value={errorCount} accent={errorCount > 0} />
          </div>
        </section>

        <section className="workspace-heading" id="workspace">
          <div>
            <h2>Workspace</h2>
            <p>Sample Store API</p>
          </div>
          <span>Changes apply immediately</span>
        </section>

        <section className="workspace-grid">
          <aside className="panel spec-panel">
            <PanelHeader title="OpenAPI source" badge="YAML or JSON" />
            <div className="url-import">
              <input
                type="url"
                value={specUrl}
                onChange={(event) => setSpecUrl(event.target.value)}
                placeholder="https://example.com/openapi.yaml"
                aria-label="OpenAPI document URL"
              />
              <button onClick={loadSpecFromUrl} disabled={busy}>Import</button>
            </div>
            <textarea value={source} onChange={(event) => setSource(event.target.value)} spellCheck={false} />
            <button className="primary-button" onClick={loadSpec} disabled={busy}>{busy ? "Loading…" : "Load specification"}</button>
          </aside>

          <section className="panel operations-panel">
            <PanelHeader title="Operations" badge={`${operations.length} routes`} />
            <div className="operation-list">
              {operations.map((operation) => (
                <button
                  className={`operation-card ${selected?.key === operation.key ? "active" : ""}`}
                  key={operation.key}
                  onClick={() => setSelectedKey(operation.key)}
                >
                  <span className={`method ${methodColors[operation.method] ?? ""}`}>{operation.method}</span>
                  <span><b>{operation.path}</b><small>{operation.summary}</small></span>
                  <span className="chevron">›</span>
                </button>
              ))}
            </div>
          </section>

          <section className="panel scenario-panel">
            <PanelHeader title="Response scenario" badge="Live" />
            {selected ? (
              <>
                <div className="selected-route">
                  <span className={`method ${methodColors[selected.method] ?? ""}`}>{selected.method}</span>
                  <div><b>{selected.path}</b><small>{selected.summary}</small></div>
                </div>
                <label>Status code <strong>{rule.status}</strong></label>
                <select value={rule.status} onChange={(event) => saveRule({ ...rule, status: Number(event.target.value) })}>
                  {Array.from(new Set([...selected.statuses.map(Number), 200, 201, 400, 404, 429, 500, 503])).sort().map((status) => (
                    <option value={status} key={status}>{status} · {status < 300 ? "Success" : status < 500 ? "Client failure" : "Server failure"}</option>
                  ))}
                </select>
                <label>Artificial latency <strong>{rule.delay} ms</strong></label>
                <input type="range" min="0" max="3000" step="100" value={rule.delay} onChange={(event) => saveRule({ ...rule, delay: Number(event.target.value) })} />
                <div className="latency-scale"><span>Instant</span><span>3 seconds</span></div>
                <button className="run-button" onClick={runRequest} disabled={busy}>Run request</button>
              </>
            ) : <div className="empty-state">Load a specification to begin.</div>}
          </section>
        </section>

        <section className="bottom-grid">
          <div className="panel response-panel">
            <PanelHeader title="Response" badge={notice} />
            <pre>{result}</pre>
          </div>
          <div className="panel log-panel">
            <PanelHeader title="Recent requests" badge={`${logs.length} events`} />
            <div className="log-table">
              {logs.length === 0 ? <div className="empty-state">Requests will appear here in real time.</div> : logs.slice(0, 6).map((log) => (
                <div className="log-row" key={log.id}>
                  <span className={`status-dot ${log.status >= 400 ? "bad" : ""}`} />
                  <b>{log.method}</b><code>{log.path}</code><span>{log.status}</span><span>{log.duration} ms</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <footer><span>Avenor MockLab</span><span>Local-first and self-hosted</span></footer>
    </div>
  );
}

function PanelHeader({ title, badge }: { title: string; badge: string }) {
  return <div className="panel-header"><h2>{title}</h2><b>{badge}</b></div>;
}

function Metric({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return <div className={`metric ${accent ? "accent" : ""}`}><strong>{String(value).padStart(2, "0")}</strong><span>{label}</span></div>;
}

export default App;
