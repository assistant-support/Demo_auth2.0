// Chấm phát âm bằng Azure (tùy chọn). Nhận WAV 16 kHz một kênh, trả điểm từng âm tiết.
import { whoami } from '@/lib/server/auth'
const KEY = process.env.AZURE_SPEECH_KEY, REG = process.env.AZURE_SPEECH_REGION
export async function POST(req) {
  if (!(await whoami())) return new Response(null, { status: 401 })
  if (!KEY || !REG) return new Response(null, { status: 501 })
  const ref = (new URL(req.url).searchParams.get('t') || '').slice(0, 200)
  const wav = await req.arrayBuffer()
  if (!ref || wav.byteLength < 1000 || wav.byteLength > 1_500_000) return new Response(null, { status: 400 })
  const cfg = Buffer.from(JSON.stringify({ ReferenceText: ref, GradingSystem: 'HundredMark', Granularity: 'Phoneme', Dimension: 'Comprehensive', EnableMiscue: true })).toString('base64')
  const r = await fetch(`https://${REG}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=zh-CN&format=detailed`, { method: 'POST', headers: { 'Ocp-Apim-Subscription-Key': KEY, 'Content-Type': 'audio/wav; codecs=audio/pcm; samplerate=16000', Accept: 'application/json', 'Pronunciation-Assessment': cfg }, body: wav })
  if (!r.ok) return new Response(null, { status: 502 })
  const j = await r.json(), b = j.NBest?.[0]
  if (!b) return Response.json({ error: 'empty' })
  const pa = b.PronunciationAssessment || b
  return Response.json({ text: b.Display || b.Lexical || '', score: Math.round(pa.PronScore ?? pa.AccuracyScore ?? 0), acc: pa.AccuracyScore, flu: pa.FluencyScore, words: (b.Words || []).map(w => ({ w: w.Word, s: Math.round((w.PronunciationAssessment || w).AccuracyScore ?? 0), e: (w.PronunciationAssessment || w).ErrorType || 'None' })) })
}
