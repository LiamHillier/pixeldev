import { cache } from 'react'
import { authorPath, categoryPath, postPath, tagPath } from '@opinly/shared'
import { getPost, getPosts } from './data'
import {
  authorPrefix,
  categoryPrefix,
  getOpinlyAuthor,
  getOpinlyCategories,
  getOpinlyPost,
  getOpinlyPosts,
  getOpinlyTags,
  journalPath,
  opinlyConfig,
  tagPrefix,
  type FullPost,
  type OpinlyPost,
} from './opinly'
import { doc } from './utils'
import type { Post, Topic as TopicDoc } from '@/payload-types'

/**
 * The journal has two sources. Opinly publishes most of it; posts written in the admin (the `posts`
 * collection) keep their URLs and sit in the same lists. Everything here works on `Entry`, the
 * shape both are reduced to for lists, archives and previous/next links.
 */

/** Rows per page on the index and the archives. */
export const PAGE_SIZE = 12

export type Topic = { name: string; slug: string; href: string }

export type Entry = {
  slug: string
  href: string
  title: string
  excerpt: string
  publishedAt: string | null
  updatedAt: string | null
  /** A CMS topic or an Opinly category. Both are listed at /journal/category/<slug>. */
  topic: Topic | null
  authorSlug: string | null
  tagSlugs: string[]
  /** Pinned at the top of the index. Only CMS posts can be. */
  featured: boolean
  /** Set for posts written in the admin. */
  doc: Post | null
  /** Cover image of an Opinly post. */
  image: { fileKey: string; alt: string } | null
}

const topicOf = (name: string, slug: string): Topic => ({
  name,
  slug,
  href: categoryPath(opinlyConfig, slug),
})

function fromDoc(post: Post): Entry {
  const topic = doc<TopicDoc>(post.topic)
  return {
    slug: post.slug ?? '',
    href: `${journalPath}/${post.slug}`,
    title: post.title,
    excerpt: post.excerpt,
    publishedAt: post.publishedAt ?? post.createdAt,
    updatedAt: post.updatedAt,
    topic: topic?.slug ? topicOf(topic.name, topic.slug) : null,
    authorSlug: null,
    tagSlugs: [],
    featured: Boolean(post.featured),
    doc: post,
    image: null,
  }
}

function fromOpinly(post: OpinlyPost): Entry {
  return {
    slug: post.slug,
    href: postPath(opinlyConfig, post),
    title: post.title,
    excerpt: post.description,
    publishedAt: post.firstPublishedAt,
    updatedAt: post.lastPublishedAt,
    topic: post.category ? topicOf(post.category.name, post.category.slug) : null,
    authorSlug: post.author?.slug ?? null,
    tagSlugs: post.tags.map((t) => t.slug),
    featured: false,
    doc: null,
    image: post.image?.fileKey
      ? { fileKey: post.image.fileKey, alt: post.image.alt || post.title }
      : null,
  }
}

/** Every published post from both sources, newest first. A CMS post wins a slug clash. */
export const getEntries = cache(async (): Promise<Entry[]> => {
  const [docs, opinlyPosts] = await Promise.all([getPosts(), getOpinlyPosts()])
  const own = docs.filter((p) => p.slug).map(fromDoc)
  const taken = new Set(own.map((e) => e.slug))
  return [...own, ...opinlyPosts.filter((p) => !taken.has(p.slug)).map(fromOpinly)].sort((a, b) =>
    (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''),
  )
})

/** Topics that have at least one post, by name. */
export const getJournalTopics = cache(async (): Promise<Topic[]> => {
  const bySlug = new Map<string, Topic>()
  for (const e of await getEntries()) if (e.topic) bySlug.set(e.topic.slug, e.topic)
  return [...bySlug.values()].sort((a, b) => a.name.localeCompare(b.name))
})

type Paged = { entries: Entry[]; page: number; pages: number; basePath: string }

export type JournalRoute =
  | ({ type: 'index'; featured: Entry | null } & Paged)
  | ({
      type: 'archive'
      kind: 'category' | 'tag' | 'author'
      slug: string
      name: string
      description: string | null
    } & Paged)
  | { type: 'cms-post'; post: Post }
  | { type: 'opinly-post'; post: FullPost }
  | { type: 'not-found' }

const notFound = { type: 'not-found' } as const

function paginate(all: Entry[], page: number, basePath: string): Paged | null {
  const pages = Math.max(1, Math.ceil(all.length / PAGE_SIZE))
  if (page > pages) return null
  return { entries: all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), page, pages, basePath }
}

/** `/journal/page/2` and `/journal/category/hosting/page/2`: page 2 and up carry a `page/n` tail. */
function splitPage(slug: string[]): { rest: string[]; page: number } | null {
  const at = slug.length - 2
  if (at < 0 || slug[at] !== 'page') return { rest: slug, page: 1 }
  if (!/^[1-9]\d*$/.test(slug[at + 1]) || Number(slug[at + 1]) < 2) return null
  return { rest: slug.slice(0, at), page: Number(slug[at + 1]) }
}

/** The path of page `n` of a list. Page 1 is the list's own path. */
export const pagePath = (basePath: string, n: number) => (n > 1 ? `${basePath}/page/${n}` : basePath)

async function resolve(slug: string[]): Promise<JournalRoute> {
  // A single segment is always a post, even one called "page".
  if (slug.length === 1 && ![categoryPrefix, authorPrefix, tagPrefix].includes(slug[0])) {
    const own = await getPost(slug[0])
    if (own) return { type: 'cms-post', post: own }
    const post = await getOpinlyPost(slug[0])
    return post ? { type: 'opinly-post', post } : notFound
  }

  const split = splitPage(slug)
  if (!split) return notFound
  const { rest, page } = split
  const entries = await getEntries()

  if (rest.length === 0) {
    const featured = entries.find((e) => e.featured) ?? null
    const paged = paginate(featured ? entries.filter((e) => e !== featured) : entries, page, journalPath)
    return paged ? { type: 'index', featured: page === 1 ? featured : null, ...paged } : notFound
  }

  if (rest.length !== 2) return notFound
  const [prefix, key] = rest

  if (prefix === categoryPrefix) {
    const list = entries.filter((e) => e.topic?.slug === key)
    const category = (await getOpinlyCategories()).find((c) => c.slug === key)
    const name = category?.title ?? list[0]?.topic?.name
    const paged = paginate(list, page, categoryPath(opinlyConfig, key))
    if (!name || !paged) return notFound
    const description = category?.description || null
    return { type: 'archive', kind: 'category', slug: key, name, description, ...paged }
  }

  if (prefix === tagPrefix) {
    const tag = (await getOpinlyTags()).find((t) => t.slug === key)
    const paged = paginate(
      entries.filter((e) => e.tagSlugs.includes(key)),
      page,
      tagPath(opinlyConfig, key),
    )
    if (!tag || !paged) return notFound
    return { type: 'archive', kind: 'tag', slug: key, name: tag.name, description: tag.description, ...paged }
  }

  if (prefix === authorPrefix) {
    const author = await getOpinlyAuthor(key)
    const paged = paginate(
      entries.filter((e) => e.authorSlug === key),
      page,
      authorPath(opinlyConfig, key),
    )
    if (!author || !paged) return notFound
    return { type: 'archive', kind: 'author', slug: key, name: author.name, description: author.bio, ...paged }
  }

  return notFound
}

/** What a /journal URL shows. Cached per request, so the page and its metadata resolve it once. */
export const getJournalRoute = cache((path: string) => resolve(path ? path.split('/') : []))

/** The posts either side of `slug` in date order. */
export async function getNeighbours(slug: string): Promise<{ older?: Entry; newer?: Entry }> {
  const entries = await getEntries()
  const at = entries.findIndex((e) => e.slug === slug)
  if (at < 0) return {}
  return { older: entries[at + 1], newer: at > 0 ? entries[at - 1] : undefined }
}

/** Every journal path worth building ahead of time, as catch-all segments. */
export async function getJournalParams(): Promise<string[][]> {
  const entries = await getEntries()
  const tail = (path: string) => path.slice(journalPath.length + 1).split('/').filter(Boolean)
  // The pinned post sits above the index rows, so it doesn't count towards its pages.
  const pinned = entries.some((e) => e.featured) ? 1 : 0
  const lists = new Map<string, number>([[journalPath, entries.length - pinned]])
  const count = (path: string) => lists.set(path, (lists.get(path) ?? 0) + 1)
  for (const e of entries) {
    if (e.topic) count(e.topic.href)
    if (e.authorSlug) count(authorPath(opinlyConfig, e.authorSlug))
    for (const t of e.tagSlugs) count(tagPath(opinlyConfig, t))
  }
  const out = entries.map((e) => [e.slug])
  for (const [path, total] of lists) {
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
    for (let n = 1; n <= pages; n++) out.push(tail(pagePath(path, n)))
  }
  return out
}
