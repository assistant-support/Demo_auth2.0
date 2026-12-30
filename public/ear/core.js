/* Chấm phát âm ngay trên máy. Mô hình nền: zipformer KWS zh-en 3M (k2-fsa, Apache 2.0), lớp chấm âm tiết huấn luyện thêm cho web này.
   Vào: sóng âm và pinyin mẫu. Ra: từng âm tiết với thanh mẫu, vận mẫu, thanh điệu đúng hay lệch, nghe giống âm nào. */
(function (root) {
  const W0 = 7, W1 = 9, NB = 80
  /* ---------- đặc trưng fbank, giống Kaldi ---------- */
  const FL = 400, FS = 160, NF = 512
  let win = null, mel = null, cosT, sinT, rev
  function prep() {
    win = Float64Array.from({ length: FL }, (_, i) => Math.pow(0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (FL - 1)), 0.85))
    const m = f => 1127 * Math.log(1 + f / 700), lo = m(20), hi = m(7600), d = (hi - lo) / (NB + 1), bw = 16000 / NF
    mel = Array.from({ length: NB }, (_, b) => { const l = lo + b * d, c = l + d, r = c + d, o = []; for (let i = 0; i < NF / 2; i++) { const x = m(bw * i); if (x > l && x < r) o.push([i, x <= c ? (x - l) / (c - l) : (r - x) / (r - c)]) } return o })
    cosT = new Float64Array(NF / 2); sinT = new Float64Array(NF / 2)
    for (let i = 0; i < NF / 2; i++) { cosT[i] = Math.cos((2 * Math.PI * i) / NF); sinT[i] = Math.sin((2 * Math.PI * i) / NF) }
    rev = new Uint16Array(NF); for (let i = 0; i < NF; i++) { let r = 0; for (let b = 0; b < 9; b++) if (i & (1 << b)) r |= 1 << (8 - b); rev[i] = r }
  }
  function fft(re, im) {
    for (let i = 0; i < NF; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t } }
    for (let s = 2; s <= NF; s <<= 1) { const h = s >> 1, q = NF / s; for (let i = 0; i < NF; i += s) for (let k = 0; k < h; k++) { const c = cosT[k * q], z = -sinT[k * q], a = i + k, b = a + h, x = re[b] * c - im[b] * z, y = re[b] * z + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y } }
  }
  function fbank(x) {
    if (!win) prep()
    const n = Math.floor((x.length + FS / 2) / FS), out = new Float32Array(n * NB), re = new Float64Array(NF), im = new Float64Array(NF), f = new Float64Array(FL), L = x.length
    for (let t = 0; t < n; t++) {
      const s = t * FS + FS / 2 - FL / 2
      let mu = 0
      for (let i = 0; i < FL; i++) { let k = s + i; while (k < 0 || k >= L) k = k < 0 ? -k - 1 : 2 * L - 1 - k; f[i] = x[k]; mu += x[k] }
      mu /= FL
      for (let i = 0; i < FL; i++) f[i] -= mu
      re.fill(0); im.fill(0)
      for (let i = FL - 1; i > 0; i--) re[i] = (f[i] - 0.97 * f[i - 1]) * win[i]
      re[0] = (f[0] - 0.97 * f[0]) * win[0]
      fft(re, im)
      for (let b = 0; b < NB; b++) { let e = 0; for (const [i, w] of mel[b]) e += w * (re[i] * re[i] + im[i] * im[i]); out[t * NB + b] = Math.log(Math.max(e, 1.1920928955078125e-7)) }
    }
    return { d: out, n }
  }
  // về 16 kHz, có lọc chống chồng phổ
  function to16(x, sr) {
    if (sr === 16000) return Float32Array.from(x)
    const q = sr / 16000, n = Math.floor(x.length / q), o = new Float32Array(n), c = Math.min(1, 1 / q) * 0.95, H = Math.ceil(10 / c)
    for (let i = 0; i < n; i++) { const p = i * q, a = Math.ceil(p - H), b = Math.floor(p + H); let s = 0, w = 0; for (let k = Math.max(0, a); k <= b && k < x.length; k++) { const z = (k - p) * c, g = 0.5 + 0.5 * Math.cos((Math.PI * (k - p)) / (H + 1)), v = (z === 0 ? 1 : Math.sin(Math.PI * z) / (Math.PI * z)) * g; s += x[k] * v; w += v } o[i] = w ? s / w : 0 }
    return o
  }
  /* ---------- pinyin ---------- */
  const MK = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', ü: 'ǖǘǚǜ' }
  function mark(f, t) {
    if (t === 5) return f
    let i = f.indexOf('a'); if (i < 0) i = f.indexOf('e'); if (i < 0 && f.includes('ou')) i = f.indexOf('o')
    if (i < 0) i = Math.max(...[...'iouü'].map(c => f.lastIndexOf(c)))
    return i < 0 ? f : f.slice(0, i) + MK[f[i]][t - 1] + f.slice(i + 1)
  }
  function split(s) {
    const t = +s.slice(-1); s = s.slice(0, -1)
    if (s === 'er' || s === 'r') return ['', 'er', t]
    for (const a of ['zh', 'ch', 'sh']) if (s.startsWith(a)) return [a, s.slice(2), t]
    return 'bpmfdtnlgkhjqxrzcsyw'.includes(s[0]) ? [s[0], s.slice(1), t] : ['', s, t]
  }
  const Y = { i: 'i', a: 'ia', e: 'ie', ao: 'iao', ou: 'iu', an: 'ian', in: 'in', ang: 'iang', ing: 'ing', ong: 'iong', u: 'ü', ue: 'üe', uan: 'üan', un: 'ün', o: 'io' }, WW = { u: 'u', a: 'ua', o: 'uo', ai: 'uai', ei: 'ui', an: 'uan', en: 'un', ang: 'uang', eng: 'ueng' }
  function canon(s) {
    let [a, f, t] = split(s)
    if (a === 'y') { a = ''; f = Y[f] || f } else if (a === 'w') { a = ''; f = WW[f] || f }
    else if ('jqx'.includes(a) && a && f[0] === 'u') f = 'ü' + f.slice(1)
    else if (f === 'i' && ['zh', 'ch', 'sh', 'r'].includes(a)) f = '-r'
    else if (f === 'i' && ['z', 'c', 's'].includes(a)) f = '-z'
    else if (f === 'o' && 'bpmf'.includes(a) && a) f = 'uo'
    if ((a === 'n' || a === 'l') && f === 'ue') f = 'üe'
    return [a || '0', f, t]
  }
  /* ---------- mô hình ---------- */
  class Ear {
    constructor(ort, ses, meta) { Object.assign(this, { ort, ...ses, meta }); this.ID = new Map(meta.tk.map((t, i) => [t, i])); this.V = meta.tk.length; this.dc = new Map() }
    async encode(x) {
      const { ort, enc } = this, fb = fbank(x), T = 45, S = 32, out = []
      let st = {}
      for (const [k, s, i64] of this.meta.st) { const n = s.reduce((a, b) => a * b, 1); st[k] = new ort.Tensor(i64 ? 'int64' : 'float32', i64 ? new BigInt64Array(n) : new Float32Array(n), s) }
      for (let i = 0; i === 0 || i + T <= fb.n; i += S) {
        const c = new Float32Array(T * NB).fill(-15.9); c.set(fb.d.subarray(i * NB, Math.min(fb.n, i + T) * NB))
        const r = await enc.run({ x: new ort.Tensor('float32', c, [1, T, NB]), ...st })
        out.push(r.encoder_out.data)
        const nx = {}; for (const [k] of this.meta.st) nx[k] = r['new_' + k]
        st = nx
      }
      const d = out[0].length, H = new Float32Array(d * out.length); out.forEach((a, i) => H.set(a, i * d))
      return { H, T: H.length / 320 }
    }
    async ctx(a, b) {
      const k = a * 1000 + b
      if (!this.dc.has(k)) { const r = await this.dec.run({ y: new this.ort.Tensor('int64', BigInt64Array.from([BigInt(a), BigInt(b)]), [1, 2]) }); this.dc.set(k, Float32Array.from(r.decoder_out.data)) }
      return this.dc.get(k)
    }
    async joint(H, a, b) { // log xác suất, T×V
      const T = H.length / 320, D = await this.ctx(a, b), DD = new Float32Array(T * 320), V = this.V
      for (let t = 0; t < T; t++) DD.set(D, t * 320)
      const r = await this.joi.run({ encoder_out: new this.ort.Tensor('float32', H, [T, 320]), decoder_out: new this.ort.Tensor('float32', DD, [T, 320]) }), L = Float32Array.from(r.logit.data)
      for (let t = 0; t < T; t++) { let m = -1e9, s = 0; for (let v = 0; v < V; v++) m = Math.max(m, L[t * V + v]); for (let v = 0; v < V; v++) s += Math.exp(L[t * V + v] - m); s = m + Math.log(s); for (let v = 0; v < V; v++) L[t * V + v] -= s }
      return L
    }
    async free(H, T) { // nghe tự do
      let a = 0, b = 0, n = 0; const o = [], V = this.V
      for (let t = 0; t < T;) { const L = await this.joint(H.subarray(t * 320, t * 320 + 320), a, b); let k = 0; for (let v = 1; v < V; v++) if (L[v] > L[k]) k = v; if (k && n < 3) { o.push([this.meta.tk[k], t]); a = b; b = k; n++ } else { t++; n = 0 } }
      return o
    }
    async align(H, T, s) {
      const U = s.length, z = [0, 0, ...s], V = this.V, J = []
      for (let u = 0; u <= U; u++) J.push(await this.joint(H, z[u], z[u + 1]))
      const cur = new Float64Array(U + 1).fill(-1e9), bk = new Uint8Array(T * (U + 1)); cur[0] = 0
      for (let t = 0; t < T; t++) {
        for (let u = 1; u <= U; u++) { const v = cur[u - 1] + J[u - 1][t * V + s[u - 1]]; if (v > cur[u]) { cur[u] = v; bk[t * (U + 1) + u] = 1 } }
        for (let u = 0; u <= U; u++) cur[u] += J[u][t * V]
      }
      const e = new Array(U).fill(0); let u = U
      for (let t = T - 1; t >= 0; t--) while (u > 0 && bk[t * (U + 1) + u]) { e[u - 1] = t; u-- }
      return { e, l: cur[U] / Math.max(1, U) }
    }
    /* pcm: sóng âm; ps: ['ni3','hao3'] là pinyin mẫu */
    async score(pcm, sr, ps) {
      let x = to16(pcm, sr), m = 0
      for (const v of x) m = Math.max(m, Math.abs(v))
      if (m < 0.004) return { err: 'silent' }
      x = x.map(v => (v / m) * 0.5)
      // cắt lặng hai đầu
      const E = []; for (let i = 0; i + 160 <= x.length; i += 160) { let e = 0; for (let k = 0; k < 160; k++) e += x[i + k] ** 2; E.push(e / 160) }
      const so = [...E].sort((a, b) => a - b), nz = so[Math.floor(so.length * 0.1)] || 0, pk = so[Math.floor(so.length * 0.97)] || 0, th = Math.max(nz * 4, pk * 0.004), on = E.findIndex((e, i) => e > th && E[i + 2] > th); let off = E.length - 1; while (off > 0 && !(E[off] > th)) off--
      if (on < 0 || off - on < 12) return { err: 'silent' }
      const a = Math.max(0, (on - 12) * 160), b = Math.min(x.length, (off + 14) * 160), y = new Float32Array(b - a + 15200); y.set(x.subarray(a, b), 4000)
      const { H, T } = await this.encode(y), s = [], at = []
      ps.forEach((p, i) => { const [c, f, t] = split(p), k = [c && this.ID.get(c), this.ID.get(mark(f, t)) ?? this.ID.get(f)]; if (c) s.push(k[0]); s.push(k[1] ?? 2); at.push(s.length - 1) })
      const al = await this.align(H, T, s), N = ps.length, F = W0 + W1, Z = new Float32Array(N * F * 320)
      for (let i = 0; i < N; i++) for (let k = 0; k < F; k++) { const t = Math.max(0, Math.min(T - 1, al.e[at[i]] - W0 + k)); Z.set(H.subarray(t * 320, t * 320 + 320), (i * F + k) * 320) }
      const r = await this.head.run({ x: new this.ort.Tensor('float32', Z, [N, F, 320]) }), { ini, fin } = this.meta
      const soft = (d, i, n) => { const v = [...d.subarray(i * n, i * n + n)], m = Math.max(...v), e = v.map(q => Math.exp(q - m)), z = e.reduce((p, q) => p + q, 0); return e.map(q => q / z) }
      const syl = ps.map((p, i) => {
        const [c, f, t] = canon(p), A = soft(r.ini.data, i, ini.length), B = soft(r.fin.data, i, fin.length), C = soft(r.tone.data, i, 5), top = (v, K) => { const j = v.indexOf(Math.max(...v)); return [K[j], v[j]] }
        return { p, a: c, f, t, pa: A[ini.indexOf(c)] ?? 1, pf: B[fin.indexOf(f)] ?? 1, pt: C[t - 1], ha: top(A, ini), hf: top(B, fin), ht: top(C, [1, 2, 3, 4, 5]), T: C, at: (al.e[at[i]] * 0.04 - 0.25) + a / 16000 }
      })
      const fr = await this.free(H, T)
      return { syl, l: al.l, free: fr.map(z => z[0]), dur: (off - on) / 100, snr: 10 * Math.log10((pk + 1e-9) / (nz + 1e-9)) }
    }
  }
  root.EarCore = { Ear, fbank, to16, split, canon, mark }
})(typeof self !== 'undefined' ? self : globalThis)
