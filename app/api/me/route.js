import { configured, openMode, whoami } from '@/lib/server/auth'
import { kind } from '@/lib/server/store'
export const dynamic = 'force-dynamic'
export async function GET() {
  return Response.json({ u: await whoami(), open: openMode(), ready: configured(), db: kind, azure: !!(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION) })
}
