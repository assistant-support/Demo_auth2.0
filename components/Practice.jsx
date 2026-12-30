'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { D, lesson, meaning, pick, plain, sents, short } from '@/lib/data'
import { chart, judge, mean, pitch, remember, sTone } from '@/lib/pitch'
import { cmp, syl } from '@/lib/compare'
import { count, get, set, useStore } from '@/lib/state'
import { listenQ } from '@/lib/quiz'
import { LEAST, saw, session, stock } from '@/lib/learned'
import { drill, HSK, mark, PART, rate, SKILL } from '@/lib/hsk'
import { route, soundQ } from '@/lib/level'
import { review, reviewPoint, word } from '@/lib/srs'
import { assess, canHear, canSay, record, regions, say, stopAll, stopRec, wake, why } from '@/lib/voice'
import { canEar, judgeSay, label, loadEar, profile, TIP, TONE, weakSounds } from '@/lib/ear'
import { Bar, LessonPick, Play, Py, Tabs, Zh } from './ui'
import { RecB, Runner, Talk, useSpeech, Verdict } from './Quiz'
import { Lines } from './Lessons'
import { Papers } from './Exam'
import { nextLesson } from './Home'
import { go } from './App'

export function VoicePick() {
  useStore()
  const s = get('s', {}), [, up] = useState(0)
  useEffect(() => { const t = setTimeout(() => up(1), 900); return () => clearTimeout(t) }, [])
  const R = regions()
  if (!R.length) return <p className="note">Máy này chưa có giọng đọc câu tiếng Trung. Từ đơn vẫn nghe được. Hãy mở bằng Chrome hoặc Edge, hoặc cài giọng Chinese trong phần ngôn ngữ của máy.</p>
  return (
    <div className="row">
      <label className="fld">Giọng<select id="voice" value={s.voice || 'zh-CN'} onChange={e => { set('s', { ...s, voice: e.target.value }); setTimeout(() => say('你好，今天我们一起学习吧。'), 50) }}>{R.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}{R.length > 1 && <option value="mix">Trộn nhiều giọng</option>}</select></label>
      <label className="fld">Tốc độ<select id="rate" value={s.rate || 0.9} onChange={e => set('s', { ...s, rate: +e.target.value })}>{[0.6, 0.75, 0.9, 1, 1.15, 1.3].map(r => <option key={r} value={r}>{r}×</option>)}</select></label>
    </div>
  )
}
const TAB = [['hoc', 'Từ đã học'], ['nghe', 'Nghe'], ['doc', 'Đọc'], ['viet', 'Viết'], ['noi', 'Nói'], ['de', 'Đề thi']]
const KEY = { nghe: 'L', doc: 'R', viet: 'W', noi: 'S' }
const SUB = { nghe: [['', 'Dạng đề HSK'], ['bai', 'Nghe theo bài'], ['giong', 'Giọng vùng miền']], noi: [['am', 'Phát âm'], ['', 'Dạng đề HSK'], ['nhai', 'Nhại câu'], ['thanh', 'Thanh điệu'], ['vai', 'Đóng vai'], ['chu', 'Nói tự do']] }
const OLD = { nhai: 'noi', thanh: 'noi', vai: 'noi', chu: 'noi', giong: 'nghe' }
export default function Practice({ tab, sub }) {
  const t = OLD[tab] || (TAB.some(x => x[0] === tab) ? tab : 'hoc'), k = OLD[tab] ? tab : sub || '', [id, setId] = useState(nextLesson().id), [u, setU] = useState(null)
  const need = ['bai', 'nhai', 'vai', 'chu'].includes(k)
  useEffect(() => { let on = true; setU(null); if (need) lesson(id).then(x => on && setU(x)); return () => { on = false; stopAll() } }, [id, need])
  return (
    <div className="in">
      <h1>Luyện tập</h1><Tabs v={t} on={x => go('noi/' + x)} a={TAB} c={3} />
      {SUB[t] && <div className="chips">{SUB[t].map(([x, n]) => <button key={x} aria-pressed={k === x} onClick={() => go(`noi/${t}${x && '/' + x}`)}>{n}</button>)}</div>}
      {need && <div className="row"><LessonPick id={id} on={setId} /><VoicePick /></div>}
      {t === 'hoc' && <Learned key={k} goc={k === 'goc'} />}
      {t === 'de' && <Papers />}
      {KEY[t] && !k && <Skill key={t} k={KEY[t]} />}
      {u && k === 'nhai' && <Shadow key={id} L={sents(u)} />}
      {u && k === 'bai' && <Listen key={id} u={u} />}
      {k === 'thanh' && <Tone />}
      {k === 'am' && <Sounds />}
      {u && k === 'vai' && <RolePlay key={id} u={u} />}
      {u && k === 'chu' && <Talk key={id} q={{ ask: u.s[0], tip: u.s[1], ms: 18e4 }} />}
      {k === 'giong' && <><VoicePick /><Accent /></>}
    </div>
  )
}
/* ---------- chỉ từ và cấu trúc đã học ---------- */
const grade = (q, ok, m) => (!ok ? 1 : m.hint ? 2 : ['type', 'speak', 'order', 'make'].includes(q.k) && m.fast && !q.two ? 4 : 3)
function onLearned(q, ok, m) {
  if (m.skip) return
  saw(q.id); count('lt')
  if (q.re) return
  if (q.w) review(q.w, grade(q, ok, m)); else if (q.g) reviewPoint(q.g, grade(q, ok, m))
}
function Learned({ goc }) {
  useStore()
  const R = route(), low = goc && R?.low.length ? R.low : null
  const s = get('s', {}), [n, setN] = useState(s.ln || 20), [sk, setSk] = useState(''), [qs, setQs] = useState(null), [end, setEnd] = useState(null), [busy, setBusy] = useState(false), log = useRef({}), Z = stock(), all = Z.fresh + Z.old
  const start = async () => { setBusy(true); log.current = {}; const q = await session({ n, skill: sk, ...(low ? { levels: low } : {}) }); setBusy(false); setEnd(null); setQs(q) }
  if (qs) return <Runner qs={qs} drill title="Câu" onEach={(q, ok, m) => { onLearned(q, ok, m); if (low && !m.skip) count('og'); if (!q.re && !m.skip) { const x = (log.current[q.id] ||= { q, ok: 1 }); if (!ok) x.ok = 0 } }} onDone={r => { setQs(null); setEnd(r) }} />
  if (all < LEAST) return <section><h2>Chưa đủ từ để luyện</h2><p>Phần này chỉ dùng từ đã có trong sổ tay của bạn, cần ít nhất {LEAST} từ. Sổ đang có {all}. Học phần Từ mới của một bài là đủ.</p><a className="b p" href={'#bai/' + nextLesson().id}>Vào bài học</a></section>
  const miss = Object.values(log.current).filter(x => !x.ok)
  return (
    <section>
      {end && <div className="note"><p><b>Đúng {end.right}/{end.total}.</b> {miss.length ? 'Các mục sau sẽ quay lại sớm:' : 'Không sai câu nào, lịch ôn của các từ này được giãn ra.'}</p>{miss.length > 0 && <div className="wl">{miss.map(({ q }) => <span key={q.id}>{q.w ? <><Zh c={q.w} s py={false} /> <small>{short(meaning(q.w))}</small></> : <b className="gp">{q.gp}</b>}</span>)}</div>}</div>}
      {R?.low.length > 0 && <div className="chips">{[[false, 'Từ mới và từ cũ'], [true, `Ôn gốc HSK ${R.low.join(' và ')}`]].map(([v, x]) => <button key={x} aria-pressed={!!goc === v} onClick={() => go(v ? 'noi/hoc/goc' : 'noi/hoc')}>{x}</button>)}</div>}
      <p>{low ? `Chỉ hỏi từ và cấu trúc HSK ${low.join(' và ')}, thứ nào lâu chưa gặp hoặc hay sai thì hỏi trước.` : 'Mọi câu hỏi, câu ví dụ và đáp án ở đây chỉ dùng từ và cấu trúc bạn đã học.'}</p>
      {!low && <div className="facts"><div><b>{Z.fresh}</b><span>từ mới, chưa chắc</span></div><div><b>{Z.weak}</b><span>từ cũ sắp quên</span></div><div><b>{Z.points}</b><span>cấu trúc đã học</span></div></div>}
      <h3>Luyện kỹ năng nào</h3><div className="chips">{[['', 'Cả bốn'], ['L', 'Nghe'], ['R', 'Đọc'], ['W', 'Viết'], ...(canSay() ? [['S', 'Nói']] : [])].map(([k, x]) => <button key={k} aria-pressed={sk === k} onClick={() => setSk(k)}>{x}</button>)}</div>
      <h3>Bao nhiêu câu</h3><div className="chips">{[10, 20, 30, 40].map(x => <button key={x} aria-pressed={n === x} onClick={() => { setN(x); set('s', { ...get('s', {}), ln: x }) }}>{x}</button>)}</div>
      <p><button className="b p big-b" disabled={busy} onClick={start}>{busy ? 'Đang soạn câu…' : `Luyện ${n} câu`}</button></p>
      <p className="mut">{low ? 'Sai câu nào thì câu đó quay lại sau ba câu, và từ đó sẽ được hẹn ôn vào ngày mai.' : 'Khoảng 6 phần là từ mới, mỗi từ gặp ít nhất hai lần ở hai kỹ năng. 4 phần là từ cũ dễ quên nhất, tính theo số ngày đã qua và những lần bạn từng sai. Xen giữa là câu luyện cấu trúc. Câu sai quay lại sau ba câu rồi thêm một lần ở cuối.'}</p>
    </section>
  )
}
/* ---------- luyện theo dạng câu hỏi của đề ---------- */
function Skill({ k }) {
  useStore()
  const s = get('s', {}), lv = s.xl || nextLesson().lv, mine = s.xm ?? false, L = HSK[lv][k], [run, setRun] = useState(null), [msg, setMsg] = useState(''), [end, setEnd] = useState(null)
  const start = async (p, n) => {
    setMsg(''); setEnd(null)
    const qs = await drill(lv, p, n, mine)
    if (qs.length) setRun({ p, qs }); else setMsg(`Vốn từ của bạn chưa đủ để ra dạng "${PART[p]}" ở HSK ${lv}. Học thêm bài, hoặc chọn Cả cấp HSK ${lv}.`)
  }
  if (run) return <Runner qs={run.qs} title="Câu" onEach={(q, ok, m) => { if (m.skip) return; mark(lv, run.p, m.got, q.n || 1); q.words?.forEach((w, i) => word(w) && review(w, m.sel[i] === q.items[i].a ? 3 : 1)) }} onDone={r => { setRun(null); setEnd({ ...r, p: run.p }) }} />
  const few = { gaps: 2, essay: 1, story: 1, retell: 1, pics: 2, talk: 1 }
  return (
    <section>
      <div className="row"><label className="fld">Cấp<select value={lv} onChange={e => { setMsg(''); setEnd(null); set('s', { ...s, xl: +e.target.value }) }}>{[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>HSK {n}</option>)}</select></label>
        <div className="seg sm" role="group" aria-label="Phạm vi từ">{[[true, 'Chỉ từ đã học'], [false, `Cả cấp HSK ${lv}`]].map(([v, x]) => <button key={x} aria-pressed={mine === v} onClick={() => { setMsg(''); set('s', { ...s, xm: v }) }}>{x}</button>)}</div></div>
      {end && <p className="note">{PART[end.p]}: {Math.round(end.right * 10) / 10}/{end.total}. <button className="lk" onClick={() => start(end.p, LONGQ.includes(end.p) ? few[end.p] || 1 : 10)}>Luyện tiếp dạng này</button></p>}
      {msg && <p className="note" role="status">{msg}</p>}
      {!L ? <p>Đề HSK {lv} không có phần {SKILL[k].toLowerCase()} riêng. Bạn vẫn luyện được ở mục Từ đã học{k === 'S' ? ', hoặc các mục nhại câu, đóng vai ở trên' : ''}.</p> : k === 'S' && !canHear() ? <p className="note">Trình duyệt này không nhận giọng nói. Hãy mở bằng Chrome trên Android hoặc máy tính, Safari trên iPhone.</p> :
        <div className="lines">{L.map(([p, n], i) => { const r = rate(lv, p); return <div className="line" key={p}><div><b>{i + 1}. {PART[p]}</b><p className="mut">{n} câu trong đề thật{r != null && `, bạn đúng ${r}%`}</p>{r != null && <Bar v={r} c={r < 60 ? 'var(--no)' : 'var(--ok)'} />}</div><button className="b" onClick={() => start(p, few[p] || (n > 6 ? 10 : 5))}>Luyện</button></div> })}</div>}
      {k === 'W' && <p>Muốn tập nét chữ thì mở <a href="#so">Sổ tay</a>, chọn từ rồi bấm Tập viết.</p>}
    </section>
  )
}
const LONGQ = ['gaps', 'essay', 'story', 'retell', 'pics', 'talk']
/* ---------- phát âm: hồ sơ và luyện âm yếu ---------- */
export function Sounds() {
  useStore()
  const P = profile(), W = weakSounds(), [qs, setQs] = useState(null), [end, setEnd] = useState(null), [pick1, setPick] = useState(null), av = f => { const a = P.filter(f); return a.length ? Math.round(mean(a.map(x => x.v))) : null }
  const start = ks => { const q = soundQ(ks, 10); if (q.length) { setEnd(null); setQs(q) } }
  if (!canEar()) return <p className="note">Trình duyệt này không ghi âm được. Hãy mở bằng Chrome, Edge hoặc Safari bản mới.</p>
  if (qs) return <Runner qs={qs} title="Từ" onDone={r => { setQs(null); setEnd(r) }} />
  const T = [1, 2, 3, 4].map(t => P.find(x => x.k === 't:' + t)), sel = pick1 && P.find(x => x.k === pick1)
  return (
    <section>
      {end && <p className="note">Đạt {end.right}/{end.total} từ. Điểm từng âm bên dưới đã cập nhật.</p>}
      {!P.length ? <><p>Chưa có số liệu. Đọc 15 từ và câu ngắn để web biết âm nào bạn đọc tốt, âm nào cần sửa.</p><a className="b p" href="#kiem-tra/noi">Kiểm tra phát âm</a></> : <>
        <div className="facts"><div><b>{av(x => x.k[0] === 'i') ?? '–'}</b><span>âm đầu</span></div><div><b>{av(x => x.k[0] === 'f') ?? '–'}</b><span>vần</span></div><div><b>{av(x => x.k[0] === 't') ?? '–'}</b><span>thanh điệu</span></div></div>
        {W.length ? <><h3>Cần sửa trước</h3><div className="lines">{W.slice(0, 4).map(x => <div className="line" key={x.k}><div><b>{label(x.k)}</b> <span className="bad">{x.v}%</span><p>{x.k[0] === 't' ? TONE[x.k.slice(2)] : TIP[x.k.slice(2)]}</p></div><button className="b" onClick={() => start([x.k])}>Luyện</button></div>)}</div><p><button className="b p big-b" onClick={() => start(W.slice(0, 4).map(x => x.k))}>Luyện các âm yếu</button></p></> : <p className="ok"><b>Chưa thấy âm nào yếu.</b> Cứ nói thêm, số liệu sẽ rõ dần.</p>}
        <h3>Bốn thanh</h3><div className="tb">{T.map((x, i) => <div key={i}><span className={'t' + (i + 1)}>Thanh {i + 1}</span><Bar v={x?.v || 0} c={`var(--t${i + 1})`} /><span>{x ? x.v + '%' : 'chưa có'}</span></div>)}</div>
        <h3>Từng âm</h3><p className="mut">Chạm vào một âm để xem cách đọc và luyện riêng.</p>
        <div className="snd">{P.filter(x => x.k[0] !== 't').sort((a, b) => a.k.localeCompare(b.k)).map(x => <button key={x.k} aria-pressed={pick1 === x.k} className={x.v < 60 ? 'n' : x.v >= 80 ? 'y' : ''} onClick={() => setPick(pick1 === x.k ? null : x.k)}>{x.k.slice(2).replace('-r', '(zh)i').replace('-z', '(z)i')}<small>{x.v}</small></button>)}</div>
        {sel && <div className="note"><p><b>{label(sel.k)}</b>, đạt {sel.v}%. {TIP[sel.k.slice(2)]}</p><button className="b p" onClick={() => start([sel.k])}>Luyện 10 từ có âm này</button></div>}
        <p><a href="#kiem-tra/noi">Kiểm tra phát âm lại từ đầu</a></p>
      </>}
      <p className="mut">Bộ chấm chạy ngay trên máy bạn, giọng nói không gửi đi đâu. Nó nghe từng âm đầu, vần và thanh, nhưng vẫn có thể nhầm khi ồn hoặc nói quá nhỏ.</p>
    </section>
  )
}
/* ---------- nhại câu ---------- */
export function Shadow({ L }) {
  const [i, setI] = useState(0), s = L[i % L.length]
  return <ShadowOne key={i} s={s} n={(i % L.length) + 1} all={L.length} next={() => { setI(i + 1); setTimeout(() => say(plain(L[(i + 1) % L.length].c)), 120) }} back={i > 0 && (() => setI(i - 1))} />
}
function ShadowOne({ s, n, all, next, back }) {
  const S = useSpeech(s.c), { r } = S, box = useRef(null), t = plain(s.c)
  const svg = useMemo(() => (r?.pcm ? chart(pitch(r.pcm, r.sr), sTone(syl(s.c).map(x => x[1]))) : ''), [r])
  return (
    <section ref={box}>
      <p className="mut">Câu {n}/{all}. Nghe hai lần, rồi nói theo đúng nhịp.</p>
      <Zh c={s.c} marks={r?.best?.r} /><p>{s.v}</p>
      <div className="row"><Play c={s.c} /><Play c={s.c} slow /><RecB s={S} first="Ghi và chấm" again="Ghi lại" />{back && <button className="b" onClick={back}>Câu trước</button>}<button className="b" onClick={next}>Câu sau</button></div>
      {r && <><Verdict r={r} />{svg && <><h3>Đường cao độ</h3><div dangerouslySetInnerHTML={{ __html: svg }} /></>}</>}
    </section>
  )
}
/* ---------- nghe hiểu ---------- */
function Listen({ u }) {
  const make = () => { const S = sents(u); return pick(S, 10).map(s => listenQ(s, S)) }
  const [qs, setQs] = useState(make), [r, setR] = useState(null), [k, setK] = useState(0)
  if (r) return <section className="end"><p className="score">{r.right}/{r.total}</p><button className="b p" onClick={() => { setQs(make()); setR(null); setK(k + 1) }}>Nghe 10 câu nữa</button></section>
  return <Runner key={k} qs={qs} again onDone={setR} />
}
/* ---------- đóng vai ---------- */
export function RolePlay({ u, back }) {
  const [me, setMe] = useState('B'), [cur, setCur] = useState(-1), [pts, setPts] = useState({}), [msg, setMsg] = useState(''), [hide, setHide] = useState(false), [on, setOn] = useState(false), run = useRef(0)
  useEffect(() => () => { run.current = 0; stopRec(); stopAll() }, [])
  const start = async () => {
    wake()
    const id = (run.current = Math.random()), P = {}
    setPts({}); setMsg(''); setOn(true)
    for (let i = 0; i < u.d.length; i++) {
      const x = u.d[i], t = plain(x.c)
      if (run.current !== id) return
      setCur(i)
      if (x.r !== me) await say(t, { alt: x.r === 'B' })
      else {
        setMsg('Tới lượt bạn nói')
        const own = canEar() && (await loadEar().then(() => 1, () => 0))
        if (run.current !== id) return
        const r = await record({ ...(own ? { auto: 1 } : { asr: 1 }), ms: 4000 + t.length * 600 })
        if (run.current !== id) return
        const o = own && r.pcm ? await judgeSay(r.pcm, r.sr, syl(x.c)).catch(() => null) : null
        const b = o ? (o.r && !o.off ? o.score : null) : r.text.length ? Math.max(...r.text.map(z => cmp(x.c, z).score)) : null
        if (b == null) { setMsg(own && !r.err ? 'Chưa nghe rõ câu này, đi tiếp nhé.' : why(r)); if (r.err || /not-allowed|none|service/.test(r.serr || '')) { setOn(false); return } } else { P[i] = b; setPts({ ...P }); count('sp'); setMsg('') }
      }
    }
    const v = Object.values(P); setCur(-1); setOn(false)
    setMsg(v.length ? `Trung bình ${Math.round(mean(v))} điểm. Lần sau thử ẩn chữ hoặc đổi vai.` : '')
  }
  return (
    <section>
      <div className="row"><label className="fld">Bạn đóng vai<select value={me} onChange={e => setMe(e.target.value)} disabled={on}><option>A</option><option>B</option></select></label><button className={'b ' + (on ? 'rec' : 'p')} onClick={on ? () => { run.current = 0; stopRec(); stopAll(); setOn(false); setCur(-1); setMsg('') } : start}>{on ? 'Dừng' : 'Bắt đầu'}</button><button className="b" onClick={() => setHide(!hide)}>{hide ? 'Hiện chữ' : 'Ẩn chữ'}</button>{back && <button className="b" onClick={back}>Quay lại</button>}</div>
      <p role="status"><b>{msg}</b></p>
      <Lines L={u.d} cur={cur} hide={hide} pts={pts} />
    </section>
  )
}
/* ---------- thanh điệu ---------- */
const T1 = '妈ma1 麻ma2 马ma3 骂ma4 八ba1 拔ba2 把ba3 爸ba4 汤tang1 糖tang2 躺tang3 烫tang4 书shu1 熟shu2 鼠shu3 树shu4 衣yi1 姨yi2 椅yi3 意yi4 猫mao1 毛mao2 帽mao4 猪zhu1 竹zhu2 主zhu3 住zhu4 喝he1 河he2 温wen1 闻wen2 稳wen3 问wen4 千qian1 钱qian2 浅qian3 欠qian4 花hua1 滑hua2 画hua4 飞fei1 肥fei2 费fei4 鱼yu2 雨yu3 玉yu4'.split(' ').map(x => [x[0], x.slice(1)])
const TTIP = { 1: 'Thanh 1: giữ cao và ngang, như ngân một nốt.', 2: 'Thanh 2: đi lên từ giữa, giống thanh sắc.', 3: 'Thanh 3: xuống thật thấp rồi hơi lên.', '3h': 'Thanh 3 đứng trước thanh khác: chỉ xuống thấp, không vòng lên.', 4: 'Thanh 4: rơi nhanh từ cao xuống thấp, dứt khoát. Đừng đọc thành thanh huyền.' }
function Tone() {
  useStore()
  const two = useMemo(() => D.list.filter(x => x.w.length === 2 && !/5/.test(x.p) && !/[不一]/.test(x.w)).map(x => [x.w, x.p]), [])
  const [len, setLen] = useState(1), [x, setX] = useState(() => pick(T1, 1)[0]), [mode, setMode] = useState('noi'), [r, setR] = useState(null), [rec, setRec] = useState(false), [sel, setSel] = useState(null)
  const ks = sTone(x[1].split(' ')), tone = get('tone', {})
  const fresh = (n = len) => { let y; if (n === 1) y = pick(T1, 1)[0]; else { const a = 1 + ((Math.random() * 4) | 0), b = 1 + ((Math.random() * 4) | 0); const c = two.filter(z => z[1].match(/\d/g).join('') === '' + a + b); y = pick(c.length ? c : two, 1)[0] } setX(y); setR(null); setSel(null); setTimeout(() => say(y[0]), 150) }
  const opts = useMemo(() => { const s = x[1].split(' ').map(z => z.slice(0, -1)); if (s.length === 1) return [1, 2, 3, 4].map(t => s[0] + t); const o = new Set([x[1]]); while (o.size < 4) { const c = s.map(z => z + (1 + ((Math.random() * 4) | 0))).join(' '); if (!(/3$/.test(x[1]) && c === x[1].replace('3 ', '2 '))) o.add(c) } return [...o].sort() }, [x])
  const go = async () => {
    wake(); setR(null)
    const own = canEar() && (setRec('load'), await loadEar().then(() => 1, () => 0))
    setRec(true)
    const a = await record({ auto: 1, ms: 3500 }); setRec(false)
    if (!a.pcm) return setR({ msg: why(a) })
    const p = pitch(a.pcm, a.sr), o = own ? await judgeSay(a.pcm, a.sr, [...x[0]].map((c, i) => [c, x[1].split(' ')[i]])).catch(() => null) : null
    let j = judge(p, ks)
    if (o?.r) { const heard = o.r.map((z, i) => (z.e?.some(q => q.k[0] === 't') ? z.y.ht[0] + '' : o.ton < 75 && j && !j.good ? j.heard[i] : ks[i][0])); j = { y: j?.y || [0], score: o.ton, heard, good: !o.r.some(z => z.e?.some(q => q.k[0] === 't')) && (o.ton >= 75 || !j || j.good), snd: o.r.flatMap(z => z.e || []).filter(q => q.k[0] !== 't') } }
    if (!j) return setR({ msg: 'Chưa bắt được giọng. Nói to hơn, ở chỗ yên tĩnh hơn.' })
    if (j.y.length > 1) remember(j.y)
    count('sp')
    const n = { ...get('tone', {}) }
    x[1].split(' ').forEach((s, i) => { const t = s.slice(-1), z = n[t] || [0, 0]; n[t] = [z[0] + (j.heard[i] === ks[i][0] ? 1 : 0), z[1] + 1] })
    set('tone', n); setR({ j, svg: chart(p, ks), url: a.url })
  }
  return (
    <section>
      <div className="row"><div className="seg sm">{[['noi', 'Nói'], ['nghe', 'Nghe phân biệt']].map(([k, t]) => <button key={k} aria-pressed={mode === k} onClick={() => { setMode(k); fresh() }}>{t}</button>)}</div><div className="seg sm">{[1, 2].map(n => <button key={n} aria-pressed={len === n} onClick={() => { setLen(n); fresh(n) }}>{n === 1 ? 'Một âm' : 'Hai âm'}</button>)}</div></div>
      {mode === 'nghe' ? <div><p>Nghe rồi chọn đúng thanh.</p><div className="row"><button className="b p" onClick={() => say(x[0])}>Nghe lại</button><button className="b" onClick={() => fresh()}>Từ khác</button></div>
        <div className="opts four">{opts.map(o => <button key={o} disabled={!!sel} className={sel ? (o === x[1] ? 'y' : o === sel ? 'n' : '') : ''} onClick={() => { setSel(o); count('li') }}><Py p={o} /></button>)}</div>{sel && <><p><span className="zh">{x[0]}</span> {meaning(x[0])}</p><button className="b p" onClick={() => fresh()}>Tiếp</button></>}</div>
        : <div className="two"><div><div className="big">{x[0]}</div><p className="pyb"><Py p={x[1]} /></p><p>{D.W.has(x[0]) ? meaning(x[0]) : ''}</p><div className="row"><Play t={x[0]} /><button className={'b ' + (rec ? 'rec' : 'p')} disabled={!!rec} onClick={go}>{rec === 'load' ? 'Đang tải bộ chấm…' : rec ? 'Nói đi…' : 'Bấm rồi nói'}</button><button className="b" onClick={() => fresh()}>Từ khác</button></div></div>
          <div><div dangerouslySetInnerHTML={{ __html: r?.svg || chart(null, ks) }} />{r?.msg && <p>{r.msg}</p>}{r?.j?.snd?.map(q => <p key={q.k}><b>{label(q.k)}</b>: {q.t}</p>)}{r?.j && <p><span className="score">{r.j.score}</span> {r.j.good ? <b className="ok">Đúng thanh.</b> : <>Cần <b>thanh {ks.map(k => k[0]).join(' + ')}</b>, giọng bạn giống <b>thanh {r.j.heard.join(' + ')}</b>.</>}</p>}{[...new Set(ks)].map(k => <p key={k}>{TTIP[k]}</p>)}{/3 .*3$/.test(x[1]) && <p>Hai thanh 3 liền nhau: âm đầu đọc thành thanh 2.</p>}{r?.url && <audio controls src={r.url} />}</div></div>}
      {Object.keys(tone).length > 0 && <><h3>Tỉ lệ nói đúng</h3><div className="tb">{[1, 2, 3, 4].filter(t => tone[t]).map(t => <div key={t}><span className={'t' + t}>Thanh {t}</span><span className="bar"><i style={{ width: `${(100 * tone[t][0]) / tone[t][1]}%`, background: `var(--t${t})` }} /></span><span>{tone[t][0]}/{tone[t][1]}</span></div>)}</div></>}
    </section>
  )
}
/* ---------- giọng vùng miền ---------- */
const ACC = [
  ['Phương Bắc, Đông Bắc', 'Hay thêm 儿 cuối từ, uốn lưỡi rõ: 门儿, 一会儿, 玩儿.', '你等一会儿，我去门口儿看看。'],
  ['Phương Nam', 'zh, ch, sh hay đọc gần thành z, c, s: 是 nghe như sì, 吃 nghe như cī.', '这是十四，那是四十。'],
  ['Tứ Xuyên, Hồ Nam', 'n và l dễ lẫn: 牛奶 nghe như liú lǎi. Thanh điệu cũng lệch so với giọng chuẩn.', '牛奶在哪里？你拿来了吗？'],
  ['Đài Loan', 'Nhẹ uốn lưỡi, ít dùng thanh nhẹ, cuối câu hay có 喔, 啦, 耶.', '你要不要一起去吃饭？'],
]
function Accent() {
  const R = regions()
  return (
    <section>
      <p>Đề HSK dùng giọng chuẩn, nên hãy học nói theo giọng chuẩn. Luyện thêm tai với giọng vùng miền để khi gặp người thật không bị ngợp.</p>
      <h2>Cùng một câu, nhiều giọng</h2>
      <div className="lines">{R.map(r => <div className="line" key={r.id}><div><b>{r.name}</b><p className="mut">{r.voices.map(v => v.name).slice(0, 3).join(', ')}</p></div><button className="b" onClick={() => { const s = get('s', {}); set('s', { ...s, voice: r.id }); say('我们一起去吃饭吧，好不好？') }}>Nghe</button></div>)}</div>
      {R.length < 2 && <p className="note">Máy này chỉ có {R.length ? 'giọng chuẩn' : 'file âm thanh từ đơn'}. Edge trên máy tính có sẵn giọng Đông Bắc, Thiểm Tây, Đài Loan. Muốn nghe đủ giọng trên điện thoại thì nối khóa Azure theo README.</p>}
      <h2>Khác giọng chuẩn ở đâu</h2>
      <div className="lines">{ACC.map(([a, b, c]) => <div className="line" key={a}><div><b>{a}</b><p>{b}</p><p className="hz">{c}</p></div><Play t={c} /></div>)}</div>
    </section>
  )
}
