import { CORS, stats } from "@/lib/data";

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

export function GET() {
  return Response.json(stats, { headers: { ...CORS, "Cache-Control": "public, max-age=300, s-maxage=86400" } });
}
