import type { Metadata, ResolvingMetadata } from 'next'
import { notFound } from 'next/navigation'
import { generateOpinlyMetadata } from '@opinly/next'
import type { SeoResolved } from '@opinly/shared'
import { CmsArticle, OpinlyArticle } from '@/components/journal/Article'
import { JournalArchive, JournalIndex } from '@/components/journal/JournalList'
import { plainHeading } from '@/components/ui'
import { getJournalPage, getSite } from '@/lib/data'
import { getJournalParams, getJournalRoute, pagePath, type JournalRoute } from '@/lib/journal'
import { journalPath, opinlyConfig } from '@/lib/opinly'
import { absoluteUrl, pageMetadata } from '@/lib/seo'
import { topicName } from '@/lib/utils'

/**
 * Every page under /journal: the index, a post, and the topic, tag and author archives, each with
 * `page/n` for page two onwards. Posts come from Opinly and from the `posts` collection; see
 * lib/journal.ts for how a URL is matched.
 */

type Props = { params: Promise<{ slug?: string[] }> }

const load = async (params: Props['params']) =>
  getJournalRoute(((await params).slug ?? []).join('/'))

export async function generateStaticParams() {
  return (await getJournalParams()).map((slug) => ({ slug }))
}

type Archive = Extract<JournalRoute, { type: 'archive' }>

const archiveTitle = (r: Archive) => (r.kind === 'author' ? `Articles by ${r.name}` : `${r.name} articles`)

const archiveSeo = (r: Archive): SeoResolved =>
  r.kind === 'author'
    ? { type: 'author', data: { name: r.name, slug: r.slug, bio: r.description } }
    : { type: r.kind, data: { name: r.name, slug: r.slug, description: r.description } }

const numbered = (title: string, page: number) => (page > 1 ? `${title}, page ${page}` : title)

/**
 * Opinly's metadata, finished the way the rest of the site's is: the site name and locale on the
 * share card, and the generated card image when the post has no image of its own.
 */
async function withSiteDefaults(
  meta: Metadata,
  card: { title: string; eyebrow: string; published?: string; modified?: string },
): Promise<Metadata> {
  const site = await getSite()
  const title = typeof meta.title === 'string' ? meta.title : card.title
  const fullTitle = `${title} | ${site.name}`
  const generated = {
    url: absoluteUrl(`/og?${new URLSearchParams({ title: card.title, eyebrow: card.eyebrow })}`),
    width: 1200,
    height: 630,
    alt: card.title,
  }
  const images = meta.openGraph?.images ?? [generated]
  return {
    ...meta,
    openGraph: {
      ...meta.openGraph,
      title: fullTitle,
      siteName: site.name,
      locale: 'en_AU',
      images,
      ...(card.published ? { publishedTime: card.published, modifiedTime: card.modified } : {}),
    },
    twitter: { ...meta.twitter, card: 'summary_large_image', title: fullTitle, images },
  }
}

export async function generateMetadata(
  { params }: Props,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const route = await load(params)
  switch (route.type) {
    case 'index': {
      const page = await getJournalPage()
      const seo = page.seo?.title ? { ...page.seo, title: numbered(page.seo.title, route.page) } : page.seo
      return pageMetadata({
        path: pagePath(route.basePath, route.page),
        seo,
        title: numbered('Journal', route.page),
        heading: plainHeading(page.heading),
        eyebrow: page.eyebrow,
        description: page.intro,
      })
    }
    case 'cms-post': {
      const { post } = route
      return pageMetadata({
        path: `${journalPath}/${post.slug}`,
        seo: post.seo,
        title: post.title,
        eyebrow: topicName(post) ?? 'Journal',
        description: post.excerpt,
        type: 'article',
        publishedTime: post.publishedAt,
        modifiedTime: post.updatedAt,
      })
    }
    case 'opinly-post': {
      const { post } = route
      const meta = await generateOpinlyMetadata({ type: 'post', data: post }, parent)
      return withSiteDefaults(meta, {
        title: post.title,
        eyebrow: post.category?.name ?? 'Journal',
        published: post.firstPublishedAt,
        modified: post.modifiedAt,
      })
    }
    case 'archive': {
      const meta = await generateOpinlyMetadata(archiveSeo(route), parent)
      const title = numbered(archiveTitle(route), route.page)
      const description =
        route.description || `${archiveTitle(route)} from the ${opinlyConfig.siteName} journal.`
      const url = absoluteUrl(pagePath(route.basePath, route.page))
      return withSiteDefaults(
        {
          ...meta,
          title,
          description,
          alternates: { ...meta.alternates, canonical: url },
          openGraph: { ...meta.openGraph, description, url },
          twitter: { ...meta.twitter, description },
        },
        { title: route.name, eyebrow: 'Journal' },
      )
    }
    default:
      return {}
  }
}

export default async function JournalPage({ params }: Props) {
  const route = await load(params)
  switch (route.type) {
    case 'index':
      return <JournalIndex route={route} />
    case 'archive':
      return <JournalArchive route={route} />
    case 'cms-post':
      return <CmsArticle post={route.post} />
    case 'opinly-post':
      return <OpinlyArticle post={route.post} />
    default:
      notFound()
  }
}
