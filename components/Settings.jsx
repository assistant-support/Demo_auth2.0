'use client'
import { useEffect, useState } from 'react'
import { D } from '@/lib/data'
import { mean, pitch } from '@/lib/pitch'
import { exportAll, get, importAll, set, sync, syncState, useStore } from '@/lib/state'
import { canSay, env, hex, record, wake, why } from '@/lib/voice'
import { canEar, loadEar } from '@/lib/ear'
import { EarLoad } from './Quiz'
import { WHO } from './ui'
import { VoicePick } from './Practice'

export default function Settings({ u, me, out }) {
  useStore()
  const s = get('s', {}), st = syncState(), [mic, setMic] = useState(''), [msg, setMsg] = useState(''), [dl, setDl] = useState(null), [ins, setIns] = useState(null), [ld, setLd] = useState(0)
  useEffect(() => { const f = e => { e.preventDefault(); setIns(e) }; addEventListener('beforeinstallprompt', f); if (window._ins) setIns(window._ins); return () => removeEventListener('beforeinstallprompt', f) }, [])
  const test = async () => { wake(); setMic('Nói thử một câu…'); const r = await record({ ms: 2500 }), p = r.pcm ? pitch(r.pcm, r.sr) : []; setMic(r.err ? why(r) : p.length > 10 ? `Tốt, giọng bạn quanh ${Math.round(100 * 2 ** (mean(p.map(x => x.s)) / 12))} Hz.` : 'Có micro nhưng chưa nghe thấy giọng.') }
  const grab = async () => { const c = await caches.open('mc-media'), L = D.list.filter(x => x.l <= (dl?.lv || 5)); let n = 0; setDl({ n: 0, t: L.length }); for (let i = 0; i < L.length; i += 12) { await Promise.all(L.slice(i, i + 12).map(async x => { const url = `/audio/${hex(x.w)}.mp3`; if (!(await c.match(url))) await c.add(url).catch(() => {}); n++ })); setDl({ n, t: L.length }) } }
  const save = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([exportAll()], { type: 'application/json' })); a.download = `tien-do-${u}.json`; a.click() }
  const load = async e => { try { setMsg(`Đã nhập ${importAll(JSON.parse(await e.target.files[0].text()))} mục.`) } catch { setMsg('File này không đúng định dạng.') } }
  return (
    <div className="in"><h1>Cài đặt</h1><div className="two">
      <section>
        <h2>Tài khoản {WHO[u]}</h2>
        <p>{st.waiting ? `${st.waiting} thay đổi đang chờ lưu.` : 'Mọi thay đổi đã lưu.'} {me.db === 'mongo' ? 'Dữ liệu nằm trên MongoDB.' : me.db === 'file' ? `Dữ liệu nằm trong file data/${u}.json.` : ''}</p>
        <div className="row"><button className="b" onClick={() => sync()}>Lưu ngay</button><button className="b" onClick={out}>Đổi tài khoản</button></div>
        <h2>Trình độ</h2><div className="row"><a className="b" href="#kiem-tra">Kiểm tra lại trình độ</a><a className="b" href="#lo-trinh">Xem lộ trình</a></div>
        <h2>Bắt đầu từ bài</h2><p>Chỉ đổi khi muốn tự chọn bài mới kế tiếp, khác với lộ trình.</p>
        <select aria-label="Bài bắt đầu" value={s.from || 'h1-1'} onChange={e => set('s', { ...s, from: e.target.value })}>{D.index.map(x => <option key={x.id} value={x.id}>HSK {x.lv}, bài {x.id.split('-')[1]}: {x.t}</option>)}</select>
        <h2>Giọng đọc và micro</h2><VoicePick />
        <p>Chấm phát âm: <b className={canSay() ? 'ok' : 'bad'}>{canEar() ? 'chạy trên máy' + (env.azure ? ', kèm Azure' : '') : canSay() ? 'dùng trình duyệt' : 'trình duyệt này không có'}</b></p>
        {canEar() && <p><button className="b" disabled={ld} onClick={() => { setLd(1); loadEar().then(() => { localStorage.setItem('mc:ear', '1'); setLd(2) }, () => setLd(0)) }}>{ld === 1 ? <EarLoad /> : ld === 2 ? 'Bộ chấm đã sẵn sàng' : 'Tải sẵn bộ chấm phát âm'}</button></p>}
        <div className="row"><button className="b" onClick={test}>Thử micro</button><span role="status">{mic}</span></div>
      </section>
      <section>
        <h2>Cài lên điện thoại</h2>
        {ins ? <button className="b p" onClick={() => ins.prompt()}>Cài app Mèo và Cá</button> : <p>Android: mở bằng Chrome, bấm menu ba chấm, chọn Thêm vào màn hình chính. iPhone: mở bằng Safari, bấm Chia sẻ, chọn Thêm vào MH chính.</p>}
        <h2>Học khi mất mạng</h2><p>Bài học đã nằm sẵn trong máy sau lần mở đầu. Tải thêm âm thanh 3.557 từ, khoảng 17 MB. Chấm giọng nói vẫn cần mạng.</p>
        <button className="b" disabled={dl && dl.n < dl.t} onClick={grab}>{dl ? (dl.n < dl.t ? `Đang tải ${dl.n}/${dl.t}` : 'Đã tải xong') : 'Tải âm thanh về máy'}</button>
        <h2>Sao lưu</h2><div className="row"><button className="b" onClick={save}>Lưu ra file</button><label className="b">Nhập từ file<input type="file" accept=".json" hidden onChange={load} /></label></div><p role="status">{msg}</p><p className="mut">Nhập được cả file tiến độ của bản web trước.</p>
        <h2>Nguồn dữ liệu</h2><p className="mut">Từ, chữ và chủ đề theo 《HSK 考试大纲》 2025 (ofou/hsk). Nghĩa Việt và âm thanh từ: krmanik/HSK-3.0 (CC BY-SA 4.0). Nghĩa bổ sung: CVDICT (CC BY-SA 4.0). Câu ví dụ thêm: Tatoeba (CC BY). Nét chữ: Hanzi Writer, Make Me a Hanzi. Font: LXGW WenKai, Nunito (OFL). Bài khóa do Claude soạn, không phải giáo trình chính thức.</p>
      </section>
    </div></div>
  )
}
