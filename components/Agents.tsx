"use client";

import { useEffect, useState } from "react";
import Code, { copy } from "./Code";

const EXAMPLES: Record<string, Record<string, unknown>> = {
  search_designs: { batch: "W26", theme: "light", font: "serif", limit: 3 },
  get_design: { slug: "21st" },
  get_design_rules: {},
  get_design_stats: {},
};

export default function Agents() {
  const [origin, setOrigin] = useState("https://yc-2026-design-index.vercel.app");
  useEffect(() => setOrigin(window.location.origin), []);
  const mcpUrl = origin + "/api/mcp";
  const [client, setClient] = useState<"claude" | "cursor" | "codex" | "curl">("claude");
  const [tool, setTool] = useState("search_designs");
  const [args, setArgs] = useState(JSON.stringify(EXAMPLES.search_designs));
  const [out, setOut] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const configs = {
    claude: `claude mcp add --transport http yc-designs ${mcpUrl}`,
    cursor: JSON.stringify({ mcpServers: { "yc-designs": { url: mcpUrl } } }, null, 2) + "\n\n// ~/.cursor/mcp.json or .cursor/mcp.json",
    codex: `# ~/.codex/config.toml\n[mcp_servers.yc-designs]\nurl = "${mcpUrl}"`,
    curl: `curl -X POST ${mcpUrl} \\\n  -H "Content-Type: application/json" \\\n  -H "Accept: application/json, text/event-stream" \\\n  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`,
  };

  async function run() {
    setBusy(true);
    try {
      const parsed = args.trim() ? JSON.parse(args) : {};
      const r = await fetch("/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: tool, arguments: parsed } }),
      });
      const j = await r.json();
      const text = j?.result?.content?.[0]?.text;
      setOut(text ?? JSON.stringify(j, null, 2));
    } catch (e) {
      setOut("Error: " + (e instanceof Error ? e.message : String(e)));
    } finally {
      setBusy(false);
    }
  }

  const eps: [string, string, string][] = [
    ["POST", "/api/mcp", "Remote MCP server (Streamable HTTP, JSON-RPC 2.0, stateless). Tools: search_designs, get_design, get_design_stats, get_design_rules."],
    ["GET", "/llms.txt", "Short index for agents: what is here and how to query it."],
    ["GET", "/llms-full.txt", "The full research write-up plus a one-line listing of all 409 sites."],
    ["GET", "/api/companies", "Filter with batch, theme, stack, font, cta, hero_visual, has_yc_badge, q, limit, offset. CORS open."],
    ["GET", "/api/stats", "The full quantitative breakdown as JSON."],
    ["GET", "/screenshots/{batch}/{slug}.webp", "1200px WebP hero screenshot for each site."],
  ];

  return (
    <div className="page">
      <h1>Use it from your coding agent</h1>
      <p className="lede">Point Claude Code, Cursor or Codex at the MCP server and ask for references while you build: “show me dark W26 sites with a serif headline” or “what do most YC 2026 sites put in the hero?”. No key, no sign-in.</p>
      <div className="urlbox">
        <code>{mcpUrl}</code>
        <button onClick={() => { copy(mcpUrl); setCopied(true); setTimeout(() => setCopied(false), 1200); }}>{copied ? "Copied" : "Copy URL"}</button>
      </div>

      <h2>Connect</h2>
      <div className="codetabs">
        {(["claude", "cursor", "codex", "curl"] as const).map((c) => (
          <button key={c} className={client === c ? "on" : ""} onClick={() => setClient(c)}>{{ claude: "Claude Code", cursor: "Cursor", codex: "Codex", curl: "curl" }[c]}</button>
        ))}
      </div>
      <Code text={configs[client]} />

      <h2>Endpoints</h2>
      <div className="endpoints">
        {eps.map(([m, p, d]) => (
          <div className="ep" key={p}>
            <span className="mth">{m}</span>
            {m === "GET" && !p.includes("{") ? <a className="mono" href={p === "/api/companies" ? p + "?batch=W26&limit=3" : p} target="_blank" rel="noreferrer">{p}</a> : <span className="mono">{p}</span>}
            <span className="d">{d}</span>
          </div>
        ))}
      </div>

      <h2>Test an MCP tool</h2>
      <div className="tester">
        <div className="row">
          <select value={tool} onChange={(e) => { setTool(e.target.value); setArgs(JSON.stringify(EXAMPLES[e.target.value])); }} aria-label="Tool">
            {Object.keys(EXAMPLES).map((t) => <option key={t}>{t}</option>)}
          </select>
          <input className="mono args" value={args} onChange={(e) => setArgs(e.target.value)} aria-label="Arguments (JSON)" spellCheck={false} />
          <button type="button" className="run" onClick={run} disabled={busy}>{busy ? "Running…" : "Run tools/call"}</button>
        </div>
        {out && <Code text={out} />}
      </div>
    </div>
  );
}
