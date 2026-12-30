'use client'
import { useEffect } from 'react'
import { D } from '@/lib/data'
import { count, dayTotals, get, lastFriends, loadFriends, mine, set, today, useStore } from '@/lib/state'
import { due } from '@/lib/srs'
import { LEAST } from '@/lib/learned'
import { quick, route } from '@/lib/level'
import { PASS } from '@/lib/summary'
import { Bar, Cat, Face, Fish, WHO } from './ui'
import { go } from './App'

export const MODE = { ba: ['Bận', '30 phút'], th: ['Bình thường', '1,5 giờ'], ra: ['Rảnh', '3 giờ trở lên'] }
const PLAN = { ba: { og: 10, rv: 20, st: 1, lt: 10, sp: 5, li: 5 }, th: { og: 15, rv: 60, st: 3, lt: 20, sp: 12, li: 12 }, ra: { og: 30, rv: 120, st: 6, lt: 40, sp: 25, li: 25 } }
export const CHEER = ['Cố lên nhé!', 'Hôm nay học giỏi quá!', 'Nhớ ôn từ nha!', 'Thi đua không nào?', 'Nghỉ chút rồi học tiếp!', '加油！']
export const nextLesson = () => { const l = get('s', {}).from || 'h1-1', i = Math.max(0, D.index.findIndex(x => x.id === l)); return [...D.index.slice(i), ...D.index.slice(0, i)].find(x => !(get('l:' + x.id)?.b >= PASS)) || D.index[0] }
export const ago = t => { if (!t) return 'chưa bắt đầu'; const m = (Date.now() - t) / 6e4; return m < 3 ? 'vừa học xong' : m < 60 ? `học ${Math.round(m)} phút trước` : m < 1440 ? `học ${Math.round(m / 60)} giờ trước` : `học ${Math.round(m / 1440)} ngày trước` }

export default function Home({ u }) {
  useStore()
  useEffect(() => { loadFriends() }, [])
  const s = get('s', {}), mode = s.mode || 'th', t = dayTotals(), m = mine(), n = nextLesson(), dueN = due().length
  const g = get('goal:' + today()) ?? dueN + (t.rv || 0), P = PLAN[mode], other = u === 'meo' ? 'ca' : 'meo', F = lastFriends(), o = F?.[other], me = { ...m }, R = route(), weak = R?.left[0]
  const rows = [
    [`Ôn gốc HSK ${R?.low.join(' và ')}`, R?.low.length && m.words >= LEAST ? P.og : 0, t.og || 0, 'noi/hoc/goc', weak ? `Còn ${R.left.length} bài bị hổng, xem trong Lộ trình` : 'Hỏi lại từ cũ lâu chưa gặp'],
    ['Ôn sổ tay', Math.min(P.rv, g), t.rv || 0, 'so/on', dueN ? `${dueN} từ đến hạn` : 'Không còn từ nào đến hạn'],
    ['Học bài mới', P.st, t.st || 0, 'bai/' + n.id + (quick(n.id) ? '/kt' : ''), `HSK ${n.lv}, bài ${n.id.split('-')[1]}: ${n.t}${quick(n.id) ? '. Bạn biết phần lớn, làm thẳng bài Kiểm tra' : ''}`],
    ['Luyện từ đã học', m.words >= LEAST ? P.lt : 0, t.lt || 0, 'noi/hoc', 'Nghe, đọc, viết, nói bằng từ và cấu trúc đã học'],
    ['Nói và được chấm', P.sp, t.sp || 0, 'noi/noi/nhai', 'Nhại câu, đóng vai, nói tự do'],
    ['Nghe hiểu', P.li, t.li || 0, 'noi/nghe', 'Theo các dạng nghe trong đề HSK'],
  ].filter(r => r[1] > 0)
  const done = rows.filter(r => r[2] >= r[1]).length
  return (
    <>
      <section className="hero"><div className="in">
        <div>
          <h1>{done === rows.length ? 'Hôm nay xong rồi!' : m.n ? `Học tiếp nào, ${WHO[u]}` : `Chào ${WHO[u]}!`}</h1>
          {weak ? <p>Ôn gốc trước: <b>{weak.t}</b>, HSK {weak.lv}. Còn {R.left.length} bài bị hổng.</p> : <p>{D.index.findIndex(x => x.id === n.id) + 1 > 1 || m.n ? 'Bài tiếp theo' : 'Bài đầu tiên'}: <b>{n.t}</b>, HSK {n.lv}.</p>}
          <div className="row">{weak && <a className="b w" href={'#bai/' + weak.id + '/kt'}>Ôn bài này</a>}<a className={'b ' + (weak ? 'o' : 'w')} href={'#bai/' + n.id + (quick(n.id) ? '/kt' : '')}>{weak ? 'Học bài mới' : 'Vào bài'}</a>{dueN > 0 && <a className="b o" href="#so/on">Ôn {dueN} từ</a>}</div>
          {R && <p className="way"><a href="#lo-trinh">Lộ trình: HSK {R.goal.lv} trong {R.days} ngày, còn {R.todo} bài</a></p>}
          <dl><div><dt>ngày liên tục</dt><dd>{m.streak}</dd></div><div><dt>phút hôm nay</dt><dd>{Math.round((t.sec || 0) / 60)}</dd></div><div><dt>từ trong sổ</dt><dd>{m.words}</dd></div></dl>
        </div>
        <Pond meo={u === 'meo' ? me : F?.meo} ca={u === 'ca' ? me : F?.ca} />
      </div></section>
      <div className="in two">
        <section>
          <h2>Việc hôm nay: xong {done}/{rows.length}</h2>
          <div className="seg" role="group" aria-label="Hôm nay bạn có bao nhiêu thời gian">{Object.entries(MODE).map(([k, x]) => <button key={k} aria-pressed={mode === k} onClick={() => set('s', { ...s, mode: k })}>{x[0]}<small>{x[1]}</small></button>)}</div>
          <ul className="plan">{rows.map(([a, need, x, h, sub]) => <li key={a}><a href={'#' + h}><span className={'ck' + (x >= need ? ' on' : '')}>{x >= need ? '✓' : ''}</span><span><b>{a}</b><small>{sub}</small><Bar v={(100 * x) / need} /></span><span className="num">{Math.min(x, need)}/{need}</span></a></li>)}</ul>
        </section>
        <section>
          <h2>{WHO[other]} đang thế nào?</h2>
          {o ? <div className="mate" data-u={other}>
            <Face u={other} size={72} happy={o.streak > 2} />
            <div><p>{o.place && <>Trình độ <b>{o.place.lv ? 'HSK ' + o.place.lv : 'mới bắt đầu'}</b>, </>}<b>{o.own ?? o.n} bài</b> học được, <b>{o.words} từ</b> trong sổ, chuỗi <b>{o.streak} ngày</b>. {WHO[other]} {ago(o.last)}.</p>
              {o.cheer && <p className="say">{WHO[other]} nhắn: {CHEER[o.cheer.m]}</p>}</div>
          </div> : <p>Chưa có dữ liệu của {WHO[other]}.</p>}
          <h3>Nhắn cho {WHO[other]}</h3>
          <div className="chips">{CHEER.map((c, i) => <button key={i} aria-pressed={get('cheer')?.m === i} onClick={() => set('cheer', { m: i, t: Date.now() })}>{c}</button>)}</div>
          <p><a href="#lo-trinh">Lộ trình của tôi</a> · <a href="#doi">So tiến độ hai người</a> · <a href="#noi/de">Đề luyện thi HSK</a></p>
        </section>
      </div>
    </>
  )
}
function Pond({ meo, ca }) {
  const L = ({ x, y, t, n }) => <text x={x} y={y} textAnchor="middle" className="lab">{t}: {n ?? 0} bài</text>
  return (
    <svg className="pond" viewBox="0 0 520 330" role="img" aria-label={`Mèo học được ${meo?.own ?? meo?.n ?? 0} bài, Cá học được ${ca?.own ?? ca?.n ?? 0} bài`}>
      <circle cx="412" cy="66" r="34" fill="#ffd66b" /><path d="M60 62q12-22 34-14 10-18 32-10 22-4 24 18 16 2 14 16H54q-6-8 6-10Z" fill="#fff" opacity=".9" />
      <path d="M0 176q70-34 150-20t120 26v148H0Z" fill="#7cc47a" /><path d="M0 196q70-30 140-16t112 24l10 126H0Z" fill="#5fae62" />
      <path d="M150 214q90-26 190-18t180-10v144H120q-10-80 30-116Z" fill="#37b3bd" /><path d="M136 262q100-22 200-10t184-8v86H122q-2-40 14-68Z" fill="#1f97a3" />
      <g fill="#5cb85f"><path d="M292 232a30 11 0 1 0 1 0l0 11Z" /><path d="M448 236a26 9 0 1 0 1 0l0 9Z" /></g><path d="M300 232q-10-16 0-22 10 6 0 22Zm0 0q-20-4-20-14 14-2 20 14Zm0 0q20-4 20-14-14-2-20 14Z" fill="#ff9db0" />
      <g stroke="#bfeaec" strokeWidth="4" strokeLinecap="round" fill="none" opacity=".8"><path d="M176 286q14-8 28 0t28 0M392 296q14-8 28 0t28 0M330 216q10-6 20 0t20 0" /></g>
      <path d="M150 222c26-2 30-30 18-46" stroke="#e08f10" strokeWidth="13" strokeLinecap="round" fill="none" />
      <path d="M62 236q-6-70 38-72t44 72Z" fill="#f6ad2b" /><path d="M82 236q0-40 21-40t21 40Z" fill="#fff3dc" /><ellipse cx="84" cy="236" rx="15" ry="8" fill="#f6ad2b" /><ellipse cx="122" cy="236" rx="15" ry="8" fill="#f6ad2b" />
      <Cat size={104} x="50" y="80" happy={(meo?.streak || 0) > 0} />
      <Fish size={128} x="322" y="196" happy={(ca?.streak || 0) > 0} />
      <g fill="#e8fbfb"><circle cx="312" cy="226" r="6" /><circle cx="300" cy="204" r="4" /><circle cx="318" cy="188" r="3" /></g>
      <L x="102" y="270" t="Mèo" n={meo?.own ?? meo?.n} /><L x="392" y="322" t="Cá" n={ca?.own ?? ca?.n} />
    </svg>
  )
}
