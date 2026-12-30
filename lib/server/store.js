// Nơi lưu tiến độ. Có MONGODB_URI thì dùng MongoDB, không thì ghi file data/meo.json và data/ca.json.
// Mỗi mục là [khóa, giá trị, thời điểm sửa]. Mỗi lần ghi tăng "rev", nên máy chỉ cần tải phần thay đổi.
import fs from 'node:fs/promises'
import path from 'node:path'

const URI = process.env.MONGODB_URI
export const kind = URI ? 'mongo' : process.env.VERCEL ? 'none' : 'file'

/* ---------- MongoDB ---------- */
let client
async function mongo() {
  const { MongoClient } = await import('mongodb')
  if (!client) {
    client = global._mc ||= new MongoClient(URI, { maxPoolSize: 5, serverSelectionTimeoutMS: 6000 }).connect()
    client.then(c => c.db(process.env.MONGODB_DB || 'meoca').collection('items').createIndex({ u: 1, r: 1 })).catch(() => { client = global._mc = null })
  }
  return (await client).db(process.env.MONGODB_DB || 'meoca')
}
const mongoStore = {
  async pull(u, since) {
    const db = await mongo()
    const meta = await db.collection('meta').findOne({ _id: u })
    // lùi 2 nhịp phòng khi hai máy ghi cùng lúc
    const rows = await db.collection('items').find({ u, ...(since ? { r: { $gt: since - 2 } } : {}) }, { projection: { k: 1, v: 1, t: 1 } }).toArray()
    return { rev: meta?.rev || 0, items: rows.map(x => [x.k, x.v, x.t]) }
  },
  async push(u, items) {
    const db = await mongo()
    const m = await db.collection('meta').findOneAndUpdate({ _id: u }, { $inc: { rev: 1 } }, { upsert: true, returnDocument: 'after' })
    const r = (m.value || m).rev
    try {
      await db.collection('items').bulkWrite(items.map(([k, v, t]) => ({ updateOne: { filter: { _id: `${u}|${k}`, t: { $lt: t } }, update: { $set: { u, k, v, t, r } }, upsert: true } })), { ordered: false })
    } catch (e) {
      // 11000: trên máy chủ đã có bản mới hơn, giữ bản đó
      if (e.code !== 11000) throw e
    }
  },
  async rev(u) { return (await (await mongo()).collection('meta').findOne({ _id: u }))?.rev || 0 },
}

/* ---------- File ---------- */
const DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data')
const mem = (global._mcFile ||= {})
let lock = Promise.resolve()
async function load(u) {
  if (!mem[u]) {
    try { mem[u] = JSON.parse(await fs.readFile(path.join(/*turbopackIgnore: true*/ DIR, u + '.json'), 'utf8')) }
    catch (e) { if (e.code !== 'ENOENT') throw e; mem[u] = { rev: 0, items: {} } }
  }
  return mem[u]
}
const fileStore = {
  async pull(u, since) {
    const d = await load(u)
    return { rev: d.rev, items: Object.entries(d.items).filter(([, x]) => !since || x[2] > since).map(([k, x]) => [k, x[0], x[1]]) }
  },
  push(u, items) {
    return (lock = lock.catch(() => {}).then(async () => {
      const d = await load(u)
      const r = d.rev + 1
      for (const [k, v, t] of items) if (!d.items[k] || d.items[k][1] < t) d.items[k] = [v, t, r]
      d.rev = r
      await fs.mkdir(DIR, { recursive: true })
      const f = path.join(/*turbopackIgnore: true*/ DIR, u + '.json')
      await fs.writeFile(f + '.tmp', JSON.stringify(d))
      await fs.rename(f + '.tmp', f)
    }))
  },
  async rev(u) { return (await load(u)).rev },
}
export const store = URI ? mongoStore : fileStore
