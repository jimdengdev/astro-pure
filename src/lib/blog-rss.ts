import type { AstroGlobal, ImageMetadata } from 'astro'
import { getImage } from 'astro:assets'
import type { CollectionEntry } from 'astro:content'
import rss from '@astrojs/rss'
import { getBlogByLang, getPostSlug, type Lang } from '@/i18n'
import type { Root } from 'mdast'
import rehypeStringify from 'rehype-stringify'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import { visit } from 'unist-util-visit'

import { sortMDByDate } from 'astro-pure/server'
import config from 'virtual:config'

const imagesGlob = import.meta.glob<{ default: ImageMetadata }>(
  '/src/content/blog/**/*.{jpeg,jpg,png,gif,avif,webp}'
)

const renderContent = async (post: CollectionEntry<'blog'>, site: URL) => {
  function remarkReplaceImageLink() {
    return async (tree: Root) => {
      const promises: Promise<void>[] = []
      visit(tree, 'image', (node) => {
        if (node.url.startsWith('/images')) {
          node.url = `${site}${node.url.replace('/', '')}`
        } else {
          const imagePathPrefix = `/src/content/blog/${post.id}/${node.url.replace('./', '')}`
          const promise = imagesGlob[imagePathPrefix]?.().then(async (res) => {
            const imagePath = res?.default
            if (imagePath) {
              node.url = `${site}${(await getImage({ src: imagePath })).src.replace('/', '')}`
            }
          })
          if (promise) promises.push(promise)
        }
      })
      await Promise.all(promises)
    }
  }

  const file = await unified()
    .use(remarkParse)
    .use(remarkReplaceImageLink)
    .use(remarkRehype)
    .use(rehypeStringify)
    .process(post.body)

  return String(file)
}

/**
 * Per-language blog RSS: English feed carries English posts linking to
 * /blog/..., Chinese feed carries Chinese posts linking to /zh/blog/...
 * (Previously one mixed feed linked everything to the English routes.)
 */
export async function blogRss(lang: Lang, context: AstroGlobal) {
  const posts = sortMDByDate(await getBlogByLang(lang)) as CollectionEntry<'blog'>[]
  const siteUrl = context.site ?? new URL(import.meta.env.SITE)
  const prefix = lang === 'zh' ? '/zh' : ''

  return rss({
    trailingSlash: false,
    xmlns: { h: 'http://www.w3.org/TR/html4/', atom: 'http://www.w3.org/2005/Atom' },
    stylesheet: '/scripts/pretty-feed-v3.xsl',
    title: lang === 'zh' ? `${config.title} · 中文` : config.title,
    description: config.description,
    site: import.meta.env.SITE,
    items: await Promise.all(
      posts.map(async (post) => {
        const heroSrc =
          typeof post.data.heroImage?.src === 'string'
            ? post.data.heroImage.src
            : post.data.heroImage?.src.src
        const customData = [
          heroSrc ? `<h:img src="${heroSrc}" />\n          <enclosure url="${heroSrc}" />` : '',
          post.data.updatedDate
            ? `<atom:updated>${post.data.updatedDate.toISOString()}</atom:updated>`
            : ''
        ]
          .filter(Boolean)
          .join('\n          ')
        return {
          title: post.data.title,
          description: post.data.description,
          pubDate: post.data.publishDate,
          link: `${prefix}/blog/${getPostSlug(post)}`,
          ...(customData ? { customData } : {}),
          content: await renderContent(post, siteUrl)
        }
      })
    )
  })
}
