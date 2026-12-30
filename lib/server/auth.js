// Đăng nhập 2 tài khoản cố định: meo và ca. Mật khẩu nằm trong biến môi trường.
import crypto from 'node:crypto'
import { cookies } from 'next/headers'

export const USERS = ['meo', 'ca']
const COOKIE = 'mc'
const DAYS = 60
const onCloud = !!process.env.VERCEL
const pass = u => (u === 'meo' ? process.env.MEO_PASSWORD : process.env.CA_PASSWORD) || ''
const secret = () => process.env.SESSION_SECRET || (onCloud ? '' : 'chi-dung-khi-chay-tren-may-ca-nhan')

// Chạy trên máy cá nhân mà chưa đặt mật khẩu thì cho chọn tài khoản luôn.
export const openMode = () => !onCloud && !process.env.MEO_PASSWORD && !process.env.CA_PASSWORD
export const configured = () => openMode() || !!(pass('meo') && pass('ca') && secret())

const sign = s => crypto.createHmac('sha256', secret()).update(s).digest('base64url')
const same = (a, b) => crypto.timingSafeEqual(crypto.createHash('sha256').update(a).digest(), crypto.createHash('sha256').update(b).digest())

const fails = new Map()
export function tooMany(ip) {
  const f = fails.get(ip)
  return !!f && f.n >= 8 && Date.now() - f.t < 10 * 60e3
}
export function check(u, p, ip) {
  if (!USERS.includes(u)) return false
  if (openMode()) return true
  const ok = typeof p === 'string' && p.length < 200 && same(p, pass(u))
  if (ok) fails.delete(ip)
  else {
    const f = fails.get(ip)
    fails.set(ip, { n: f && Date.now() - f.t < 10 * 60e3 ? f.n + 1 : 1, t: Date.now() })
  }
  return ok
}
export async function setSession(u) {
  const body = `${u}.${Date.now() + DAYS * 864e5}`
  ;(await cookies()).set(COOKIE, `${body}.${sign(body)}`, { httpOnly: true, sameSite: 'lax', secure: onCloud, path: '/', maxAge: DAYS * 86400 })
}
export async function clearSession() {
  ;(await cookies()).delete(COOKIE)
}
export async function whoami() {
  if (!configured()) return null
  const [u, exp, sig] = ((await cookies()).get(COOKIE)?.value || '').split('.')
  if (!u || !exp || !sig || !USERS.includes(u) || +exp < Date.now()) return null
  return same(sig, sign(`${u}.${exp}`)) ? u : null
}
