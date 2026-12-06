import type { ReactNode } from 'react'
import Link from 'next/link'
import { buildBlogPostingJsonLd, buildFaqJsonLd } from '@opinly/next'
import {
  calculateReadingTime,
  categoryPath,
  extractHeadings as opinlyHeadings,
  tagPath,
} from '@opinly/shared'
import { ImageBox } from '@/components/Figure'
import { JsonLd } from '@/components/JsonLd'
import { RichText } from '@/components/RichText'
import { Marquee, TwoTone } from '@/components/ui'
import { OpinlyBody, OpinlyImage } from '@/components/journal/OpinlyBody'
import { PostVisual, hasDrawnVisual } from '@/components/journal/PostVisual'
import { getAboutPage, getJournalPage, getSite } from '@/lib/data'
import { getNeighbours, type Entry } from '@/lib/journal'
import { extractHeadings } from '@/lib/lexical'
import { journalPath, opinlyConfig, type FullPost } from '@/lib/opinly'
import { absoluteUrl, breadcrumbJsonLd, ids } from '@/lib/seo'
import { doc, formatDate, media } from '@/lib/utils'
import type { Post, Service, Topic } from '@/payload-types'

const cardTitle = 'text-[24px] lg:text-[26px] leading-[1.12] tracking-[-0.03em]'

type Shared = {
  slug: string
  title: string
  excerpt: string
  /** Shown after "Journal /" in the breadcrumb. */
  topic: { name: string; href?: string } | null
  /** Author, date and reading time, joined into one line. */
  byline: (string | null | undefined)[]
  visual?: ReactNode
  body: ReactNode
  /** The box under the article. `linkLabel` is the link to /about; it defaults to the founder's. */
  author?: { name: string; bio?: string | null; photo?: ReactNode; linkLabel?: string }
  headings: { id: string; text: string }[]
  service?: Service | null
  tags: { label: string; href?: string }[]
  jsonLd: object[]
}

/** The page furniture every article shares, whichever source wrote it. */
async function ArticleLayout(a: Shared) {
  const [page, site, { older, newer }] = await Promise.all([
    getJournalPage(),
    getSite(),
    getNeighbours(a.slug),
  ])
  const labels = page.article
  const firstName = site.ownerName?.split(' ')[0]
  const authorLink = labels?.authorLinkLabel || (firstName ? `More about ${firstName}` : 'More about us')
  const marquee = (page.marquee?.items ?? []).map((m) => m.name).filter(Boolean)

  return (
    <div className="reads">
      <JsonLd data={a.jsonLd} />

      <section className="hero-in flex flex-col gap-8 lg:gap-10 pt-10 lg:pt-14">
        <p className="flex flex-wrap gap-2.5 text-[16px] text-muted">
          <Link href={journalPath} className="u">
            Journal
          </Link>
          <span aria-hidden="true">/</span>
          {a.topic?.href ? (
            <Link href={a.topic.href} className="u">
              {a.topic.name}
            </Link>
          ) : (
            <span>{a.topic?.name ?? 'Article'}</span>
          )}
        </p>
        <h1 className="h-detail max-w-[1240px]">
          <TwoTone text={a.title} auto pill="toggle" />
        </h1>
        <p className="lead max-w-[780px]">{a.excerpt}</p>
        <p className="text-[16px] text-muted">{a.byline.filter(Boolean).join('. ')}.</p>
      </section>

      {a.visual}

      <section className="flex flex-wrap items-start gap-x-24 gap-y-16 pt-16 lg:pt-[88px]">
        <article className="rv flex-[999_1_560px] min-w-0 max-w-[760px] flex flex-col">
          {a.body}

          {a.author ? (
            <div className="wipe flex flex-wrap items-start gap-x-7 gap-y-5 mt-16 pt-8 border-t border-ink text-[16px] leading-[1.55]">
              {a.author.photo}
              <div className="flex-[1_1_320px] min-w-0 flex flex-col gap-2">
                <p className="font-display font-medium text-[26px] leading-[1.12] tracking-[-0.03em] text-ink">
                  {a.author.name}
                </p>
                <p className="text-muted">
                  {a.author.bio}{' '}
                  <Link
                    href="/about"
                    className="text-accent underline underline-offset-4 decoration-1 hover:text-ink"
                  >
                    {a.author.linkLabel ?? authorLink}
                  </Link>
                  .
                </p>
              </div>
            </div>
          ) : null}
        </article>

        <aside className="rv flex-[1_1_260px] min-w-0 flex flex-col gap-10">
          {a.headings.length ? (
            <nav
              aria-label={labels?.tocLabel || 'In this article'}
              className="wipe flex flex-col gap-0.5 pt-5 border-t border-ink text-[16px]"
            >
              <p className="pb-2 text-[15px] text-muted">{labels?.tocLabel || 'In this article'}</p>
              {a.headings.map((h) => (
                <a
                  key={h.id}
                  href={`#${h.id}`}
                  className="inline-flex items-center min-h-[44px] hover:text-accent"
                >
                  {h.text}
                </a>
              ))}
            </nav>
          ) : null}
          {a.service ? (
            <Link
              href={`/services/${a.service.slug}`}
              className="case flex flex-col gap-2.5 p-6 rounded-xl bg-fill"
            >
              <p className="text-[15px] text-muted">{labels?.relatedServiceLabel || 'Related service'}</p>
              <h3 className={cardTitle}>{a.service.title}</h3>
              <p className="text-[16px] text-muted">{a.service.summary}</p>
            </Link>
          ) : null}
          {a.tags.length ? (
            <div className="flex flex-wrap gap-2 text-[14px] text-body">
              {a.tags.map((t) =>
                t.href ? (
                  <Link
                    key={t.label}
                    href={t.href}
                    className="px-3 py-1.5 rounded-full border border-line hover:border-ink"
                  >
                    {t.label}
                  </Link>
                ) : (
                  <span key={t.label} className="px-3 py-1.5 rounded-full border border-line">
                    {t.label}
                  </span>
                ),
              )}
            </div>
          ) : null}
        </aside>
      </section>

      <Neighbours
        older={older}
        newer={newer}
        olderLabel={labels?.previousLabel || 'Previous'}
        newerLabel={labels?.nextLabel || 'Next'}
      />

      <Marquee items={marquee} label={page.marquee?.label ?? 'Businesses we’ve built for'} />
    </div>
  )
}

function Neighbours({
  older,
  newer,
  olderLabel,
  newerLabel,
}: {
  older?: Entry
  newer?: Entry
  olderLabel: string
  newerLabel: string
}) {
  if (!older && !newer) return <div className="pb-24 lg:pb-[136px]" />
  return (
    <section className="stagger grid grid-cols-[repeat(auto-fit,minmax(min(400px,100%),1fr))] gap-8 pt-28 lg:pt-[136px] pb-[60px]">
      {older ? (
        <Link href={older.href} className="case case-arrow rule2 wipe flex flex-col gap-3 pt-[22px] pr-8">
          <p className="text-[15px] text-muted">{olderLabel}</p>
          <h3 className={`max-w-[560px] ${cardTitle}`}>{older.title}</h3>
        </Link>
      ) : (
        <div aria-hidden="true" />
      )}
      {newer ? (
        <Link
          href={newer.href}
          className="case rule2 wipe flex flex-col gap-3 pt-[22px] md:items-end md:text-right"
        >
          <p className="text-[15px] text-muted">{newerLabel}</p>
          <h3 className={`max-w-[560px] ${cardTitle}`}>{newer.title}</h3>
        </Link>
      ) : null}
    </section>
  )
}

/** An article written in the admin (the `posts` collection). */
export async function CmsArticle({ post }: { post: Post }) {
  const [site, about, page] = await Promise.all([getSite(), getAboutPage(), getJournalPage()])
  const path = `${journalPath}/${post.slug}`
  const topic = doc<Topic>(post.topic)
  const cover = media(post.cover?.image)
  const photo = media(about.photo?.image)
  const showVisual = hasDrawnVisual(post) || Boolean(cover)

  return (
    <ArticleLayout
      slug={post.slug ?? ''}
      title={post.title}
      excerpt={post.excerpt}
      topic={topic ? { name: topic.name, href: topic.slug ? categoryPath(opinlyConfig, topic.slug) : undefined } : null}
      byline={[
        site.ownerName,
        formatDate(post.publishedAt),
        post.readingMinutes ? `${post.readingMinutes} minute read` : null,
      ]}
      visual={
        showVisual ? (
          <figure className="hero-fig m-0 flex flex-col gap-4 pt-12">
            <PostVisual
              post={post}
              tint="blue"
              className="min-h-[260px] md:aspect-[16/6.4]"
              sizes="(min-width: 1408px) 1344px, 100vw"
              priority
            />
            {!hasDrawnVisual(post) && post.cover?.caption ? (
              <figcaption className="text-[15px] text-muted">{post.cover.caption}</figcaption>
            ) : null}
          </figure>
        ) : null
      }
      body={<RichText data={post.content} variant="article" />}
      author={{
        name: site.ownerName ?? site.name,
        bio: page.article?.authorBio || site.tagline,
        photo: photo ? (
          <ImageBox img={photo} frameClassName="w-24 aspect-square shrink-0" sizes="96px" />
        ) : null,
      }}
      headings={extractHeadings(post.content)}
      service={doc<Service>(post.relatedService)}
      tags={(post.tags ?? []).map((t) => ({ label: t.tag }))}
      jsonLd={[
        breadcrumbJsonLd([
          { name: 'Journal', path: journalPath },
          { name: post.title, path },
        ]),
        {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: post.title,
          description: post.excerpt,
          url: absoluteUrl(path),
          mainEntityOfPage: absoluteUrl(path),
          datePublished: post.publishedAt ?? post.createdAt,
          dateModified: post.updatedAt,
          inLanguage: 'en-AU',
          image: cover?.url
            ? absoluteUrl(cover.url)
            : absoluteUrl(`/og?title=${encodeURIComponent(post.title)}`),
          articleSection: topic?.name ?? undefined,
          keywords: post.tags?.map((t) => t.tag).join(', ') || undefined,
          timeRequired: post.readingMinutes ? `PT${post.readingMinutes}M` : undefined,
          author: { '@id': ids.person },
          publisher: { '@id': ids.business },
          isPartOf: { '@id': absoluteUrl(`${journalPath}#blog`) },
        },
      ]}
    />
  )
}

/** An article published by Opinly. */
export async function OpinlyArticle({ post }: { post: FullPost }) {
  const site = await getSite()
  const path = `${journalPath}/${post.slug}`
  const cover = post.titleFile?.fileKey ? post.titleFile : null
  const minutes = calculateReadingTime(post.content)
  const posting = buildBlogPostingJsonLd(post)

  return (
    <ArticleLayout
      slug={post.slug}
      title={post.title}
      excerpt={post.description}
      topic={
        post.category
          ? { name: post.category.name, href: categoryPath(opinlyConfig, post.category.slug) }
          : null
      }
      byline={[post.author?.name ?? site.name, formatDate(post.firstPublishedAt), `${minutes} minute read`]}
      visual={
        cover?.fileKey ? (
          <figure className="hero-fig m-0 flex flex-col gap-4 pt-12">
            <div className="relative overflow-hidden rounded-xl bg-tint-blue min-h-[260px] md:aspect-[16/6.4]">
              <OpinlyImage
                fileKey={cover.fileKey}
                alt={cover.altText || post.title}
                sizes="(min-width: 1408px) 1344px, 100vw"
                priority
              />
            </div>
            {cover.caption ? (
              <figcaption className="text-[15px] text-muted">{cover.caption}</figcaption>
            ) : null}
          </figure>
        ) : null
      }
      body={<OpinlyBody content={post.content} />}
      author={{
        name: post.author?.name ?? site.name,
        bio: post.author?.bio || site.tagline,
        linkLabel: `More about ${site.name}`,
      }}
      headings={opinlyHeadings(post.content)
        .filter((h) => h.level === 2 && h.slug)
        .map((h) => ({ id: h.slug, text: h.text }))}
      tags={post.tags.map((t) => ({ label: t.name, href: tagPath(opinlyConfig, t.slug) }))}
      jsonLd={[
        breadcrumbJsonLd([
          { name: 'Journal', path: journalPath },
          { name: post.title, path },
        ]),
        {
          ...posting,
          url: absoluteUrl(path),
          mainEntityOfPage: absoluteUrl(path),
          inLanguage: 'en-AU',
          image: posting.image ?? absoluteUrl(`/og?title=${encodeURIComponent(post.title)}`),
          articleSection: post.category?.name ?? undefined,
          keywords: post.tags.map((t) => t.name).join(', ') || undefined,
          timeRequired: `PT${minutes}M`,
          // Opinly names a Person when the post has an author; otherwise the business wrote it.
          author: posting.author ?? { '@id': ids.business },
          publisher: { '@id': ids.business },
          isPartOf: { '@id': absoluteUrl(`${journalPath}#blog`) },
        },
        ...(post.faqs?.length ? [buildFaqJsonLd(post.faqs)] : []),
      ]}
    />
  )
}
