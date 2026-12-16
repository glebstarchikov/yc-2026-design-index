const buckets = new Map<string, { n: number; t: number }>()

export function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")
  return forwarded?.split(",")[0]?.trim() || "local"
}

export function allow(ip: string, max: number, windowMs = 10 * 60 * 1000) {
  const now = Date.now()
  const row = buckets.get(ip)
  if (!row || now - row.t > windowMs) {
    buckets.set(ip, { n: 1, t: now })
    return true
  }
  if (row.n >= max) return false
  row.n += 1
  return true
}

export function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status })
}
