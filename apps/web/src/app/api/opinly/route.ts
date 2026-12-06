import { revalidatePath, revalidateTag } from 'next/cache'
import type { OpinlyWebhookEvent } from '@opinly/backend'
import { authorPath, categoryPath, postPath, tagPath } from '@opinly/shared'
import { Webhook } from 'svix'
import { OPINLY_TAG, journalPath, opinlyConfig } from '@/lib/opinly'

/**
 * Opinly calls this when journal content changes (the `content.routes-changed` event), so a new or
 * edited post is live straight away instead of at the next timed refresh.
 *
 * Two caches hold Opinly content: the data cache (the API responses, all tagged `opinly`) and the
 * rendered pages. Both are cleared. Clearing only the pages would re-render them from stale data.
 */
export async function POST(request: Request) {
  const secret = process.env.OPINLY_WEBHOOK_SIGNING_SECRET
  if (!secret) return new Response('Webhook secret not set', { status: 503 })

  const id = request.headers.get('svix-id')
  const timestamp = request.headers.get('svix-timestamp')
  const signature = request.headers.get('svix-signature')
  if (!id || !timestamp || !signature) return new Response('Invalid request', { status: 400 })

  // svix 2 only checks the signature (it throws on a bad one), so the body is parsed here.
  const body = await request.text()
  let event: OpinlyWebhookEvent
  try {
    new Webhook(secret).verify(body, {
      'svix-id': id,
      'svix-timestamp': timestamp,
      'svix-signature': signature,
    })
    event = JSON.parse(body) as OpinlyWebhookEvent
  } catch {
    return new Response('Error verifying webhook', { status: 400 })
  }

  if (event.type !== 'content.routes-changed') return new Response('ok')

  // `{ expire: 0 }` drops the cached responses now. A named profile would keep serving them.
  revalidateTag(OPINLY_TAG, { expire: 0 })

  for (const route of event.data.changed) {
    switch (route.type) {
      case 'post':
        revalidatePath(postPath(opinlyConfig, route))
        break
      case 'category':
        revalidatePath(categoryPath(opinlyConfig, route.slug))
        break
      case 'author':
        revalidatePath(authorPath(opinlyConfig, route.slug))
        break
      case 'tag':
        revalidatePath(tagPath(opinlyConfig, route.slug))
        break
      case 'home':
        // A post was added, removed or moved. The lists, the previous/next links on every article
        // and the files that index the journal all change, so refresh the whole section.
        revalidatePath(`/(frontend)${journalPath}/[[...slug]]`, 'page')
        revalidatePath('/sitemap.xml')
        revalidatePath('/llms.txt')
        revalidatePath('/llms-full.txt')
        break
    }
  }

  return new Response('ok')
}
