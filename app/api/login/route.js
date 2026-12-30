import { check, configured, setSession, tooMany } from '@/lib/server/auth'
export async function POST(req) {
  if (!configured()) return Response.json({ error: 'setup' }, { status: 503 })
  const ip = (req.headers.get('x-forwarded-for') || 'local').split(',')[0]
  if (tooMany(ip)) return Response.json({ error: 'wait' }, { status: 429 })
  const { u, p } = await req.json().catch(() => ({}))
  if (!check(u, p, ip)) {
    await new Promise(r => setTimeout(r, 500))
    return Response.json({ error: 'wrong' }, { status: 401 })
  }
  await setSession(u)
  return Response.json({ u })
}
