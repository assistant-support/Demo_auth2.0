'use client'
import { useEffect, useRef, useState } from 'react'
import { D, toks } from '@/lib/data'
import { get, set, lastFriends, today, useStore } from '@/lib/state'
import { HSK, mark, paper, PAPERS, PART, results, SKILL, size, usable, weakest } from '@/lib/hsk'
import { learn, word } from '@/lib/srs'
import { me } from '@/lib/state'
import { copy, Tabs, WHO } from './ui'
import { Look, Runner } from './Quiz'
import { nextLesson } from './Home'
import { go } from './App'

const name = no => (no === 'tron' ? 'Đề trộn' : 'Đề ' + no)
const main = ['L', 'R', 'W']
/* ---------- chọn đề ---------- */
export function Papers({ lv: only }) {
  useStore()
  const s = get('s', {}), lv = only || s.xl || nextLesson().lv, X = HSK[lv], R = results(lv), w = weakest(lv), o = me() === 'meo' ? 'ca' : 'meo', F = lastFriends()?.[o]?.papers || {}
  const best = no => R.filter(x => x.no === no).sort((a, b) => b.tot - a.tot)[0]
  return (
    <section>
      <Tabs v={lv} on={n => (only ? go('thi/' + n) : set('s', { ...s, xl: n }))} a={[1, 2, 3, 4, 5].map(n => [n, 'HSK ' + n])} c={5} />
      <div className="lines">{[...PAPERS, 'tron'].map(no => { const b = best(no), f = F[`${lv}-${no}`]; return (
        <div className="line" key={no}><div><b>{name(no)}</b><p className="mut">{no === 'tron' ? 'Câu hỏi lấy ngẫu nhiên, mỗi lần một khác' : b || f != null ? [b && `Bạn cao nhất ${b.tot}/${b.max}`, f != null && `${WHO[o]} ${f}/${X.max}`].filter(Boolean).join('. ') : 'Chưa ai làm'}</p></div><a className={'b' + (no !== 'tron' && !b ? ' p' : '')} href={`#thi/${lv}/${no}`}>Mở đề</a></div>) })}</div>
      {w && w.r < 80 && <p className="note">Dạng yếu nhất của bạn ở HSK {lv}: <b>{PART[w.p]}</b> ({SKILL[w.k]}), đúng {w.r}%. <a href={'#noi/' + { L: 'nghe', R: 'doc', W: 'viet', S: 'noi' }[w.k]}>Luyện dạng này</a></p>}
      <h2>Đề HSK {lv} gồm</h2>
      <table className="tbl"><tbody>{Object.keys(X.t).map(k => <tr key={k}><th>{SKILL[k]}<small className="mut"><br />{X.t[k]} phút</small></th><td>{X[k].map(([p, n]) => <div key={p}>{PART[p]}: {n} câu</div>)}</td></tr>)}</tbody></table>
      <p>Đề 1, 2, 3 giữ nguyên câu hỏi và không trùng câu nhau, nên Mèo và Cá làm cùng một đề thì so điểm được.</p>
      <p className="mut">Số câu, thứ tự các phần và dạng câu theo tài liệu cấu trúc đề HSK 3.0 của CTI. Câu hỏi do web soạn, không phải đề thật. Tranh được thay bằng hình biểu tượng. {lv === 2 && 'Dạng chọn bộ phận chữ làm theo mô tả của các trang luyện thi. '}{lv > 2 && 'Phần nói làm theo mô tả của các trang luyện thi, có thể khác chi tiết so với đề thật.'}</p>
    </section>
  )
}
export default function Exam({ lv, no: raw }) {
  const no = raw === 'tron' ? 'tron' : PAPERS.includes(+raw) ? +raw : 0
  if (!HSK[lv] || !no) return <div className="in"><h1>Đề luyện thi HSK 3.0</h1><Papers lv={HSK[lv] ? lv : 0} /></div>
  return <Paper key={lv + '-' + no} lv={lv} no={no} />
}
/* ---------- làm một đề ---------- */
function Paper({ lv, no }) {
  useStore()
  const X = HSK[lv], [ed, setEd] = useState(null), [mode, setMode] = useState('thi'), [P, setP] = useState([]), [k, setK] = useState(0), [res, setRes] = useState({}), [left, setLeft] = useState(0), [phase, setPhase] = useState('info'), [err, setErr] = useState('')
  const pts = useRef(0), log = useRef([]), p = P[k]
  useEffect(() => { let on = true; paper(lv, no).then(e => { if (on) { for (const x in e) if (!usable(x)) delete e[x]; setEd(e) } }).catch(() => on && setErr('Chưa tải được đề. Kiểm tra mạng rồi mở lại.')); return () => { on = false } }, [lv, no])
  const finish = () => {
    const n = { ...res, [p]: Math.min(100, Math.round((100 * pts.current) / size(ed[p]))) }
    setRes(n)
    if (k + 1 < P.length) { setK(k + 1); setPhase('gap') } else {
      if (mode === 'thi') { const tot = main.reduce((a, x) => a + (n[x] || 0), 0); set('x:' + Date.now(), { lv, no, tot, max: X.max, sc: n, day: today() }) }
      setPhase('end'); scrollTo(0, 0)
    }
  }
  const fin = useRef(finish); fin.current = finish
  useEffect(() => { if (phase !== 'run' || mode !== 'thi') return; const end = Date.now() + X.t[p] * 6e4; setLeft(X.t[p] * 60); const t = setInterval(() => { const s = Math.round((end - Date.now()) / 1000); setLeft(s); if (s <= 0) { clearInterval(t); fin.current() } }, 1000); return () => clearInterval(t) }, [phase, k])
  const each = (q, ok, m) => { pts.current += m.got; log.current.push({ q, res: { ok, ...m }, s: p }); if (!m.skip) mark(lv, q.part, m.got, size([q])) }
  const start = L => { if (L) { setP(L); setK(0); setRes({}); log.current = [] } pts.current = 0; setPhase('run'); scrollTo(0, 0) }
  const crumb = <p className="crumb"><a href={'#thi/' + lv}>Đề HSK {lv}</a></p>
  if (err) return <div className="in">{crumb}<h1>{err}</h1></div>
  if (phase === 'end') return <End {...{ lv, no, X, P, res, mode, log: log.current, crumb, again: () => { setPhase('info'); setK(0); setRes({}) } }} />
  if (phase === 'run') return (
    <div className="in"><div className="clock"><b>{SKILL[p]}</b>{mode === 'thi' ? <span role="timer" className={left < 60 ? 'bad' : ''}>{Math.max(0, Math.floor(left / 60))}:{String(Math.max(0, left % 60)).padStart(2, '0')}</span> : <button className="b" onClick={() => { setPhase('info'); setK(0) }}>Thoát</button>}</div>
      <Runner key={p + mode} qs={ed[p]} exam={mode === 'thi'} onEach={each} onDone={finish} /></div>
  )
  const all = ed ? Object.keys(ed) : []
  return (
    <div className="in">{crumb}<h1>{phase === 'gap' ? `Tiếp theo: phần ${SKILL[p]}` : `HSK ${lv}, ${name(no).toLowerCase()}`}</h1>
      {phase === 'gap' ? <><p>Nghỉ một chút. Bấm bắt đầu thì đồng hồ {X.t[p]} phút mới chạy.</p><button className="b p" onClick={() => start()}>Bắt đầu</button></> : !ed ? <p>Đang soạn đề…</p> : <>
        <div className="seg" role="group" aria-label="Cách làm đề">{[['thi', 'Thi thử', 'Tính giờ, có điểm'], ['luyen', 'Làm từ từ', 'Báo đáp án từng câu']].map(([v, a, b]) => <button key={v} aria-pressed={mode === v} onClick={() => setMode(v)}>{a}<small>{b}</small></button>)}</div>
        {mode === 'thi' ? <><p>{main.filter(x => ed[x]).reduce((s, x) => s + size(ed[x]), 0)} câu, {main.reduce((s, x) => s + (X.t[x] || 0), 0)} phút{ed.S ? `, thêm phần nói ${X.t.S} phút` : ''}. {X.once ? 'Mỗi đoạn nghe chỉ phát một lần.' : 'Mỗi đoạn nghe phát hai lần.'} Không báo đúng sai trong lúc làm. Thoát giữa chừng thì không lưu điểm.</p><button className="b p big-b" onClick={() => start(all)}>Bắt đầu thi</button></>
          : <><p>Nghe lại thoải mái, xem đáp án và giải thích ngay sau mỗi câu. Không tính vào điểm cao nhất.</p><div className="lines">{all.map(x => <div className="line" key={x}><div><b>{SKILL[x]}</b><p className="mut">{size(ed[x])} câu</p></div><button className="b p" onClick={() => start([x])}>Làm phần này</button></div>)}</div></>}
      </>}
    </div>
  )
}
function End({ lv, no, X, P, res, mode, log, crumb, again }) {
  const tot = main.reduce((a, x) => a + (res[x] || 0), 0), bad = log.filter(x => !x.res.ok), txt = log.filter(x => x.res.text && ['make', 'essay', 'talk'].includes(x.q.k)), [n, setN] = useState(5), [add, setAdd] = useState(null)
  const cs = q => [q.c, ...(q.text || []), ...(q.lines || []).map(x => x.c), q.full, ...(q.items || []).flatMap((x, i) => (typeof x === 'string' ? x : [x.c, ...(x.lines || []).map(y => y.c)])), ...(q.holes || []).map(x => x.c)].filter(Boolean)
  const [lack] = useState(() => [...new Set([...bad.flatMap(x => cs(x.q)).flatMap(c => toks(c).map(t => t[0])), ...bad.map(x => x.q.w || (x.q.only ? x.q.v : '')).filter(Boolean)])].filter(w => D.W.get(w)?.l <= lv && !word(w)))
  const parts = [...new Set(log.map(x => x.q.part))].map(a => { const L = log.filter(x => x.q.part === a); return [a, L.reduce((s, x) => s + x.res.got, 0), L.reduce((s, x) => s + (x.q.n || 1), 0)] })
  return (
    <div className="in">{crumb}
      <h1>{mode !== 'thi' ? `Xong phần ${SKILL[P[0]]}` : tot >= X.pass ? 'Đạt mức qua đề này' : `Còn thiếu ${X.pass - tot} điểm`}</h1>
      {mode === 'thi' && <p className="score">{tot}/{X.max}</p>}
      <table className="tbl sc"><tbody>{mode === 'thi' && Object.entries(res).map(([x, s]) => <tr key={x}><th>{SKILL[x]}</th><td><span className="bar"><i style={{ width: s + '%' }} /></span></td><td>{s}/100</td></tr>)}{parts.map(([a, r, t]) => <tr key={a}><td>{PART[a]}</td><td><span className="bar"><i style={{ width: (100 * r) / t + '%', background: r / t < 0.6 ? 'var(--no)' : 'var(--ok)' }} /></span></td><td>{Math.round(r * 10) / 10}/{t}</td></tr>)}</tbody></table>
      {mode === 'thi' && <p>{lv === 5 ? 'HSK 5 chưa công bố điểm đạt, web lấy tạm mốc 180/300.' : `Điểm đạt là ${X.pass}/${X.max}.`}{res.S != null && ` Bài nói chấm riêng, đạt từ 60/100: bạn được ${res.S}.`}</p>}
      {txt.length > 0 && <><p className="mut">Phần viết và nói dài chỉ chấm theo độ dài và từ dùng được, chưa chấm ngữ pháp. Điểm này để theo dõi tiến bộ, không thay cho điểm thi thật.</p><CopyB t={txt.map(x => `${x.q.k === 'make' ? 'Từ cho sẵn: ' + x.q.w : 'Đề: ' + x.q.ask}\nBài làm: ${x.res.text}`)} lv={lv} /></>}
      <div className="row"><button className="b p" onClick={again}>Làm lại đề này</button><a className="b" href={'#thi/' + lv}>Chọn đề khác</a></div>
      {lack.length > 0 && <><h2>Từ chưa có trong sổ</h2><p>Các câu sai có {lack.length} từ thuộc HSK {lv} trở xuống mà sổ tay bạn chưa có.</p><button className="b" disabled={add != null} onClick={() => { lack.forEach(learn); setAdd(lack.length) }}>{add != null ? `Đã thêm ${add} từ` : `Thêm ${lack.length} từ vào sổ tay`}</button></>}
      {bad.length > 0 && <><h2>Xem lại câu sai</h2>{bad.slice(0, n).map((x, i) => <Look key={i} {...x} />)}{bad.length > n && <button className="b" onClick={() => setN(n + 10)}>Xem thêm ({bad.length - n})</button>}</>}
    </div>
  )
}
function CopyB({ t, lv }) { const [m, setM] = useState('Chép bài viết để nhờ Claude sửa'); return <button className="b" onClick={() => copy(`Tôi luyện đề HSK ${lv}. Hãy sửa lỗi các bài sau, giải thích ngắn bằng tiếng Việt và viết lại bản tự nhiên hơn:\n\n${t.join('\n\n')}`, setM)}>{m}</button> }
