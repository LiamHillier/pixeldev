import { cache } from 'react'
import {
  createOpinlyClient,
  type AuthorPage,
  type CategorySummary,
  type ContentRoute,
  type FullPost,
  type OpinlyClient,
  type Post as OpinlyPost,
  type TagSummary,
} from '@opinly/backend'
import { opinlyConfig as sdkConfig } from '@opinly/next'
import type { OpinlyConfig } from '@opinly/shared'

/** Every cached Opinly response carries this tag, so the webhook can drop them all at once. */
export const OPINLY_TAG = 'opinly'

/** Where the journal lives and where its images resolve. Set by `withOpinlyConfig` in next.config.ts. */
export const opinlyConfig: OpinlyConfig = {
  imagesPrefix: sdkConfig.imagesPrefix,
  siteUrl: sdkConfig.siteUrl,
  blogPrefix: sdkConfig.blogPrefix,
  siteName: sdkConfig.siteName,
  categoryPrefix: sdkConfig.categoryPrefix,
  authorPrefix: sdkConfig.authorPrefix,
  tagPrefix: sdkConfig.tagPrefix,
}

/** The CDN address of this site's Opinly images, for the image optimiser. Set in next.config.ts. */
export const opinlyCdn = process.env.OPINLY_CDN_BASE || opinlyConfig.imagesPrefix

export const journalPath = opinlyConfig.blogPrefix || '/journal'
export const categoryPrefix = opinlyConfig.categoryPrefix ?? 'category'
export const authorPrefix = opinlyConfig.authorPrefix ?? 'authors'
export const tagPrefix = opinlyConfig.tagPrefix ?? 'tag'

/** Without a key (local dev, or an image build with no secret) the journal shows CMS posts only. */
export const opinlyEnabled = () => Boolean(process.env.OPINLY_API_KEY)

/** Visits and leads are reported from the live build only, so local testing isn't counted. */
export const opinlyTracking = () => process.env.NODE_ENV === 'production' && opinlyEnabled()

// Content reads go in the data cache until the webhook drops the tag. The hourly refresh is the
// fallback for a webhook that never arrives. Events are never cached.
const opinlyFetch: typeof fetch = (input, init) => {
  const method = init?.method ?? (input instanceof Request ? input.method : 'GET')
  if (method.toUpperCase() !== 'GET') return fetch(input, { ...init, cache: 'no-store' })
  return fetch(input, {
    ...init,
    cache: 'force-cache',
    next: { revalidate: 3600, tags: [OPINLY_TAG] },
  })
}

let client: OpinlyClient | undefined

/** The Opinly client. It throws without `OPINLY_API_KEY`, so check `opinlyEnabled()` first. */
export function opinly(): OpinlyClient {
  client ??= createOpinlyClient({
    url: process.env.OPINLY_API_URL || undefined,
    fetch: opinlyFetch,
    // Tells Opinly where the journal lives, so it can match posts to their search and traffic
    // figures. The client is meant to pick this up from the environment on its own, but the values
    // `withOpinlyConfig` sets are compiled into the code rather than present at runtime.
    site: { siteUrl: opinlyConfig.siteUrl, blogPrefix: opinlyConfig.blogPrefix },
  })
  return client
}

/** Lists fall back to empty if Opinly can't be reached, so the rest of the site still renders. */
async function orEmpty<T>(what: string, load: () => Promise<T[]>): Promise<T[]> {
  if (!opinlyEnabled()) return []
  try {
    return await load()
  } catch (err) {
    console.error(`opinly: ${what} failed`, err)
    return []
  }
}

/** Every published Opinly post, newest first. */
export const getOpinlyPosts = cache(() =>
  orEmpty('posts', async () => {
    const all: OpinlyPost[] = []
    let cursor: string | undefined
    do {
      const page = await opinly().posts({ limit: 100, cursor })
      all.push(...page.data)
      cursor = page.has_more ? (page.next_cursor ?? undefined) : undefined
    } while (cursor)
    return all
  }),
)

export const getOpinlyCategories = cache(() =>
  orEmpty<CategorySummary>('categories', () => opinly().categories()),
)

export const getOpinlyTags = cache(() => orEmpty<TagSummary>('tags', () => opinly().tags()))

export const getOpinlyRoutes = cache(() => orEmpty<ContentRoute>('routes', () => opinly().routes()))

/** One post by slug, or null. Errors are thrown so a failed fetch is never cached as a 404. */
export const getOpinlyPost = cache(async (slug: string): Promise<FullPost | null> => {
  if (!opinlyEnabled()) return null
  return opinly().post(slug)
})

type OpinlyAuthor = Extract<AuthorPage, { type: 'author' }>['data']

export const getOpinlyAuthor = cache(async (slug: string): Promise<OpinlyAuthor | null> => {
  if (!opinlyEnabled()) return null
  try {
    const page = await opinly().author(slug)
    return page.type === 'author' ? page.data : null
  } catch (err) {
    // An unknown author is a 404 from the API, which the client throws. Anything else is a real error.
    if (err instanceof Error && err.message.includes('status 404')) return null
    throw err
  }
})

export type { FullPost, OpinlyAuthor, OpinlyPost }
