// Tóm tắt tiến độ của một người, dùng chung cho máy chủ và trình duyệt.
export const PASS = 80
export const dayN = (d = new Date()) => Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5)

export function summarize(entries, today) {
  const o = { lessons: {}, skipped: 0, words: 0, solid: 0, due: 0, days: {}, exams: {}, papers: {}, cheer: null, place: null, sec: 0, speak: 0, streak: 0, last: 0 }
  for (const [k, v, t] of entries) {
    if (t > o.last && k[0] !== 's') o.last = t
    if (k.startsWith('w:')) {
      if (v.x) continue
      o.words++
      if (v.s >= 21) o.solid++
      if (v.d <= today) o.due++
    } else if (k.startsWith('l:')) {
      if (v.b >= PASS) { o.lessons[k.slice(2)] = v.b; if (v.sk) o.skipped++ }
    } else if (k.startsWith('d:')) {
      const d = +k.split(':')[1]
      const x = (o.days[d] ||= {})
      for (const c in v) x[c] = (x[c] || 0) + v[c]
    } else if (k.startsWith('x:')) {
      if (!o.exams[v.lv] || o.exams[v.lv].tot < v.tot) o.exams[v.lv] = v
      if (v.no) { const k = v.lv + '-' + v.no; o.papers[k] = Math.max(o.papers[k] || 0, v.tot) }
    } else if (k === 'lv') o.place = { lv: v.lv, near: v.near, day: v.day, pro: v.pro?.score ?? null }
    else if (k === 'cheer') o.cheer = v
  }
  for (const d in o.days) { o.sec += o.days[d].sec || 0; o.speak += o.days[d].sp || 0 }
  const ok = d => (o.days[d]?.sec || 0) >= 300
  let d = today
  if (!ok(d)) d--
  while (ok(d)) { o.streak++; d-- }
  o.n = Object.keys(o.lessons).length
  o.own = o.n - o.skipped // bài học được trong web, không tính bài đã biết từ trước
  // chỉ gửi 28 ngày gần nhất
  for (const x in o.days) if (+x < today - 27) delete o.days[x]
  return o
}
