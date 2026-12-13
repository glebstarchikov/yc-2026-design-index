import { CORS, filterDesigns, originOf, withAbsolute } from "@/lib/data";

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

export function GET(req: Request) {
  const u = new URL(req.url);
  const p = (k: string) => u.searchParams.get(k);
  const results = filterDesigns({
    batch: p("batch"), theme: p("theme"), stack: p("stack"), font: p("font"), cta: p("cta"),
    hero_visual: p("hero_visual"), has_yc_badge: p("has_yc_badge"), q: p("q"),
  });
  const limit = Math.max(1, Math.min(409, Number(p("limit") ?? 50) || 50));
  const offset = Math.max(0, Number(p("offset") ?? 0) || 0);
  const origin = originOf(req);
  return Response.json(
    { total: results.length, offset, limit, results: results.slice(offset, offset + limit).map((d) => withAbsolute(d, origin)) },
    { headers: { ...CORS, "Cache-Control": "public, max-age=300, s-maxage=86400" } },
  );
}
