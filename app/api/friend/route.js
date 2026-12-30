// Tiến độ của cả hai người. ?v=<rev cũ> thì chỉ trả dữ liệu khi có thay đổi.
import { USERS, whoami } from '@/lib/server/auth'
import { kind, store } from '@/lib/server/store'
import { dayN, summarize } from '@/lib/summary'
export const dynamic = 'force-dynamic'
export async function GET(req) {
  if (!(await whoami())) return Response.json({ error: 'login' }, { status: 401 })
  if (kind === 'none') return Response.json({ error: 'nodb' }, { status: 503 })
  const q = new URL(req.url).searchParams
  const today = +q.get('d') || dayN()
  const v = (await Promise.all(USERS.map(u => store.rev(u)))).join('-') + '-' + today
  if (q.get('v') === v) return Response.json({ v, same: 1 })
  const [meo, ca] = await Promise.all(USERS.map(async u => summarize((await store.pull(u, 0)).items, today)))
  return Response.json({ v, meo, ca })
}
