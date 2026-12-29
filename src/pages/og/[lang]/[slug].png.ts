import type { APIRoute, GetStaticPaths } from 'astro'
import { getBlogByLang, getPostSlug, type Lang } from '@/i18n'
import { Resvg } from '@resvg/resvg-js'
import satori from 'satori'

import config from 'virtual:config'

export const prerender = true

/**
 * Build-time Open Graph card per post: /og/<lang>/<slug>.png (1200x630).
 * Rendered with satori + resvg; the CJK font is fetched once per build from
 * a CDN (fontsource subset) so no multi-MB font file lives in the repo and
 * the build machine needs no system CJK font.
 */
const FONT_URLS = [
  'https://cdn.jsdelivr.net/npm/@fontsource/noto-sans-sc@5.2.5/files/noto-sans-sc-chinese-simplified-700-normal.woff',
  'https://unpkg.com/@fontsource/noto-sans-sc@5.2.5/files/noto-sans-sc-chinese-simplified-700-normal.woff'
]

let fontPromise: Promise<ArrayBuffer> | undefined
const loadFont = () => {
  fontPromise ??= (async () => {
    let lastError: unknown
    for (const url of FONT_URLS) {
      try {
        const res = await fetch(url)
        if (res.ok) return await res.arrayBuffer()
        lastError = new Error(`${url} -> ${res.status}`)
      } catch (err) {
        lastError = err
      }
    }
    throw lastError
  })()
  return fontPromise
}

export const getStaticPaths: GetStaticPaths = async () => {
  const paths = []
  for (const lang of ['zh', 'en'] as Lang[]) {
    for (const post of await getBlogByLang(lang)) {
      paths.push({
        params: { lang, slug: getPostSlug(post) },
        props: {
          title: post.data.title,
          description: post.data.description,
          date: post.data.publishDate.toISOString().slice(0, 10),
          tags: (post.data.tags ?? []).slice(0, 3)
        }
      })
    }
  }
  return paths
}

const el = (type: string, style: Record<string, unknown>, children?: unknown) => ({
  type,
  props: { style, children }
})

export const GET: APIRoute = async ({ props }) => {
  const { title, description, date, tags } = props as {
    title: string
    description: string
    date: string
    tags: string[]
  }
  const font = await loadFont()
  const svg = await satori(
    el(
      'div',
      {
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxSizing: 'border-box',
        padding: '56px 64px',
        backgroundColor: '#0f172a',
        backgroundImage: 'linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #334155 100%)',
        color: '#f8fafc',
        fontFamily: 'Noto Sans SC'
      },
      [
        el(
          'div',
          { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
          [
            el('div', { fontSize: 30, color: '#fbbf24' }, config.title),
            el('div', { fontSize: 24, color: '#94a3b8' }, 'jimdeng.com')
          ]
        ),
        el('div', { display: 'flex', flexDirection: 'column' }, [
          el(
            'div',
            { fontSize: title.length > 42 ? 46 : 56, lineHeight: 1.35, fontWeight: 700 },
            title
          ),
          el(
            'div',
            {
              fontSize: 26,
              lineHeight: 1.5,
              marginTop: 24,
              color: '#cbd5e1',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden'
            },
            description
          )
        ]),
        el(
          'div',
          { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
          [
            el(
              'div',
              { display: 'flex', gap: 12 },
              tags.map((tag) =>
                el(
                  'div',
                  {
                    fontSize: 22,
                    color: '#fde68a',
                    border: '1px solid #b45309',
                    borderRadius: 999,
                    padding: '4px 16px'
                  },
                  `#${tag}`
                )
              )
            ),
            el('div', { fontSize: 24, color: '#94a3b8' }, date)
          ]
        )
      ]
    ) as never,
    {
      width: 1200,
      height: 630,
      fonts: [{ name: 'Noto Sans SC', data: font, weight: 700, style: 'normal' }]
    }
  )
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng()
  return new Response(new Uint8Array(png), {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=31536000, immutable' }
  })
}
