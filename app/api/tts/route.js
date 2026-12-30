// Giọng đọc Azure (tùy chọn): giọng chuẩn và giọng vùng miền. ?list=1 trả danh sách giọng tiếng Trung.
import { whoami } from '@/lib/server/auth'
const KEY = process.env.AZURE_SPEECH_KEY, REG = process.env.AZURE_SPEECH_REGION
const esc = s => s.replace(/[<>&'"]/g, c => `&#${c.charCodeAt(0)};`)
let list
export async function GET(req) {
  if (!(await whoami())) return new Response(null, { status: 401 })
  if (!KEY || !REG) return new Response(null, { status: 501 })
  const q = new URL(req.url).searchParams
  if (q.get('list')) {
    if (!list) {
      const r = await fetch(`https://${REG}.tts.speech.microsoft.com/cognitiveservices/voices/list`, { headers: { 'Ocp-Apim-Subscription-Key': KEY } })
      if (!r.ok) return new Response(null, { status: 502 })
      list = (await r.json()).filter(v => /^zh-(CN|TW)/.test(v.Locale) && v.VoiceType === 'Neural' && !/Multilingual|Dialects/.test(v.ShortName)).map(v => ({ n: v.ShortName, l: v.Locale, g: v.Gender, t: v.LocalName }))
    }
    return Response.json(list, { headers: { 'Cache-Control': 'private, max-age=86400' } })
  }
  const t = (q.get('t') || '').slice(0, 300), v = q.get('v') || 'zh-CN-XiaoxiaoNeural', r = Math.min(1.5, Math.max(0.4, +q.get('r') || 1))
  if (!t || !/^zh-[A-Za-z-]+Neural$/.test(v)) return new Response(null, { status: 400 })
  const ssml = `<speak version="1.0" xml:lang="zh-CN"><voice name="${v}"><prosody rate="${Math.round((r - 1) * 100)}%">${esc(t)}</prosody></voice></speak>`
  const a = await fetch(`https://${REG}.tts.speech.microsoft.com/cognitiveservices/v1`, { method: 'POST', headers: { 'Ocp-Apim-Subscription-Key': KEY, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'meo-ca' }, body: ssml })
  if (!a.ok) return new Response(null, { status: 502 })
  return new Response(a.body, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'private, max-age=31536000, immutable' } })
}
