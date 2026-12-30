'use client'
import { useState } from 'react'
import { me, set, today, useStore } from '@/lib/state'
import { exams, quick, route } from '@/lib/level'
import { HSK } from '@/lib/hsk'
import { Bar, WHO } from './ui'
import { Pro } from './Level'

const iso = d => new Date(d * 864e5).toISOString().slice(0, 10), num = s => Math.floor(Date.parse(s) / 864e5)
export function Goal() {
  useStore()
  const r = route(); if (!r) return null
  const { goal } = r, min = +r.P.start[1], hard = r.wday > 25
  return (
    <div className="goal"><h3>Mục tiêu</h3>
      <div className="row"><label className="fld">Cấp<select value={goal.lv} onChange={e => set('mt', { ...goal, lv: +e.target.value })}>{[1, 2, 3, 4, 5].filter(n => n >= min).map(n => <option key={n} value={n}>HSK {n}</option>)}</select></label><label className="fld">Xong trước ngày<input type="date" value={iso(goal.day)} min={iso(today() + 7)} onChange={e => e.target.value && set('mt', { ...goal, day: num(e.target.value) })} /></label></div>
      <p>Còn <b>{r.todo} bài</b> trong {r.days} ngày: khoảng <b>{r.week} bài một tuần</b>, <b>{r.wday} từ mới một ngày</b>.{hard && ' Nhịp này khá nặng, nên lùi ngày hoặc hạ một cấp.'}</p></div>
  )
}
export default function Route() {
  useStore()
  const r = route(), [open, setOpen] = useState(0)
  if (!r) return <div className="in"><h1>Lộ trình</h1><p>Làm bài kiểm tra trình độ trước, web sẽ lập lộ trình riêng cho bạn.</p><a className="b p big-b" href="#kiem-tra">Kiểm tra trình độ</a></div>
  const { P, base, left, stage, next } = r, age = today() - P.day, li = x => <li key={x.id} className={x.ok ? 'on' : ''}><a href={'#bai/' + x.id + (!x.ok && (base.includes(x) || quick(x.id)) ? '/kt' : '')}><i>{x.ok ? '✓' : ''}</i><span>{x.t} <span className="hz">{x.zh}</span>{!x.ok && quick(x.id) && <small className="mut">Biết phần lớn, làm thẳng bài Kiểm tra</small>}</span></a></li>
  return (
    <div className="in">
      <h1>Lộ trình của {WHO[me()]}</h1>
      <p>Kiểm tra ngày {new Date(P.day * 864e5).toLocaleDateString('vi-VN', { timeZone: 'UTC' })}: {P.lv ? `vững HSK ${P.lv}` : 'mới bắt đầu'}{P.near != null ? `, biết ${P.near}% HSK ${P.lv + 1}` : ''}. <a href="#kiem-tra">Kiểm tra lại</a>{age >= 30 && ', đã hơn một tháng rồi.'}</p>
      <div className="two"><ol className="road">
        {r.low.length > 0 && <li className={left.length ? 'now' : 'done'}><h2>Ôn gốc HSK {r.low.join(' và ')}</h2>
          {base.length > 0 && <><p>{left.length ? `Còn ${left.length} bài bị hổng. Mở bài, làm phần Kiểm tra; đạt 80% là xong, chưa đạt thì học lại phần còn yếu.` : 'Đã vá xong các bài bị hổng.'}</p><Bar v={(100 * (base.length - left.length)) / base.length} /><ul className="todo">{base.map(li)}</ul></>}
          <p>Mỗi ngày làm thêm một lượt ôn gốc để từ cũ không rơi mất.</p><a className="b" href="#noi/hoc/goc">Ôn gốc hôm nay</a></li>}
        {stage.map((s, i) => { const E = exams(s.lv), done = !s.left.length, now = !left.length && next && s.left.includes(next); return (
          <li key={s.lv} className={done ? 'done' : now || (!r.low.length && i === 0) ? 'now' : ''}><h2>HSK {s.lv}</h2><p>{done ? 'Đã học hết bài.' : `Còn ${s.left.length} bài, ${s.words} từ.`} {E ? `Đề luyện thi cao nhất ${E.tot}/${E.max}.` : ''}</p><Bar v={(100 * (s.L.length - s.left.length)) / Math.max(1, s.L.length)} />
            {s.left[0] && <p><a className={'b' + (now ? ' p' : '')} href={'#bai/' + s.left[0].id + (quick(s.left[0].id) ? '/kt' : '')}>Bài {s.left[0].id.split('-')[1]}: {s.left[0].t}</a></p>}
            <button className="lk" aria-expanded={open === s.lv} onClick={() => setOpen(open === s.lv ? 0 : s.lv)}>{open === s.lv ? 'Ẩn' : 'Xem'} {s.L.length} bài</button>{open === s.lv && <ul className="todo">{s.L.map(li)}</ul>}
            <p className="mut">Chốt cấp: làm đề HSK {s.lv} đạt từ {HSK[s.lv].pass}/{HSK[s.lv].max}. <a href={'#thi/' + s.lv}>Mở đề</a></p></li>) })}
      </ol>
      <aside><Goal /><h3>Phát âm</h3><Pro p={P.pro} /><p><a href="#noi/noi/am">Luyện phát âm</a></p></aside></div>
    </div>
  )
}
