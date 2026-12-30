'use client'
import { useEffect, useState } from 'react'
import { D } from '@/lib/data'
import { lastFriends, loadFriends, mine, sync, today, useStore } from '@/lib/state'
import { Face, WHO } from './ui'
import { ago } from './Home'

const hm = s => (s >= 3600 ? `${Math.floor(s / 3600)} giờ ${Math.round((s % 3600) / 60)} phút` : `${Math.round(s / 60)} phút`)
const own = x => x.own ?? x.n, lvl = p => (!p ? 'chưa kiểm tra trình độ' : p.lv ? `vững HSK ${p.lv}${p.near != null ? `, biết ${p.near}% HSK ${p.lv + 1}` : ''}` : 'mới bắt đầu')
export default function Duo({ u }) {
  useStore()
  const [lv, setLv] = useState(0)
  useEffect(() => { sync().then(loadFriends); const t = setInterval(loadFriends, 60e3); return () => clearInterval(t) }, [])
  const F = { ...(lastFriends() || {}) }; F[u] = mine()
  const A = ['meo', 'ca'].map(k => F[k]), t = today()
  if (!A[0] || !A[1]) return <div className="in"><h1>Mèo và Cá</h1><p>Đang tải tiến độ của người kia…</p></div>
  const wk = x => Object.entries(x.days).filter(([d]) => +d > t - 7).reduce((s, [, v]) => { for (const k in v) s[k] = (s[k] || 0) + v[k]; return s }, {}), W = A.map(wk)
  const rows = [
    ['Bài học được', A.map(own)], ...(A.some(x => x.skipped) ? [['Bài biết từ trước', A.map(x => x.skipped)]] : []), ...(A.some(x => x.place?.pro != null) ? [['Điểm phát âm', A.map(x => x.place?.pro ?? 0)]] : []), ['Từ trong sổ', A.map(x => x.words)], ['Từ đã thuộc', A.map(x => x.solid)], ['Ngày liên tục', A.map(x => x.streak)],
    ['Phút học 7 ngày', W.map(x => Math.round((x.sec || 0) / 60))], ['Câu đã nói 7 ngày', W.map(x => x.sp || 0)], ['Từ ôn 7 ngày', W.map(x => x.rv || 0)],
  ]
  const [a0, b0] = A.map(own), lead = a0 === b0 ? 'Hai bạn đang bằng nhau' : `${a0 > b0 ? 'Mèo' : 'Cá'} đang dẫn trước ${Math.abs(a0 - b0)} bài`
  const max = Math.max(1, ...[0, 1, 2, 3, 4, 5, 6].flatMap(i => A.map(x => x.days[t - i]?.sec || 0)))
  return (
    <div className="in duo">
      <h1>{lead}</h1>
      <div className="vs">{['meo', 'ca'].map((k, i) => <div key={k} data-u={k}><Face u={k} size={104} happy={A[i].streak > 0} /><b>{WHO[k]}</b><small>{lvl(A[i].place)}</small><small>{ago(A[i].last)}</small><small>Tổng {hm(A[i].sec)}</small></div>)}</div>
      <table className="cmp"><caption className="sr">So sánh tiến độ</caption><tbody>{rows.map(([n, [a, b]]) => { const s = Math.max(a, b, 1); return <tr key={n}><td className={a > b ? 'win' : ''}><span>{a}</span><i style={{ width: `${(100 * a) / s}%` }} data-u="meo" /></td><th scope="row">{n}</th><td className={b > a ? 'win' : ''}><i style={{ width: `${(100 * b) / s}%` }} data-u="ca" /><span>{b}</span></td></tr> })}</tbody></table>
      <div className="two">
        <section><h2>Bài đã đạt theo cấp</h2>
          {[1, 2, 3, 4, 5].map(n => { const L = D.index.filter(x => x.lv === n); return <div key={n} className="lvrow"><button className="lk" aria-expanded={lv === n} onClick={() => setLv(lv === n ? 0 : n)}>HSK {n}</button>{A.map((x, i) => <div key={i} className="dots" data-u={['meo', 'ca'][i]} aria-label={`${['Mèo', 'Cá'][i]} đạt ${L.filter(y => x.lessons[y.id] != null).length}/${L.length}`}>{L.map(y => <i key={y.id} className={x.lessons[y.id] != null ? 'on' : ''} />)}<b>{L.filter(y => x.lessons[y.id] != null).length}/{L.length}</b></div>)}
            {lv === n && <ul className="lst">{L.map(y => <li key={y.id}><a href={'#bai/' + y.id}>{y.t}</a><span>{A.map((x, i) => x.lessons[y.id] != null && <span key={i} data-u={['meo', 'ca'][i]} className="pt">{WHO[['meo', 'ca'][i]]} {x.lessons[y.id]}%</span>)}</span></li>)}</ul>}</div> })}
          {A.some(x => x.skipped > 0) && <p className="mut">Chấm ở đây gồm cả bài biết từ trước khi vào web. Tiến độ và xếp hạng chỉ tính bài học được.</p>}
        </section>
        <section><h2>Bảy ngày qua</h2>
          <div className="week">{[6, 5, 4, 3, 2, 1, 0].map(i => <div key={i}><span className="cols">{A.map((x, k) => <i key={k} data-u={['meo', 'ca'][k]} style={{ height: `${(100 * (x.days[t - i]?.sec || 0)) / max}%` }} title={hm(x.days[t - i]?.sec || 0)} />)}</span><small>{i ? new Date((t - i) * 864e5).toLocaleDateString('vi-VN', { timeZone: 'UTC', weekday: 'short' }) : 'Nay'}</small></div>)}</div>
          <p className="mut">Cột cao nhất: {hm(max)}. Bên trái là Mèo, bên phải là Cá.</p>
          <h2>Điểm đề luyện thi</h2>
          <table className="tbl"><thead><tr><th>Đề</th><th>Mèo</th><th>Cá</th></tr></thead><tbody>{[1, 2, 3, 4, 5].flatMap(n => { const K = ['1', '2', '3', 'tron'].filter(k => A.some(x => x.papers?.[`${n}-${k}`] != null)); return K.length ? K.map(k => <tr key={n + k}><td><a href={`#thi/${n}/${k}`}>HSK {n}, {k === 'tron' ? 'đề trộn' : 'đề ' + k}</a></td>{A.map((x, i) => <td key={i}>{x.papers?.[`${n}-${k}`] ?? 'chưa làm'}</td>)}</tr>) : [<tr key={n}><td>HSK {n}</td>{A.map((x, i) => <td key={i}>{x.exams[n] ? `${x.exams[n].tot}/${x.exams[n].max}` : 'chưa làm'}</td>)}</tr>] })}</tbody></table>
        </section>
      </div>
    </div>
  )
}
