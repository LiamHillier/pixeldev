import type { ReactNode } from 'react'
import Image from 'next/image'
import { OpinlyContent } from '@opinly/react'
import { imageUrl, type OpinlyNode } from '@opinly/shared'
import { proseClass } from '@/components/RichText'
import { opinlyCdn, opinlyConfig } from '@/lib/opinly'
import { cx } from '@/lib/utils'

const host = new URL(opinlyConfig.siteUrl ?? 'https://pixeldev.com.au').host.replace(/^www\./, '')
const origin = new RegExp(`^https?://(www\\.)?${host.replace(/\./g, '\\.')}(?=[/?#]|$)`, 'i')

/**
 * Opinly writes links to this site as full URLs with a trailing slash. Make them local paths with no
 * slash, so they work on any host and don't cost a redirect.
 */
function localLinks(node: OpinlyNode): OpinlyNode {
  return {
    ...node,
    marks: node.marks?.map((mark) => {
      const href = mark.type === 'link' ? mark.attrs?.href : null
      if (typeof href !== 'string' || !origin.test(href)) return mark
      const [, path = '', tail = ''] = href.replace(origin, '').match(/^([^?#]*)(.*)$/) ?? []
      const attrs = { ...mark.attrs, href: `${path.replace(/\/+$/, '') || '/'}${tail}`, target: null }
      return { ...mark, attrs }
    }),
    content: node.content?.map(localLinks),
  }
}

/**
 * An image from the Opinly CDN, resized by Next and filling its (relative, sized) parent. The source
 * is the CDN address, not the path on this site, because the optimiser can't fetch that one (see
 * next.config.ts). Visitors still load it from this site, through /_next/image.
 */
export function OpinlyImage({
  fileKey,
  alt,
  sizes,
  priority,
  className,
}: {
  fileKey: string
  alt: string
  sizes: string
  priority?: boolean
  className?: string
}) {
  return (
    <Image
      src={imageUrl(fileKey, { ...opinlyConfig, imagesPrefix: opinlyCdn })}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      className={cx('object-cover', className)}
    />
  )
}

// Images in the body have no stored size, so they load as plain lazy images at their own ratio.
function BodyImage({ node }: { node: OpinlyNode }) {
  const fileKey = node.attrs?.fileKey
  if (typeof fileKey !== 'string' || !fileKey) return null
  const caption = node.attrs?.caption
  return (
    <figure className="m-0 flex flex-col gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element -- next/image needs a size up front */}
      <img
        src={imageUrl(fileKey, opinlyConfig)}
        alt={node.attrs?.alt ?? ''}
        loading="lazy"
        decoding="async"
      />
      {caption ? <figcaption className="text-[15px] text-muted">{caption}</figcaption> : null}
    </figure>
  )
}

// Wide tables scroll inside the column. The <tbody> keeps the markup valid for hydration.
function BodyTable({ children }: { children?: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

/** The body of an Opinly post, set like a journal article written in the admin. */
export function OpinlyBody({ content }: { content: OpinlyNode }) {
  return (
    <div className={proseClass('article', 'opinly-body')}>
      <OpinlyContent
        content={localLinks(content)}
        config={opinlyConfig}
        classNames={{ orderedList: 'ruled rv-li' }}
        components={{ image: BodyImage, table: BodyTable }}
      />
    </div>
  )
}
