'use client'
import { useRef, useState } from 'react'
import { D } from '@/lib/data'
import { get, me, set, today, useStore } from '@/lib/state'
import { canEar, label, TIP, TONE } from '@/lib/ear'
import { conclude, levelTest, placed, sayTest, settle, SK, UP } from '@/lib/level'
import { mean } from '@/lib/pitch'
import { Bar, Face, WHO } from './ui'
import { Runner } from './Quiz'
import { Goal } from './Route'
import { go, later } from './App'

const kp = () => `mc:${me()}:place`
const keep = v => { try { v ? localStorage.setItem(kp(), JSON.stringify(v)) : localStorage.removeItem(kp()) } catch {} }
const kept = () => { try { const o = JSON.parse(localStorage.getItem(kp())); return o && Date.now() - o.at < 3 * 864e5 ? o : null } catch { return null } }
const pct = a => Math.round((100 * a.reduce((s, x) => s + x.got, 0)) / Math.max(1, a.reduce((s, x) => s + x.n, 0)))
// gộp các lần đọc thành một kết quả phát âm
export const sumSay = L => {
  const A = L.filter(Boolean); if (!A.length) return null
  const bad = {}; for (const x of A) for (const z of x.e || []) { const o = (bad[z.k] ||= { k: z.k, n: 0, ex: [], h: [] }); o.n++; if (!o.ex.includes(z.c)) o.ex.push(z.c); if (!o.h.includes(z.h)) o.h.push(z.h) }
  return { score: Math.round(mean(A.map(x => x.score))), snd: Math.round(mean(A.map(x => x.snd))), ton: Math.round(mean(A.map(x => x.ton))), bad: Object.values(bad).sort((a, b) => b.n - a.n).slice(0, 6), n: A.length }
}
export default function Level({ only }) {
  useStore()
  const old = placed(), sv = useRef(kept()), [ph, setPh] = useState(only ? 'say0' : 'intro'), [R, setR] = useState({}), [lv, setLv] = useState(1), [qs, setQs] = useState(null), [P, setP] = useState(null), log = useRef([]), say = useRef([])
  const run = async (n, r = R) => { setPh('wait'); setR(r); setLv(n); log.current = []; const q = await levelTest(n); setQs(q); setPh('run'); scrollTo(0, 0) }
  const slim = a => a.map(({ q, got, n }) => ({ q: { sk: q.sk, les: q.les, w: q.w }, got, n }))
  const endLv = () => { const r = { ...R, [lv]: slim(log.current) }; setR(r); keep({ R: r, at: Date.now() }); setPh('lv'); scrollTo(0, 0) }
  const finish = async (pro, zero) => { const p = conclude(R, pro, zero); if (old && !pro) p.pro = old.pro; await settle(p); keep(null); setP(p); setPh('end'); scrollTo(0, 0) }
  if (ph === 'intro') return (
    <div className="in lvl">
      <Face u={me()} size={96} happy /><h1>{old ? 'Kiểm tra lại trình độ' : `${WHO[me()]} đang ở trình độ nào?`}</h1>
      <p>Web kiểm tra trước rồi mới lập lộ trình và tính tiến độ, để bạn không phải học lại thứ đã biết và không bỏ sót phần gốc bị quên.</p>
      <ol className="steps3"><li><b>Từ và cấu trúc theo từng cấp.</b> Bắt đầu từ HSK 1, mỗi bài hai từ. Đúng từ {UP}% thì lên cấp sau, chưa đủ thì dừng ở đó.</li><li><b>Nghe, đọc, viết</b> theo dạng câu của đề HSK 3.0.</li><li><b>Phát âm.</b> Đọc 10 từ và 5 câu, máy chấm từng âm đầu, vần và thanh.</li></ol>
      <p>Câu nào không chắc thì bấm Chưa biết, đừng đoán. Kết quả thật thì lộ trình mới đúng.</p>
      <div className="row">{sv.current ? <><button className="b p big-b" onClick={() => { const r = sv.current.R; setR(r); setLv(Math.max(...Object.keys(r).map(Number))); setPh('lv') }}>Làm tiếp phần dở</button><button className="b" onClick={() => run(1, {})}>Làm lại từ đầu</button></> : <button className="b p big-b" onClick={() => run(1, {})}>Bắt đầu</button>}{!old && <button className="b" onClick={() => finish(null, 1)}>Tôi chưa học tiếng Trung bao giờ</button>}</div>
      {old ? <p><a href="#lo-trinh">Quay lại lộ trình</a></p> : <p><button className="lk" onClick={() => { later.add(me()); go('') }}>Để lúc khác, vào xem trước</button></p>}
    </div>
  )
  if (ph === 'wait') return <div className="in"><h1>Đang soạn câu hỏi…</h1></div>
  if (ph === 'run') return <div className="in"><Runner key={lv} qs={qs} exam title={`HSK ${lv}, câu`} onEach={(q, ok, m) => log.current.push({ q, got: m.got, n: q.n || 1 })} onDone={endLv} /></div>
  if (ph === 'lv') {
    const p = pct(R[lv]), up = p >= UP && lv < 5, sk = Object.keys(SK).map(k => [k, R[lv].filter(x => x.q.sk === k)]).filter(x => x[1].length), wl = [...new Set(R[lv].filter(x => !x.got && x.q.les).map(x => x.q.les))]
    return (
      <div className="in lvl"><h1>{p >= UP ? `Vững HSK ${lv}` : p >= 60 ? `HSK ${lv} có nền nhưng còn hổng` : `HSK ${lv} chưa chắc`}</h1><p className="score">{p}%</p>
        <div className="tb">{sk.map(([k, a]) => <div key={k}><span>{SK[k]}</span><Bar v={pct(a)} /><span>{pct(a)}%</span></div>)}</div>
        <p>{p >= UP ? (wl.length ? `Có ${wl.length} bài bị sai ít nhất một câu, web sẽ xếp vào phần ôn gốc.` : 'Không bài nào bị hổng.') : `Cần ${UP}% để tính là vững.`}</p>
        <div className="row">{up ? <button className="b p big-b" onClick={() => run(lv + 1)}>Tiếp: HSK {lv + 1}</button> : <button className="b p big-b" onClick={() => (canEar() ? setPh('say0') : finish(null))}>{canEar() ? 'Tiếp: phát âm' : 'Xem kết quả'}</button>}{!up && p >= 45 && lv < 5 && <button className="b" onClick={() => run(lv + 1)}>Thử thêm HSK {lv + 1}</button>}</div></div>
    )
  }
  if (ph === 'say0') return (
    <div className="in lvl"><h1>Phát âm</h1><p>Bấm nút rồi đọc to, đọc xong máy tự dừng. Không nhớ cách đọc thì nghe mẫu trước. Ngồi chỗ yên tĩnh, để máy cách miệng khoảng một gang tay.</p><p className="mut">Lần đầu phải tải bộ chấm khoảng 9 MB, sau đó dùng được cả khi mất mạng.</p>
      <div className="row"><button className="b p big-b" onClick={() => { say.current = []; setPh('say') }}>Bắt đầu đọc</button>{!only && <button className="b" onClick={() => finish(null)}>Để sau</button>}</div></div>
  )
  if (ph === 'say') return <div className="in"><Runner qs={sayTest()} exam title="Đọc" onEach={(q, ok, m) => say.current.push(m.say)} onDone={() => { const s = sumSay(say.current); if (only) { setP({ pro: s }); setPh('pro'); savePro(s) } else finish(s) }} /></div>
  if (ph === 'pro') return <div className="in lvl"><h1>Kết quả phát âm</h1><Pro p={P.pro} /><div className="row"><a className="b p" href="#noi/noi/am">Luyện âm yếu</a><button className="b" onClick={() => setPh('say0')}>Đọc lại</button></div></div>
  return <Result P={P} />
}
function savePro(s) { const P = get('lv'); if (P && s) set('lv', { ...P, pro: s, pday: today() }) }
export function Pro({ p }) {
  if (!p) return <p>Chưa có kết quả phát âm. <a href="#kiem-tra/noi">Đọc thử 15 từ và câu</a></p>
  return (
    <><div className="vs3"><span className="score">{p.score}</span><div><small>Âm đầu và vần {p.snd}</small><Bar v={p.snd} /></div><div><small>Thanh điệu {p.ton}</small><Bar v={p.ton} /></div></div>
      {p.bad.length > 0 ? <div className="lines">{p.bad.slice(0, 5).map(({ k, ex, h }) => <div className="line" key={k}><div><b>{label(k)}</b> ở chữ <span className="hz">{ex.slice(0, 4).join('、')}</span>, nghe giống {h.slice(0, 2).map(x => label(k[0] + ':' + x)).join(' hoặc ')}<p>{k[0] === 't' ? TONE[k.slice(2)] : TIP[k.slice(2)]}</p></div></div>)}</div> : <p>Không có lỗi lớn nào.</p>}</>
  )
}
export function Result({ P }) {
  const name = P.lv ? `Bạn vững HSK ${P.lv}` : P.near != null ? 'Bạn đang ở đầu HSK 1' : 'Bắt đầu từ số không', x = D.index.find(y => y.id === P.start), W = P.weak.map(id => D.index.find(y => y.id === id))
  return (
    <div className="in"><h1>{name}{P.lv && P.near != null ? `, biết ${P.near}% HSK ${P.lv + 1}` : ''}</h1>
      <div className="two"><section>
        {Object.keys(P.p).length > 0 && <><h2>Theo cấp</h2><div className="tb">{Object.entries(P.p).map(([n, v]) => <div key={n}><span>HSK {n}</span><Bar v={v} c={v >= UP ? 'var(--ok)' : v >= 60 ? 'var(--acc)' : 'var(--no)'} /><span>{v}%</span></div>)}</div>
          <h2>Theo kỹ năng</h2><div className="tb">{Object.entries(P.sk).map(([k, [r, n]]) => <div key={k}><span>{SK[k]}</span><Bar v={(100 * r) / n} /><span>{Math.round((100 * r) / n)}%</span></div>)}</div></>}
        <h2>Phát âm</h2><Pro p={P.pro} />
      </section><section>
        <h2>Lộ trình của bạn</h2>
        {W.length > 0 && <><p><b>Ôn gốc trước:</b> {W.length} bài bạn từng học nhưng còn hổng.</p><ul className="lst">{W.map(y => <li key={y.id}><a href={'#bai/' + y.id}>HSK {y.lv}: {y.t}</a></li>)}</ul></>}
        <p><b>Bài mới bắt đầu từ:</b> HSK {x.lv}, bài {x.id.split('-')[1]}, {x.t}.</p>
        {P.quick.length > 0 && <p>{P.quick.length} bài HSK {P.lv + 1} bạn biết phần lớn, chỉ cần qua bài kiểm tra ngắn của từng bài.</p>}
        {P.miss.length > 0 && <p>{P.miss.length} từ bạn trả lời sai đã vào sổ tay, mai bắt đầu ôn.</p>}
        {P.good.length > 0 && <p>{P.good.length} bài đã biết được đánh dấu riêng, không tính vào tiến độ học. Từ của các bài đó vẫn được hỏi lại rải trong 5 tuần để chắc gốc.</p>}
        <Goal />
        <p><button className="b p big-b" onClick={() => go('lo-trinh')}>Vào lộ trình</button></p>
      </section></div></div>
  )
}
