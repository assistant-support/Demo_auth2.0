import { whoami } from '@/lib/server/auth'
import { kind, store } from '@/lib/server/store'
export const dynamic = 'force-dynamic'
const no = (error, status) => Response.json({ error }, { status })

export async function GET(req) {
  const u = await whoami()
  if (!u) return no('login', 401)
  if (kind === 'none') return no('nodb', 503)
  return Response.json(await store.pull(u, +new URL(req.url).searchParams.get('since') || 0))
}
// Nhận các mục vừa sửa, trả lại phần máy này chưa có
export async function POST(req) {
  const u = await whoami()
  if (!u) return no('login', 401)
  if (kind === 'none') return no('nodb', 503)
  const { items, since } = await req.json().catch(() => ({}))
  if (!Array.isArray(items) || items.length > 800) return no('bad', 400)
  const now = Date.now() + 60e3
  const ok = items.filter(x => Array.isArray(x) && typeof x[0] === 'string' && x[0].length > 0 && x[0].length <= 60 && x[1] !== undefined && Number.isFinite(x[2]) && JSON.stringify(x[1]).length < 20000).map(([k, v, t]) => [k, v, Math.min(t, now)])
  if (ok.length) await store.push(u, ok)
  return Response.json(await store.pull(u, +since || 0))
}
