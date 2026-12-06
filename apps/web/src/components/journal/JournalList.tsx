import type { CSSProperties } from 'react'
import Link from 'next/link'
import { tintBg } from '@/components/work/ShotFrame'
import { JsonLd } from '@/components/JsonLd'
import { Eyebrow, Marquee, TwoTone } from '@/components/ui'
import { OpinlyImage } from '@/components/journal/OpinlyBody'
import { PostVisual } from '@/components/journal/PostVisual'
import { getJournalPage } from '@/lib/data'
import { getJournalTopics, pagePath, type Entry, type JournalRoute, type Topic } from '@/lib/journal'
import { journalPath } from '@/lib/opinly'
import { absoluteUrl, breadcrumbJsonLd, ids } from '@/lib/seo'
import { cx, formatDate } from '@/lib/utils'

type IndexRoute = Extract<JournalRoute, { type: 'index' }>
type ArchiveRoute = Extract<JournalRoute, { type: 'archive' }>

/** The journal index: page header, the pinned post on page one, then the rows. */
export async function JournalIndex({ route }: { route: IndexRoute }) {
  const [page, topics] = await Promise.all([getJournalPage(), getJournalTopics()])
  const labels = page.index
  const marquee = (page.marquee?.items ?? []).map((m) => m.name).filter(Boolean)
  const { featured } = route

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([{ name: 'Journal', path: journalPath }]),
          {
            '@context': 'https://schema.org',
            '@type': 'Blog',
            '@id': absoluteUrl(`${journalPath}#blog`),
            url: absoluteUrl(journalPath),
            name: page.eyebrow || 'Journal',
            description: page.intro ?? undefined,
            inLanguage: 'en-AU',
            publisher: { '@id': ids.business },
          },
        ]}
      />

      <section className="hero-in flex flex-col gap-10 lg:gap-12 pt-12 lg:pt-[72px]">
        {page.eyebrow ? <Eyebrow>{page.eyebrow}</Eyebrow> : null}
        <h1 className="h-page max-w-[1240px]">
          <TwoTone text={page.heading} />
        </h1>
        <div className="flex flex-wrap items-end justify-between gap-x-16 gap-y-6">
          {page.intro ? <p className="lead flex-[1_1_420px] max-w-[700px]">{page.intro}</p> : null}
          <TopicNav topics={topics} label={labels?.topicsLabel} />
        </div>
      </section>

      {featured ? (
        <section className="pt-20 lg:pt-24">
          <Link href={featured.href} className="case rv flex flex-wrap items-center gap-x-[72px] gap-y-8">
            <EntryVisual
              entry={featured}
              className="case-lift flex-[3_1_480px] min-w-0 min-h-[260px] sm:aspect-[16/10]"
            />
            <div className="flex-[2_1_400px] min-w-0 flex flex-col gap-[18px]">
              <p className="text-[15px] text-muted">
                {[
                  labels?.featuredLabel || 'Featured',
                  featured.topic?.name,
                  formatDate(featured.publishedAt),
                  featured.doc?.readingMinutes ? `${featured.doc.readingMinutes} minute read` : null,
                ]
                  .filter(Boolean)
                  .join('. ')}
                .
              </p>
              <h2
                className="font-display font-medium leading-[1.05] tracking-[-0.04em]"
                style={{ fontSize: 'clamp(30px, 3.2vw, 44px)' }}
              >
                {featured.title}
              </h2>
              <p className="text-[18px] text-body">{featured.excerpt}</p>
              <span className="u self-start pt-1 text-accent">
                {labels?.readLabel || 'Read the article'}
              </span>
            </div>
          </Link>
        </section>
      ) : null}

      <section className="flex flex-col pt-20 lg:pt-28 pb-[60px]">
        <EntryRows
          entries={route.entries}
          emptyLabel={featured ? null : labels?.emptyLabel || 'Nothing here yet.'}
        />
        <Pager route={route} />
      </section>

      <Marquee items={marquee} label={page.marquee?.label ?? 'Businesses we’ve built for'} />
    </>
  )
}

const archiveEyebrow = { category: 'Topic', tag: 'Tag', author: 'Author' } as const

/** Every post in one topic, with one tag or by one author. */
export async function JournalArchive({ route }: { route: ArchiveRoute }) {
  const [page, topics] = await Promise.all([getJournalPage(), getJournalTopics()])
  const labels = page.index
  const marquee = (page.marquee?.items ?? []).map((m) => m.name).filter(Boolean)

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Journal', path: journalPath },
            { name: route.name, path: route.basePath },
          ]),
          {
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            url: absoluteUrl(route.basePath),
            name: route.name,
            description: route.description ?? undefined,
            inLanguage: 'en-AU',
            isPartOf: { '@id': absoluteUrl(`${journalPath}#blog`) },
          },
        ]}
      />

      <section className="hero-in flex flex-col gap-8 lg:gap-10 pt-10 lg:pt-14">
        <p className="flex flex-wrap gap-2.5 text-[16px] text-muted">
          <Link href={journalPath} className="u">
            Journal
          </Link>
          <span aria-hidden="true">/</span>
          <span>{archiveEyebrow[route.kind]}</span>
        </p>
        <h1 className="h-page max-w-[1240px]">{route.name}</h1>
        <div className="flex flex-wrap items-end justify-between gap-x-16 gap-y-6">
          {route.description ? (
            <p className="lead flex-[1_1_420px] max-w-[700px]">{route.description}</p>
          ) : null}
          <TopicNav
            topics={topics}
            label={labels?.topicsLabel}
            current={route.kind === 'category' ? route.slug : undefined}
          />
        </div>
      </section>

      <section className="flex flex-col pt-16 lg:pt-20 pb-[60px]">
        <EntryRows entries={route.entries} emptyLabel={labels?.emptyLabel || 'Nothing here yet.'} />
        <Pager route={route} />
      </section>

      <Marquee items={marquee} label={page.marquee?.label ?? 'Businesses we’ve built for'} />
    </>
  )
}

function TopicNav({
  topics,
  label,
  current,
}: {
  topics: Topic[]
  label?: string | null
  current?: string
}) {
  if (!topics.length) return null
  return (
    <nav aria-label={label || 'Topics'} className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[16px]">
      <span className="text-muted">{label || 'Topics'}</span>
      {topics.map((t) => (
        <Link
          key={t.slug}
          href={current === t.slug ? journalPath : t.href}
          aria-current={current === t.slug ? 'page' : undefined}
          className={cx('u inline-flex items-center min-h-[44px]', current === t.slug && 'text-accent')}
        >
          {t.name}
        </Link>
      ))}
    </nav>
  )
}

function EntryRows({ entries, emptyLabel }: { entries: Entry[]; emptyLabel: string | null }) {
  if (!entries.length) {
    return emptyLabel ? (
      <p className="py-12 text-[16px] text-muted border-t border-ink">{emptyLabel}</p>
    ) : null
  }
  return entries.map((e, i) => (
    <Link
      key={e.slug}
      href={e.href}
      style={{ '--arrow-top': '46px' } as CSSProperties}
      className={cx(
        'case case-arrow flex flex-wrap items-baseline gap-x-16 gap-y-3 py-[34px] pr-8 border-t',
        i === 0 ? 'wipe border-ink' : 'rv border-rule',
        i === entries.length - 1 && 'border-b border-b-ink',
      )}
    >
      <p className="flex-[1_1_200px] text-[15px] text-muted">
        {formatDate(e.publishedAt)}
        <br />
        {e.topic?.name}
      </p>
      <div className="flex-[3_1_520px] min-w-0 max-w-[900px] flex flex-col gap-2.5">
        <h3 className="text-[24px] lg:text-[26px] leading-[1.12] tracking-[-0.03em]">{e.title}</h3>
        <p className="text-[16px] text-muted">{e.excerpt}</p>
      </div>
    </Link>
  ))
}

function Pager({ route }: { route: IndexRoute | ArchiveRoute }) {
  const { page, pages, basePath } = route
  if (pages < 2) return null
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 pt-8 text-[16px]">
      {page > 1 ? (
        <Link href={pagePath(basePath, page - 1)} rel="prev" className="u inline-flex items-center min-h-[44px]">
          Newer articles
        </Link>
      ) : (
        <span aria-hidden="true" />
      )}
      <p className="text-muted tabular-nums">
        Page {page} of {pages}
      </p>
      {page < pages ? (
        <Link href={pagePath(basePath, page + 1)} rel="next" className="u inline-flex items-center min-h-[44px]">
          Older articles
        </Link>
      ) : (
        <span aria-hidden="true" />
      )}
    </nav>
  )
}

/** The visual on the pinned post: a CMS post's own cover or diagram, or an Opinly cover image. */
function EntryVisual({ entry, className }: { entry: Entry; className?: string }) {
  const sizes = '(min-width: 1024px) 800px, 100vw'
  if (entry.doc) return <PostVisual post={entry.doc} tint="teal" className={className} sizes={sizes} />
  if (entry.image) {
    return (
      <div className={cx('relative overflow-hidden rounded-xl', tintBg.teal, className)}>
        <OpinlyImage fileKey={entry.image.fileKey} alt={entry.image.alt} sizes={sizes} />
      </div>
    )
  }
  return <div className={cx('ph rounded-xl', tintBg.teal, className)} aria-hidden="true" />
}
