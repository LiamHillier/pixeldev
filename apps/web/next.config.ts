import { withOpinlyConfig } from '@opinly/next'
import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const dirname = path.dirname(fileURLToPath(import.meta.url))

// Opinly publishes the journal. Its post images are requested from `imagesPath` on this domain and
// rewritten to the Opinly CDN.
const opinly = {
  blogPath: '/journal',
  imagesPath: '/journal-images',
  companyName: 'Pixeldev',
  cdnNamespace: '1U_wBxF5GA3ygbLYuCGDv',
  // Always the live address, never localhost: Opinly stores the first address it is told and uses it
  // for canonical URLs.
  siteUrl: 'https://pixeldev.com.au',
}

// The image optimiser fetches Opinly images from the CDN itself. It can't use `imagesPath`: it
// requests same-site paths with no User-Agent header, and the CDN answers those with a 403.
const opinlyCdn = `https://cdn.opinly.ai/${opinly.cdnNamespace}`

const nextConfig: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: path.resolve(dirname, '../../'),
  env: { OPINLY_CDN_BASE: opinlyCdn },
  images: {
    localPatterns: [{ pathname: '/api/media/file/**' }],
    remotePatterns: [
      { protocol: 'https', hostname: 'cdn.opinly.ai', pathname: `/${opinly.cdnNamespace}/**` },
    ],
  },
  turbopack: {
    root: path.resolve(dirname, '../../'),
  },
  // Topics used to be a filter on the index (`/journal?topic=hosting`); they are pages now.
  redirects: async () => [
    {
      source: '/journal',
      has: [{ type: 'query', key: 'topic', value: '(?<topic>[a-z0-9-]+)' }],
      destination: '/journal/category/:topic',
      permanent: true,
    },
  ],
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }
    return webpackConfig
  },
}

export default withPayload(withOpinlyConfig(opinly)(nextConfig), { devBundleServerPackages: false })
