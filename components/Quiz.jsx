'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { bare, D, meaning, parse, plain, short, shuf, toks } from '@/lib/data'
import { cmp, norm, syl } from '@/lib/compare'
import { canEar, ear, judgeSay, label, loadEar, onEar } from '@/lib/ear'
import { count } from '@/lib/state'
import { assess, canSay, hush, record, say, sayAll, stopAll, stopRec, wake, why } from '@/lib/voice'
import { Bar, Play, Py, Ruby, T, Zh } from './ui'

const lines = q => (q.lines || q.text.map(c => ({ c }))).map(x => ({ z: plain(x.c), alt: x.r === 'B' || x.r === '男' }))
const LONG = ['make', 'essay', 'talk'], AZ = 'ABCDEFGH'
const size = q => q.n || 1
/* Chạy một bộ câu hỏi. onEach(q, ok, {fast, hint, got, sel}) sau mỗi câu, onDone({right, total}) khi hết.
   again: câu sai làm lại một lần ở cuối. drill: câu sai quay lại sau ba câu, rồi thêm một lần ở cuối. */
export function Runner({ qs, onEach, onDone, again, drill, exam, title }) {
  const [list, setList] = useState(qs), [i, setI] = useState(0), [res, setRes] = useState(null), pts = useRef(0), off = useRef(0)
  const q = list[i], t0 = useRef(0), nx = useRef(null)
  useEffect(() => { t0.current = Date.now(); return stopAll }, [i])
  useEffect(() => { if (res && nx.current) { nx.current.focus({ preventScroll: true }); if (size(q) === 1) nx.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) } }, [res])
  const total = useMemo(() => qs.reduce((s, x) => s + size(x), 0), [qs])
  if (!q) return null
  const at = list.slice(0, i).reduce((s, x) => s + (x.re ? 0 : size(x)), 0), quiet = exam && !LONG.includes(q.k)
  const next = () => { hush(); if (i + 1 >= list.length) onDone({ right: pts.current, total: Math.max(1, total - off.current) }); else { setRes(null); setI(i + 1); if (size(q) > 1 || size(list[i + 1]) > 1) scrollTo(0, 0) } }
  const done = (ok, m = {}) => {
    if (res) return
    const got = m.got ?? (ok ? size(q) : 0)
    setRes({ ok, ...m, got })
    if (m.skip && !exam) off.current += q.re ? 0 : size(q) // câu nói bỏ qua thì không tính vào điểm
    else if (!q.re) pts.current += got
    if (q.au || q.audio || q.lines) count('li', size(q))
    onEach?.(q, ok, { ...m, got, fast: Date.now() - t0.current < 7000 })
    if (!ok && !m.skip) {
      const copy = { ...q, re: (q.re || 0) + 1, o: q.o && shuf(q.o) }
      if (again && !q.re) setList(l => [...l, copy])
      if (drill && !q.re && size(q) === 1) setList(l => { const x = [...l]; x.splice(Math.min(x.length, i + 4), 0, copy); return [...x, { ...copy, o: q.o && shuf(q.o) }] })
      else if (drill && q.re && q.re < 3) setList(l => [...l, copy])
    }
    if (quiet) setTimeout(next, 350)
  }
  return (
    <section className="quiz">
      <div className="qtop"><span>{title || 'Câu'} {q.re ? 'làm lại' : size(q) > 1 ? `${at + 1} đến ${at + size(q)}/${total}` : `${Math.min(at + 1, total)}/${total}`}</span><Bar v={(100 * i) / list.length} /></div>
      <Q key={i} q={q} done={done} res={res} exam={exam} />
      {res && !quiet && (
        <div className={'fb ' + (res.ok ? 'good' : 'miss')}>
          <b>{res.skip ? 'Đã bỏ qua' : size(q) > 1 ? `Đúng ${res.got}/${size(q)}` : res.ok ? (LONG.includes(q.k) ? 'Đã nộp' : 'Đúng rồi') : 'Chưa đúng'}</b>
          {!exam && <Answer q={q} />}
          <button ref={nx} className="b p" onClick={next}>Tiếp</button>
        </div>
      )}
    </section>
  )
}
/* Xem lại một câu đã làm, giữ nguyên lựa chọn cũ */
export const Look = ({ q, res }) => <div className="quiz look"><p className="mut"><b className={res.ok ? 'ok' : 'bad'}>{res.skip ? 'Bỏ qua' : size(q) > 1 ? `Đúng ${res.got}/${size(q)}` : res.ok ? 'Đúng' : 'Sai'}</b></p>{!LONG.includes(q.k) && q.k !== 'speak' && q.k !== 'type' && <Q q={q} res={res} done={() => {}} view />}{(LONG.includes(q.k) || q.k === 'speak' || q.k === 'type') && <p>{q.k === 'type' ? <Head q={q} /> : q.k === 'speak' ? 'Nghe rồi nhắc lại' : <span className="hz">{q.ask || q.w}</span>}</p>}{res.text && <p className="zh s">{res.text}</p>}{size(q) === 1 && <Answer q={q} />}</div>
function Answer({ q }) {
  if (['talk', 'essay', 'match', 'group', 'bank', 'sort'].includes(q.k)) return null
  const gp = q.gp && <p>Cấu trúc: <b className="gp">{q.gp}</b></p>
  if (q.w && D.W.has(q.w)) return <div>{gp}<span className="zh s">{q.w}</span> <Py p={D.W.get(q.w).p} /><Play t={q.w} /><div>{D.W.get(q.w).m}</div>{q.c && q.c !== q.w && <div><Zh c={q.c} s /> <Play c={q.c} />{q.v && <div className="mut">{q.v}</div>}</div>}</div>
  if (q.c) return <div>{gp}<Zh c={q.c} s py /> <Play c={q.c} />{q.v && <div className="mut">{q.v}</div>}{q.a && !q.pics && /[\u4e00-\u9fff]/.test(q.a) && q.k === 'mc' && <div>→ <Zh c={q.a} s py /></div>}</div>
  return <div className="zh s">{q.a}{q.v && <span className="mut vi"> {q.v}</span>}</div>
}
function Q(p) {
  const C = { type: Type, order: Order, speak: Speak, match: Match, make: Make, essay: Essay, talk: Talk, group: Group, bank: Bank, sort: Sort }[p.q.k] || Choice
  return <><C {...p} />{p.q.gl?.length > 0 && <p className="gl">Từ ngoài HSK {p.q.lv}: {p.q.gl.map(([w, m], i) => <span key={w}>{i > 0 && ', '}<span className="hz">{w}</span> {m}</span>)}.</p>}</>
}
const Comp = ({ x }) => { const a = <i lang="zh-CN">{x.keep}</i>, b = <i className="hole">?</i>; return <div className={'comp' + (x.op === '⿱' ? ' col' : '')}>{x.hideB ? <>{a}{b}</> : <>{b}{a}</>}</div> }
const Head = ({ q }) => (
  <>
    {q.pic && <div className="emo">{q.pic}</div>}
    {q.comp && <Comp x={q.comp} />}
    {q.big && <div className="big" lang="zh-CN">{q.big}</div>}
    {(q.py1 || (q.py && q.k !== 'group' && q.k !== 'mc')) && <p className="pyb"><Py p={q.py1 || q.py} /></p>}
    {q.vi && <h2 className="ask">{q.vi}</h2>}
    {q.text && <div className="txt">{q.text.map((c, i) => <Zh key={i} c={c} s py={false} />)}</div>}
  </>
)
const useHear = (q, exam, view, f) => {
  const [n, setN] = useState(0), max = exam ? (q.once ? 1 : 2) : 99
  const hear = () => { if (n >= max) return; setN(x => x + 1); f() }
  useEffect(() => { if ((q.au || q.audio || (q.lines && q.k !== 'bank')) && !view) { const t = setTimeout(hear, 250); return () => clearTimeout(t) } }, [])
  return { hear, off: n >= max }
}
function Choice({ q, done, res, exam, view }) {
  const [sel, setSel] = useState(res?.sel || null)
  const { hear, off } = useHear(q, exam, view, () => (q.lines ? sayAll(lines(q)) : say(q.au)))
  const ans = o => { if (res || sel) return; setSel(o); done(o === q.a, { sel: o }) }
  return (
    <div>
      {(q.au || q.lines) && <div className="row"><button className="b p" onClick={hear} disabled={off}>Nghe lại</button>{!exam && !q.lines && <button className="b" onClick={() => say(q.au, { rate: 0.6, tts: 1 })}>Nghe chậm</button>}{q.lines && !exam && <button className="b" onClick={stopAll}>Dừng</button>}</div>}
      <Head q={q} />
      {q.k === 'cloze' ? <Blank q={q} show={res} /> : null}
      {q.k === 'cloze' && !q.ask ? q.vi1 && <p>{q.vi1}</p> : <p className={q.hz && q.ask !== 'Chọn từ đúng' && /[\u4e00-\u9fff]/.test(q.ask) ? 'zh s' : 'mut'}>{q.ask}</p>}
      {q.hint && <p className="mut">Gợi ý nghĩa: {q.hint}</p>}
      <div className={'opts' + (q.pics ? ' emos' : '')}>{q.o.map(o => <button key={o} disabled={!!res} className={(q.hz || q.k === 'cloze' ? 'hz ' : '') + (exam ? (sel === o ? 'pick' : '') : res && o === q.a ? 'y' : res && sel === o ? 'n' : '')} onClick={() => ans(o)}>{q.hz ? <T c={o} py={q.py} /> : o}</button>)}</div>
      {q.unk && !res && !sel && <button type="button" className="b" onClick={() => { setSel('-'); done(false, { sel: '-' }) }}>Chưa biết</button>}
    </div>
  )
}
const Blank = ({ q, show, py }) => <p className="zh">{parse(q.c).map(([w, p], i) => w === (q.gap || q.a) ? <b key={i} className={'gap' + (show ? '' : ' hole')} aria-label={show ? undefined : 'chỗ trống'}>{show ? w : ''}</b> : py && p ? <Ruby key={i} w={w} p={p} /> : <span key={i}>{w}</span>)}</p>
/* Một đoạn nghe hoặc đọc, một đến ba câu hỏi */
function Group({ q, done, res, exam, view }) {
  const [sel, setSel] = useState(res?.sel || {}), full = view || (res && !exam)
  const { hear, off } = useHear(q, exam, view, () => sayAll(lines(q)))
  const send = s => done(q.qs.every((x, i) => s[i] === x.a), { got: q.qs.filter((x, i) => s[i] === x.a).length, sel: s })
  const tap = (i, o) => { if (res) return; const s = { ...sel, [i]: o }; setSel(s); if (q.qs.length === 1) send(s) }
  const n = Object.keys(sel).length
  return (
    <div>
      {q.audio && <div className="row"><button className="b p" onClick={hear} disabled={off && !view}>Nghe lại</button>{!exam && <button className="b" onClick={stopAll}>Dừng</button>}</div>}
      {q.gaps ? <div className="txt"><p className="zh s">{full ? <Zh c={q.full} s py={false} /> : q.gaps.map((c, i) => <span key={i}>{c && <T c={c} />}{q.qs[i] && <b className="gap"> {sel[i] || i + 1} </b>}</span>)}</p></div>
        : (!q.audio || full) && <div className="txt">{q.lines ? q.lines.map((x, i) => <p key={i}><b>{x.r}: </b><Zh c={x.c} s py={q.py || undefined} /></p>) : <>{q.text.map((c, i) => exam ? <span key={i} className="zh s"><T c={c} py={q.py} /></span> : <Zh key={i} c={c} s py={q.py ? true : false} />)}{full && q.tv && <p className="mut">{q.tv}</p>}</>}</div>}
      {q.qs.map((x, i) => (
        <div className="sub" key={i}>
          <p className="zh s">{x.no ? <b>{x.no}</b> : <T c={x.ask} py={q.py} />}</p>
          <div className={'opts' + (q.gaps ? ' four' : '')}>{x.o.map(o => <button key={o} disabled={!!res} className={'hz ' + (full ? (o === x.a ? 'y' : sel[i] === o ? 'n' : '') : sel[i] === o ? 'pick' : '')} onClick={() => tap(i, o)}><T c={o} py={q.py} /></button>)}</div>
          {full && x.ex && <p className="mut">Vì: {x.ex}</p>}
        </div>
      ))}
      {q.qs.length > 1 && !res && <button className="b p" disabled={!exam && n < q.qs.length} onClick={() => send(sel)}>Nộp {n}/{q.qs.length}</button>}
    </div>
  )
}
/* Năm câu ghép với sáu lựa chọn A đến F */
function Bank({ q, done, res, exam, view }) {
  const [sel, setSel] = useState(res?.sel || {}), [heard, setHeard] = useState({}), full = view || (res && !exam), max = exam ? (q.once ? 1 : 2) : 99
  const put = (i, k) => { if (res) return; const s = {}; for (const j in sel) if (sel[j] !== k) s[j] = sel[j]; s[i] = k; setSel(s) }
  const hear = (x, i) => { if ((heard[i] || 0) >= max) return; setHeard({ ...heard, [i]: (heard[i] || 0) + 1 }); sayAll(x.lines ? lines(x) : [{ z: plain(x.c) }]) }
  const n = Object.keys(sel).length, emo = q.opts[0].e
  return (
    <div>
      <p className="mut">{q.ask}</p>
      {q.holes && <div className="txt"><p className="zh s">{q.holes.map((x, i) => x.gap ? <b key={i} className="gap"> {full || sel[x.gap - 1] != null ? <T c={q.opts[full ? q.items[x.gap - 1].a : sel[x.gap - 1]].c} /> : `（${x.gap}）`} </b> : <T key={i} c={x.c} />)}</p></div>}
      <ol className={'bank' + (emo ? ' emos' : q.words ? ' ws' : '')}>{q.opts.map((o, i) => <li key={i} className={!full && Object.values(sel).includes(i) ? 'used' : ''}><b>{AZ[i]}</b>{o.e ? <span className="emo">{o.e}</span> : <span className="zh s"><T c={o.c} py={q.py} /></span>}</li>)}</ol>
      {q.items.map((x, i) => (
        <div className="sub" key={i}>
          <div className="prom">{q.audio && !view && <button type="button" className="ib" aria-label={'Nghe câu ' + (i + 1)} disabled={(heard[i] || 0) >= max && !full} onClick={() => hear(x, i)}>Nghe {i + 1}</button>}
            {x.no && <b>Chỗ trống {x.no}</b>}
            {(!q.audio || full) && (x.lines ? <div>{x.lines.map((l, j) => <div key={j}><Zh c={l.c} s py={q.py || undefined} /></div>)}</div> : x.gap ? <Blank q={x} show={full} py={q.py} /> : x.c && (exam && !full ? <span className="zh s"><T c={x.c} py={q.py} /></span> : <Zh c={x.c} s py={q.py || undefined} />))}</div>
          {full && x.v && <p className="mut">{x.v}</p>}
          <div className="az">{q.opts.map((o, k) => <button type="button" key={k} disabled={!!res} aria-label={`Câu ${i + 1} chọn ${AZ[k]}`} className={full ? (k === x.a ? 'y' : sel[i] === k ? 'n' : '') : sel[i] === k ? 'pick' : ''} onClick={() => put(i, k)}>{AZ[k]}</button>)}</div>
        </div>
      ))}
      {!res && <button className="b p" disabled={!exam && n < q.items.length} onClick={() => { const got = q.items.filter((x, i) => sel[i] === x.a).length; done(got === q.items.length, { got, sel }) }}>Nộp {n}/{q.items.length}</button>}
    </div>
  )
}
/* Xếp năm câu thành một đoạn */
function Sort({ q, done, res, exam, view }) {
  const [got, setGot] = useState(res?.sel || []), full = view || (res && !exam)
  const ok = got.filter((x, i) => x === i).length
  return (
    <div>
      <p className="mut">Chạm vào các câu theo đúng thứ tự để thành một đoạn</p>
      <div className="lines">{q.start.map((x, k) => { const p = got.indexOf(x); return <button type="button" key={x} className={'sent' + (p >= 0 ? ' on' : '')} disabled={!!res} onClick={() => setGot(p >= 0 ? got.filter(y => y !== x) : [...got, x])}><b>{p >= 0 ? p + 1 : ''}</b><span className="zh s"><T c={q.items[x]} /></span></button> })}</div>
      {full && <><h3>Thứ tự đúng</h3><div className="txt">{q.items.map((c, i) => <Zh key={i} c={c} s py={false} />)}<p className="mut">{q.vi}</p></div></>}
      {!res && <button className="b p" disabled={!exam && got.length < 5} onClick={() => done(ok === 5, { got: ok, sel: got })}>Nộp</button>}
    </div>
  )
}
function Type({ q, done, res }) {
  const [v, setV] = useState(''), [hint, setHint] = useState(0)
  const { hear } = useHear(q, false, !!res, () => say(q.au))
  const go = e => {
    e.preventDefault()
    if (res || !v.trim()) return
    const x = v.trim().replace(/\s/g, ''), ok = x === q.a || (q.only && x === q.v) || (!q.only && bare(x) === bare(q.p.replace(/[\d ]/g, '')))
    done(ok, { hint, text: x })
  }
  return (
    <form onSubmit={go}>
      {q.au && <div className="row"><button type="button" className="b p" onClick={hear}>Nghe lại</button><button type="button" className="b" onClick={() => say(q.au, { rate: 0.6, tts: 1 })}>Nghe chậm</button></div>}
      <Head q={q} />
      {q.c && <Blank q={q} show={res} />}
      <p className="mut">{q.ask || 'Gõ từ tiếng Trung. Chưa có bộ gõ thì gõ pinyin không dấu.'}</p>
      <input id="ans" className="in hz" value={v} onChange={e => setV(e.target.value)} autoFocus autoComplete="off" autoCapitalize="off" spellCheck="false" lang="zh-CN" aria-label="Đáp án" disabled={!!res} />
      {hint > 0 && <p className="zh s">{q.a[0]}{'＿'.repeat(q.a.length - 1)} <Py p={q.p} /></p>}
      <div className="row"><button className="b p" disabled={!!res}>Kiểm tra</button>{!q.only && !hint && !res && <button type="button" className="b" onClick={() => setHint(1)}>Gợi ý</button>}{!res && <button type="button" className="b" onClick={() => done(false)}>Không nhớ</button>}</div>
    </form>
  )
}
function Order({ q, done, res }) {
  const tiles = useMemo(() => shuf(toks(q.c).map(([w], i) => ({ w, i }))), [q])
  const [got, setGot] = useState([]), { hear } = useHear(q, false, !!res, () => say(q.au))
  const want = toks(q.c).map(t => t[0]).join('')
  return (
    <div>
      {q.au ? <><p className="mut">Nghe rồi xếp lại thành câu</p><div className="row"><button className="b p" onClick={hear}>Nghe lại</button><button className="b" onClick={() => say(q.au, { rate: 0.6, tts: 1 })}>Nghe chậm</button></div></> : <p className="mut">Sắp xếp thành câu đúng</p>}{q.v && <h2 className="ask">{q.v}</h2>}
      <div className="tiles top">{got.length ? got.map(t => <button key={t.i} disabled={!!res} onClick={() => setGot(got.filter(x => x !== t))}>{t.w}</button>) : <span className="mut">Chạm vào các từ bên dưới</span>}</div>
      <div className="tiles">{tiles.filter(t => !got.includes(t)).map(t => <button key={t.i} onClick={() => setGot([...got, t])}>{t.w}</button>)}</div>
      <button className="b p" disabled={!!res || got.length < tiles.length} onClick={() => done(got.map(t => t.w).join('') === want)}>Kiểm tra</button>
    </div>
  )
}
/* Ghi âm rồi chấm từng âm tiết. Dùng cả ở phần Nhại câu và Phát âm. */
export function useSpeech(c) {
  const [st, setSt] = useState('idle'), [r, setR] = useState(null), alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false; stopRec() } }, [])
  const go = async () => {
    if (st === 'rec') return stopRec()
    if (st !== 'idle') return
    wake(); setR(null)
    const text = plain(c), cs = syl(c)
    let own = canEar(), best = null, msg = ''
    if (own && ear.st !== 'ok') { setSt('load'); try { await loadEar(); localStorage.setItem('mc:ear', '1') } catch { own = false } if (!alive.current) return }
    setSt('rec')
    const x = await record({ ...(own ? { auto: 1 } : { asr: 1 }), ms: 4000 + text.length * 650 })
    if (!alive.current) return
    setSt('think')
    if (own && x.pcm) {
      const o = await judgeSay(x.pcm, x.sr, cs).catch(() => null)
      if (o?.r && !o.off) { let k = 0; best = { score: o.score, e: o, r: cs.map(y => (/^[a-zü]+[1-5]$/.test(y[1]) ? o.r[k++] : { c: y[0], s: 'ok' })) } }
      else msg = o?.off ? 'Nghe khác câu mẫu, hoặc xung quanh ồn quá. Nghe mẫu một lần rồi nói lại nhé.' : 'Chưa nghe rõ. Nói to hơn, để máy gần miệng hơn rồi thử lại.'
    } else for (const t of x.text) { const k = cmp(c, t); if (!best || k.score > best.score) best = { ...k, t } }
    const az = best && await assess(x, text)
    if (az) best = { ...best, az, score: Math.round((best.score + az.score) / 2) }
    if (best) count('sp')
    if (alive.current) { setSt('idle'); setR({ ...x, c, best, msg: best ? '' : msg || why(x) }) }
  }
  return { st, r, go, label: { rec: 'Đang nghe, nói xong tự dừng', load: 'Đang tải bộ chấm…', think: 'Đang chấm…' }[st] }
}
export const RecB = ({ s, again = 'Nói lại', first = 'Bấm rồi nói', off }) => <button type="button" className={'b ' + (s.st === 'rec' ? 'rec' : 'p')} onClick={s.go} disabled={off || s.st === 'load' || s.st === 'think'}>{s.st === 'load' ? <EarLoad /> : s.label || (s.r ? again : first)}</button>
export function EarLoad() { const [e, setE] = useState(ear); useEffect(() => onEar(setE), []); return <>Đang tải bộ chấm {Math.round(e.pct * 100)}%</> }
let clip = null
const piece = (url, a, b) => { clip?.pause(); hush(); const x = (clip = new Audio(url)); x.currentTime = Math.max(0, a); x.ontimeupdate = () => x.currentTime >= b && x.pause(); x.play().catch(() => {}) }
export const Verdict = ({ r }) => {
  const b = r.best, [sel, setSel] = useState(null)
  if (!b) return <p role="status">{r.msg}</p>
  if (!b.e) return <p><span className="score">{b.score}</span> Máy nghe ra: <span className="zh s">{b.t}</span></p>
  const e = b.e, bad = e.r.map((x, i) => ({ ...x, i })).filter(x => x.e?.length), top = sel != null ? { ...e.r[sel], i: sel } : bad[0], n = e.r.length
  const pace = n < 4 ? null : e.pace < 1.9 ? 'Hơi chậm, thử nối các từ liền nhau.' : e.pace > 5.8 ? 'Nói hơi nhanh, nói chậm lại cho rõ thanh.' : 'Nhịp tốt.'
  return (
    <div className="vd">
      <div className="vs3"><span className="score">{b.score}</span><div><small>Âm đầu và vần {e.snd}</small><Bar v={e.snd} /></div><div><small>Thanh điệu {e.ton}</small><Bar v={e.ton} /></div></div>
      <div className="syls" role="group" aria-label="Kết quả từng âm tiết">{e.r.map((x, i) => <button type="button" key={i} className={x.s} aria-pressed={top?.i === i} onClick={() => setSel(i)}><span className="hz">{x.c}</span><Py p={x.p} /></button>)}</div>
      {top?.e?.length > 0 ? <div className="say1">{top.e.map(z => <p key={z.k}><b>{label(z.k)}</b>: {z.t}</p>)}</div> : sel != null ? <p className="mut">Âm này {top.s === 'mid' ? 'nghe được nhưng chưa rõ, nói dứt khoát hơn.' : 'đạt.'}</p> : <p className="ok"><b>{b.score >= 85 ? 'Phát âm tốt.' : 'Không có lỗi lớn, nói rõ và dứt khoát hơn nữa.'}</b></p>}
      {(bad.length > 1 && sel == null) && <p className="mut">Còn {bad.length - 1} âm khác cần sửa. Chạm vào từng chữ để xem.</p>}
      <div className="row">{top && top.at != null && r.url && <button type="button" className="b" onClick={() => piece(r.url, top.at - 0.3, top.at + 0.3)}>Nghe bạn đọc "{top.c}"</button>}{r.url && <button type="button" className="b" onClick={() => piece(r.url, 0, 99)}>Nghe lại cả câu của bạn</button>}</div>
      {pace && <p className="mut">{pace}</p>}
      {e.snr < 9 && <p className="mut">Xung quanh hơi ồn nên điểm có thể lệch.</p>}
      {b.az && <p className="mut">Azure chấm {b.az.score}, trôi chảy {Math.round(b.az.flu ?? 0)}. Điểm trên là trung bình của hai bên.</p>}
    </div>
  )
}
function Speak({ q, done, res, exam }) {
  const S = useSpeech(q.c), { r } = S, pass = q.pass || 70, [see, setSee] = useState(!q.hide)
  useEffect(() => { if (q.blind) { const t = setTimeout(() => say(plain(q.c)), 300); return () => clearTimeout(t) } }, [])
  useEffect(() => { if (!r?.best) return; setSee(true); if (!res && (exam || r.best.score >= pass)) done(r.best.score >= pass, { score: r.best.score, say: r.best.e && { score: r.best.score, snd: r.best.e.snd, ton: r.best.e.ton, e: r.best.e.r.flatMap(x => (x.e || []).map(z => ({ k: z.k, c: x.c, h: z.h }))) } }) }, [r])
  return (
    <div>
      <p className="mut">{q.blind ? 'Nghe rồi nhắc lại' : q.hide ? 'Nói câu này bằng tiếng Trung' : 'Đọc to'}</p>
      {!q.blind && see && <Zh c={q.c} marks={exam ? undefined : r?.best?.r} />}{q.v && !(q.blind && exam) && <p className={q.hide ? 'ask' : ''}>{q.v}</p>}
      <div className="row">{(!exam || q.play) && see && <Play c={q.c} />}<RecB s={S} off={!!res || !canSay()} />{!see && <button className="b" onClick={() => setSee(true)}>Xem câu mẫu</button>}{!res && S.st === 'idle' && <button className="b" onClick={() => done(exam ? false : !!q.w, { skip: 1 })}>Bỏ qua</button>}</div>
      {r && (!exam || !r.best) && <Verdict r={r} />}
      {r?.best && !res && <button className="b" onClick={() => done(false, { score: r.best.score })}>Chấm vậy và đi tiếp</button>}
    </div>
  )
}
function Match({ q, done, res }) {
  const [L] = useState(() => shuf(q.ws)), [R] = useState(() => shuf(q.ws)), [a, setA] = useState(null), [ok, setOk] = useState([]), [bad, setBad] = useState(null), miss = useRef(0)
  const tap = w => { if (!a) return; if (a === w) { const n = [...ok, w]; setOk(n); setA(null); if (n.length === q.ws.length) done(miss.current < 2, { miss: miss.current }) } else { miss.current++; setBad(w); setTimeout(() => setBad(null), 400) } }
  return (
    <div><p className="mut">Ghép từ với nghĩa</p><div className="pairs">
      <div>{L.map(w => <button key={w} className={'hz ' + (ok.includes(w) ? 'y' : a === w ? 'pick' : '')} disabled={ok.includes(w)} onClick={() => { setA(w); say(w) }}>{w}</button>)}</div>
      <div>{R.map(w => <button key={w} className={ok.includes(w) ? 'y' : bad === w ? 'n' : ''} disabled={ok.includes(w) || !!res} onClick={() => tap(w)}>{short(meaning(w))}</button>)}</div>
    </div></div>
  )
}
function Make({ q, done, res }) {
  const [v, setV] = useState(''), n = norm(v).length, has = v.includes(q.w), d = D.W.get(q.w)
  return (
    <div><p className="mut">Viết một câu có dùng từ này{q.pic ? ' và hợp với tranh' : ''}, ít nhất 6 chữ</p>{q.pic && <div className="emo">{q.pic}</div>}<div className="big">{q.w}</div>{d && <p><Py p={d.p} /> {d.m}</p>}
      <textarea className="hz" lang="zh-CN" value={v} onChange={e => setV(e.target.value)} aria-label="Câu của bạn" disabled={!!res} />
      <div className="row"><button className="b p" disabled={!!res} onClick={() => done(has && n >= 6, { text: v })}>Nộp câu</button><span className="mut">{n} chữ{v && !has ? ', chưa có từ yêu cầu' : ''}</span></div></div>
  )
}
function Essay({ q, done, res }) {
  const [v, setV] = useState(''), n = norm(v).length, used = q.use.filter(w => v.includes(w)).length
  return (
    <div>{q.pics && <ol className="story">{q.pics.map((e, i) => <li key={i} className="emo">{e}</li>)}</ol>}<h2 className="ask hz">{q.ask}</h2>{q.vi && <p>{q.vi}</p>}<p>Ít nhất <b>{q.min}</b> chữ.{q.use.length > 0 && <> Cố dùng: {q.use.map(w => <span key={w} className="hz nb">{w}　</span>)}</>}</p>
      <textarea className="hz tall" lang="zh-CN" value={v} onChange={e => setV(e.target.value)} aria-label="Bài viết" disabled={!!res} />
      <div className="row"><button className="b p" disabled={!!res} onClick={() => { const p = Math.min(1, n / q.min), g = q.use.length ? p * 0.7 + (used / q.use.length) * 0.3 : p; done(g >= 0.6, { got: g, text: v }) }}>Nộp bài</button><span className="mut">{n}/{q.min} chữ{q.use.length > 0 && `, dùng ${used}/${q.use.length} từ`}</span></div></div>
  )
}
export function Talk({ q, done, res }) {
  const [on, setOn] = useState(false), [t, setT] = useState(''), [r, setR] = useState(null), [sec, setSec] = useState(0), alive = useRef(true), t0 = useRef(0)
  useEffect(() => { alive.current = true; return () => { alive.current = false; stopRec() } }, [])
  useEffect(() => { if (!on) return; const x = setInterval(() => setSec(Math.round((Date.now() - t0.current) / 1000)), 500); return () => clearInterval(x) }, [on])
  const go = async () => {
    if (on) return stopRec()
    setOn(true); setT(''); setR(null); t0.current = Date.now()
    const x = await record({ asr: 1, cont: 1, ms: q.ms || 12e4, live: s => alive.current && setT(s) })
    if (!alive.current) return
    setOn(false); setT(x.text[0] || ''); setR(x)
    if (norm(x.text[0] || '').length > 5) count('sp', 3)
  }
  const n = norm(t).length, hit = q.keys ? new Set(q.keys.filter(k => t.includes(k))).size / new Set(q.keys).size : 0
  const part = q.keys ? Math.min(1, hit * 2) * 0.7 + Math.min(1, n / 60) * 0.3 : Math.min(1, n / (q.min || 80))
  return (
    <div>
      {q.pics && <div className="emo wide">{q.pics}</div>}
      <h2 className="ask hz">{q.ask}</h2>{q.vi && <p>{q.vi}</p>}{q.tip && <p className="zh s">{q.tip}</p>}
      <div className="row">{q.au && <button className="b" onClick={() => say(q.au, { tts: 1 })}>Nghe đoạn văn</button>}<button className={'b ' + (on ? 'rec' : 'p')} onClick={go} disabled={!!res}>{on ? `Dừng (${sec} giây)` : r ? 'Nói lại' : 'Bắt đầu nói'}</button>{done && !on && <button className="b" disabled={!!res} onClick={() => done(part >= 0.6, { got: part, skip: !r, text: t })}>{r ? 'Nộp phần này' : 'Bỏ qua'}</button>}</div>
      {t && <p className="zh s">{t}</p>}
      {r && (n > 0 ? <p>{n} chữ trong {sec} giây{q.keys ? `, nhắc đến ${Math.round(hit * 100)}% từ chính` : `, khoảng ${Math.round((n / Math.max(1, sec)) * 60)} chữ một phút`}.</p> : <p>{why(r)}</p>)}
      {r?.url && <audio controls src={r.url} />}
    </div>
  )
}
