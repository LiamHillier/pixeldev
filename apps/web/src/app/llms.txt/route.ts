import { buildLlmsTxt } from '@/lib/llms'

// The image is built without the Opinly key, so the copy made at build lists only the posts written
// in the admin. A short refresh gets the Opinly pages in within a minute of a deploy.
export const revalidate = 60

export async function GET() {
  return new Response(await buildLlmsTxt(), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
