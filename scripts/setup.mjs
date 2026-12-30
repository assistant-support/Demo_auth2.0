// npm run setup: hỏi mật khẩu của Mèo và Cá, chuỗi MongoDB, thử kết nối rồi ghi vào .env.local
// npm run db: chỉ thử lại kết nối MongoDB và chép tiến độ đang nằm trong data/ lên đó
import { createInterface } from 'node:readline/promises'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
const F = '.env.local', only = process.argv[2] === 'db'
const old = {}
if (existsSync(F)) for (const l of readFileSync(F, 'utf8').split('\n')) { const m = /^([A-Z_]+)=(.*)$/.exec(l.trim()); if (m) old[m[1]] = m[2].replace(/^"(.*)"$/, (_, x) => { try { return JSON.parse(`"${x}"`) } catch { return x } }) }
const r = createInterface({ input: process.stdin, output: process.stdout })
const yes = async q => /^(c|y)/i.test((await r.question(q + ' (c/k) ')).trim())
const keep = async (k, q) => (await r.question(old[k] ? `${q} (Enter để giữ như cũ): ` : `${q}: `)).trim() || old[k] || ''
const hint = e => {
  const s = String(e?.message || e)
  if (/bad auth|Authentication failed|auth/i.test(s)) return 'Sai tên hoặc mật khẩu. Vào Atlas, mục Database Access, đặt lại mật khẩu rồi chép chuỗi mới.'
  if (/ENOTFOUND|querySrv|EBADNAME|EAI_AGAIN/i.test(s)) return 'Không tìm thấy máy chủ. Kiểm tra lại chuỗi kết nối và mạng.'
  if (/Server selection|timed out|ETIMEDOUT|ECONNREFUSED|tls|ssl/i.test(s)) return 'Atlas chưa cho máy này vào. Vào mục Network Access, thêm 0.0.0.0/0 (Vercel cũng cần dòng này), đợi một phút rồi thử lại.'
  return s
}
async function connect(uri) {
  const { MongoClient } = await import('mongodb')
  const c = new MongoClient(uri, { serverSelectionTimeoutMS: 9000 })
  try {
    const db = (await c.connect()).db(old.MONGODB_DB || 'meoca'), t = db.collection('thu')
    await t.insertOne({ _id: 'thu', at: new Date() }).catch(e => { if (e.code !== 11000) throw e })
    await t.deleteOne({ _id: 'thu' })
    return { c, db }
  } catch (e) { await c.close().catch(() => {}); throw e }
}
async function move(db) {
  for (const u of ['meo', 'ca']) {
    const f = `data/${u}.json`
    if (!existsSync(f)) continue
    const items = Object.entries(JSON.parse(readFileSync(f, 'utf8')).items || {})
    if (!items.length || !(await yes(`Có ${items.length} mục tiến độ của ${u === 'meo' ? 'Mèo' : 'Cá'} trong ${f}. Chép lên MongoDB?`))) continue
    const m = await db.collection('meta').findOneAndUpdate({ _id: u }, { $inc: { rev: 1 } }, { upsert: true, returnDocument: 'after' }), rev = (m.value || m).rev
    try { await db.collection('items').bulkWrite(items.map(([k, [v, t]]) => ({ updateOne: { filter: { _id: `${u}|${k}`, t: { $lt: t } }, update: { $set: { u, k, v, t, r: rev } }, upsert: true } })), { ordered: false }) } catch (e) { if (e.code !== 11000) throw e }
    console.log('  Đã chép. Mục nào trên MongoDB mới hơn thì giữ bản trên đó.')
  }
}
let uri = ''
if (!only) {
  console.log('Mật khẩu dưới đây là để Mèo và Cá vào web, tự đặt.')
  for (const [k, q] of [['MEO_PASSWORD', 'Mật khẩu cho Mèo'], ['CA_PASSWORD', 'Mật khẩu cho Cá']]) for (;;) {
    const v = await keep(k, q)
    if (v.length >= 4 && !/[$"'\\#\s]/.test(v)) { old[k] = v; break }
    console.log('Cần ít nhất 4 ký tự, không có khoảng trắng và các dấu $ " \' \\ #'); delete old[k]
  }
}
for (;;) {
  uri = only && old.MONGODB_URI && !uri ? old.MONGODB_URI : await keep('MONGODB_URI', 'Chuỗi MongoDB, bắt đầu bằng mongodb+srv:// (bỏ trống thì lưu vào thư mục data/)')
  if (!uri) break
  if (/[$"'\s]/.test(uri)) { console.log('Mật khẩu trong chuỗi có ký tự đặc biệt. Vào Atlas đặt mật khẩu chỉ gồm chữ và số (nút Autogenerate) cho đơn giản.'); old.MONGODB_URI = ''; continue }
  if (!/^mongodb(\+srv)?:\/\//.test(uri) || /<.*>/.test(uri)) { console.log('Chuỗi chưa đúng. Chép nguyên chuỗi trong Atlas, mục Connect, Drivers, rồi thay phần trong dấu < > bằng mật khẩu thật.'); old.MONGODB_URI = ''; continue }
  process.stdout.write('Đang thử kết nối… ')
  try { const { c, db } = await connect(uri); console.log('được, đọc và ghi đều tốt.'); await move(db); await c.close(); break } catch (e) { console.log('chưa được.\n  ' + hint(e)); if (!(await yes('Thử lại?'))) break; old.MONGODB_URI = uri }
}
old.MONGODB_URI = uri
old.SESSION_SECRET ||= randomBytes(32).toString('hex')
const line = ([k, v]) => `${k}=${/^[\w\-+.:/@?=&%]*$/.test(v) ? v : JSON.stringify(v)}`
writeFileSync(F, Object.entries(old).map(line).join('\n') + '\n', { mode: 0o600 })
console.log(`\nĐã ghi ${F}. File này giữ trên máy bạn, không đẩy lên GitHub.\nChạy thử: npm run dev\nĐưa lên Vercel: vào Settings, Environment Variables, dán nội dung ${F} vào rồi Deploy.`)
r.close()
