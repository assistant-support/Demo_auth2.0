/* Chạy bộ chấm phát âm ở luồng riêng để màn hình không bị đứng */
importScripts('/ear/ort.wasm.min.js', '/ear/core.js')
ort.env.wasm.wasmPaths = '/ear/'
ort.env.wasm.numThreads = 1
let ear = null
const get = async (f, on) => {
  const r = await fetch('/ear/' + f); if (!r.ok) throw Error(f)
  const rd = r.body?.getReader(); if (!rd) return new Uint8Array(await r.arrayBuffer())
  const a = []; let n = 0
  for (;;) { const { done, value } = await rd.read(); if (done) break; a.push(value); n += value.length; on(value.length) }
  const o = new Uint8Array(n); let i = 0; for (const x of a) { o.set(x, i); i += x.length } return o
}
async function init() {
  const meta = await (await fetch('/ear/meta.json')).json(), all = meta.size; let n = 0
  const on = k => { n += k; postMessage({ load: Math.min(0.99, n / all) }) }
  const [w, ...b] = await Promise.all(['ort.bin', 'enc.onnx', 'dec.onnx', 'joi.onnx', 'head.onnx'].map(f => get(f, on)))
  // ort.bin là file wasm đã nén gzip cho nhẹ đường truyền
  ort.env.wasm.wasmBinary = w[0] === 0x1f && w[1] === 0x8b ? await new Response(new Blob([w]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : w.buffer
  const s = []; for (const x of b) s.push(await ort.InferenceSession.create(x, { executionProviders: ['wasm'] }))
  ear = new EarCore.Ear(ort, { enc: s[0], dec: s[1], joi: s[2], head: s[3] }, meta)
}
let ready = null
onmessage = async e => {
  const { id, pcm, sr, ps } = e.data
  try {
    await (ready ||= init())
    postMessage(pcm ? { id, r: await ear.score(pcm, sr, ps) } : { id, r: { ok: 1 } })
  } catch (x) { if (!ear) ready = null; postMessage({ id, e: String(x?.message || x) }) }
}
