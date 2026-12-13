import { CORS, originOf } from "@/lib/data";
import { handleRpc, SERVER_INFO, SUPPORTED_VERSIONS, TOOLS } from "@/lib/mcp";

const headers = { ...CORS, "Cache-Control": "no-store" };

export function OPTIONS() {
  return new Response(null, { status: 204, headers });
}

export function GET(req: Request) {
  // Stateless server: no server-initiated SSE stream. MCP clients asking for one get 405, per the Streamable HTTP spec.
  if ((req.headers.get("accept") ?? "").includes("text/event-stream")) {
    return new Response("Method Not Allowed: this stateless MCP server does not offer a GET SSE stream. POST JSON-RPC messages instead.", {
      status: 405,
      headers: { ...headers, Allow: "POST, OPTIONS" },
    });
  }
  return Response.json(
    {
      status: "ok",
      server: SERVER_INFO,
      transport: "streamable-http (stateless, JSON responses)",
      endpoint: originOf(req) + "/api/mcp",
      protocolVersions: SUPPORTED_VERSIONS,
      tools: TOOLS.map((t) => ({ name: t.name, description: t.description })),
      usage: "POST JSON-RPC 2.0 messages (initialize, tools/list, tools/call) with Content-Type: application/json.",
    },
    { headers },
  );
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400, headers });
  }
  const origin = originOf(req);
  if (Array.isArray(body)) {
    const out = body.map((m) => handleRpc(m, origin)).filter((x) => x !== null);
    if (out.length === 0) return new Response(null, { status: 202, headers });
    return Response.json(out, { headers });
  }
  const res = handleRpc(body as Parameters<typeof handleRpc>[0], origin);
  if (res === null) return new Response(null, { status: 202, headers });
  return Response.json(res, { headers });
}
