import type { MetadataRoute } from 'next'
import { buildSitemapEntries } from '@opinly/shared'
import { getPosts, getServices, getWork } from '@/lib/data'
import { getEntries } from '@/lib/journal'
import { getOpinlyRoutes, journalPath, opinlyConfig } from '@/lib/opinly'
import { absoluteUrl } from '@/lib/seo'

// The image is built without the Opinly key, so the copy made at build lists only the posts written
// in the admin. A short refresh gets the Opinly pages in within a minute of a deploy.
export const revalidate = 60

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [services, work, posts, entries, routes] = await Promise.all([
    getServices(),
    getWork(),
    getPosts(),
    getEntries(),
    getOpinlyRoutes(),
  ])
  const page = (
    path: string,
    priority: number,
    lastModified?: string | null,
  ): MetadataRoute.Sitemap[number] => ({
    url: absoluteUrl(path),
    lastModified: lastModified ? new Date(lastModified) : undefined,
    priority,
  })
  const latestPost = entries.map((e) => e.updatedAt ?? '').sort().at(-1)
  // Opinly's posts and its topic, tag and author archives. The index is listed below, and a post
  // written in the admin wins a slug clash, so both are left out here.
  const own = new Set(posts.map((p) => p.slug))
  const opinly = buildSitemapEntries(
    routes.filter((r) => r.type !== 'home' && !(r.type === 'post' && own.has(r.slug))),
    opinlyConfig,
  )

  return [
    page('/', 1),
    page('/services', 0.9),
    ...services
      .filter((s) => !s.seo?.noIndex)
      .map((s) => page(`/services/${s.slug}`, 0.9, s.updatedAt)),
    page('/work', 0.7),
    ...work
      .filter((w) => w.caseStudy?.enabled && !w.seo?.noIndex)
      .map((w) => page(`/work/${w.slug}`, 0.7, w.updatedAt)),
    page('/about', 0.6),
    page('/contact', 0.8),
    page(journalPath, 0.6, latestPost),
    ...posts
      .filter((p) => !p.seo?.noIndex)
      .map((p) => page(`${journalPath}/${p.slug}`, 0.5, p.updatedAt)),
    ...opinly.map((e) => ({ url: e.url, lastModified: new Date(e.lastModified), priority: 0.5 })),
    page('/privacy', 0.2),
    page('/terms', 0.2),
  ]
}
