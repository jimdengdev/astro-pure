import type { CardListData, Config, IntegrationUserConfig, ThemeUserConfig } from 'astro-pure/types'

export const theme: ThemeUserConfig = {
  // [Basic]
  /** Title for your website. Will be used in metadata and as browser tab title. */
  title: "Jimdeng's Blog",
  /** Will be used in index page & copyright declaration */
  author: 'jimdeng',
  /** Description metadata for your website. Can be used in page metadata. */
  description: '后端开发 / Agent 开发 / 海米',
  /** The default favicon for your site which should be a path to an image in the `public/` directory. */
  favicon: '/favicon/favicon.ico',
  /** The default social card image for your site which should be a path to an image in the `public/` directory. */
  socialCard: '/favicon/favicon-512x512.png',
  /** Specify the default language for this site. */
  locale: {
    lang: 'en',
    attrs: 'en_US',
    // Date locale
    // sv-SE（ISO 风格）输出 `2026-10-12 17:16`：日期用短横线、日期与时间用空格分隔
    dateLocale: 'sv-SE',
    dateOptions: {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      // 固定时区，避免构建机（如 Vercel UTC）与本地浏览时区的显示差异
      timeZone: 'Asia/Shanghai'
    }
  },
  /** Set a logo image to show in the homepage. */
  logo: {
    src: 'https://jimimg.pages.dev/file/blog_image/1791729037971_avatar.webp',
    alt: 'jimdeng'
  },

  titleDelimiter: '•',
  prerender: true, // pagefind search is not supported with prerendering disabled
  npmCDN: 'https://cdn.jsdelivr.net/npm',

  // Still in test
  head: [
    /* Telegram channel */
    // {
    //   tag: 'meta',
    //   attrs: { name: 'telegram:channel', content: '@cworld0_cn' },
    //   content: ''
    // }
  ],
  customCss: [],

  /** Configure the header of your site. */
  header: {
    menu: [
      { title: '博客', link: '/blog' },
      { title: '友链', link: '/links' },
      { title: '关于', link: '/about' }
    ]
  },

  /** Configure the footer of your site. */
  footer: {
    // Year format
    year: `© ${new Date().getFullYear()}`,
    // year: `© 2019 - ${new Date().getFullYear()}`,
    links: [],
    /** Enable displaying a "Astro & Pure theme powered" link in your site's footer. */
    credits: true,
    /** Optional details about the social media accounts for this site. */
    social: [
      { icon: 'github', label: 'GitHub', href: 'https://github.com/jimdengdev' },
      { icon: 'rss', label: 'RSS', href: '/rss.xml' }
    ]
  },

  // [Content]
  content: {
    /** External links configuration */
    externalLinks: {
      content: ' ↗',
      /** Properties for the external links element */
      properties: { style: 'user-select:none' }
    },
    /** Blog page size for pagination (optional) */
    blogPageSize: 8,
    /** Share buttons to show */
    // Currently support weibo, x, bluesky
    share: ['weibo', 'x', 'bluesky']
    /** Enable image captions (default false) */
    // imageCaption: true
  }
}

// 官方 astro-pure 的 IntegrationUserConfig 不含 twikoo（本站自定义扩展，
// 由 src/components/twikoo/Comment.astro 直接消费），这里显式扩展类型，
// 保证在官方包类型下（如 Vercel 干净安装）也能通过 astro check
export const integ: IntegrationUserConfig & {
  twikoo?: {
    enable: boolean
    envId: string
    region?: string
    lang?: string
  }
} = {
  // [Links]
  // https://astro-pure.js.org/docs/integrations/links
  links: {
    // Friend logbook
    logbook: [],
    // Yourself link info
    applyTip: [
      { name: 'Name', val: theme.title },
      { name: 'Desc', val: theme.description || 'Null' },
      { name: 'Link', val: 'https://jimdeng.com/' },
      { name: 'Avatar', val: 'https://jimdeng.com/favicon/favicon.ico' }
    ],
    // Cache avatars in `public/avatars/` to improve user experience.
    cacheAvatar: false
  },
  // [Search]
  pagefind: true,
  // Add a random quote to the footer (default on homepage footer)
  // See: https://astro-pure.js.org/docs/integrations/advanced#web-content-render
  // [Quote]
  quote: {
    // - 今日诗词（今日诗词网 v1 API，返回 { content, origin, author, category }）
    // https://v1.jinrishici.com/all
    server: 'https://v1.jinrishici.com/all',
    target: `(data) => (data?.content ? [data.content, data.author, data.origin ? \`《\${data.origin}》\` : '', data.category].filter(Boolean).join(' · ') : 'Error')`
    // - Hitokoto
    // https://developer.hitokoto.cn/sentence/#%E8%AF%B7%E6%B1%82%E5%9C%B0%E5%9D%80
    // server: 'https://v1.hitokoto.cn/?c=i',
    // target: `(data) => (data.hitokoto || 'Error')`
    // - Quotable
    // https://github.com/lukePeavey/quotable
    // server: 'http://api.quotable.io/quotes/random?maxLength=60',
    // target: `(data) => data[0].content || 'Error'`
    // - DummyJSON
    // server: 'https://dummyjson.com/quotes/random',
    // target: `(data) => (data.quote.length > 80 ? \`\${data.quote.slice(0, 80)}...\` : data.quote || 'Error')`
  },
  // [Typography]
  // https://unocss.dev/presets/typography
  typography: {
    class: 'prose text-base',
    // The style of blockquote font `normal` / `italic` (default to italic in typography)
    blockquoteStyle: 'italic',
    // The style of inline code block `code` / `modern` (default to code in typography)
    inlineCodeBlockStyle: 'modern'
  },
  // [Lightbox]
  // A lightbox library that can add zoom effect
  // https://astro-pure.js.org/docs/integrations/others#medium-zoom
  mediumZoom: {
    enable: true, // disable it will not load the whole library
    selector: '.prose .zoomable',
    options: {
      className: 'zoomable'
    }
  },
  // Comment system
  // Waline（astro-pure 内置）已禁用，改用源博客的 Twikoo
  waline: {
    enable: false,
    server: '',
    showMeta: false,
    emoji: ['bmoji', 'weibo'],
    additionalConfigs: {
      locale: {
        nick: '昵称',
        mail: '邮箱',
        login: '登录（可选）',
        placeholder: '留下你的评论...',
        reaction0: '赞'
      }
    }
  },
  // Twikoo 评论系统（从 astro-homepage 迁移）
  // envId 为源博客的 Twikoo 服务地址
  twikoo: {
    enable: true,
    envId: 'https://twikoo.jimdeng.com',
    region: '',
    lang: 'zh-CN'
  }
}

// =============================================================================
// 站点统计（Umami v2 自建，无 Cookie）
//
// 部署：fnOS Docker（ghcr.io/umami-software/umami:postgresql-v2.20.2）+ PostgreSQL，经 frps + Caddy 暴露
// 接入：Umami 面板已创建站点 Jimdeng's Blog，domain=jimdeng.com
// 隐私：无 Cookie、无需同意横幅；自建域名对国内读者最稳
// =============================================================================
export const analytics = {
  /** 'umami' | 'plausible' | 'none' */
  provider: 'umami',
  /** Umami 实例地址，结尾不要带斜杠 */
  serverUrl: 'https://umami.jimdeng.dpdns.org',
  /** Umami 后台 Add Website 得到的 UUID */
  websiteId: 'f0f6db05-3018-46a6-81ff-1301349c3f8a',
  /** Umami 公开分享 ID（只读统计数据，可公开；用于首页展示累计浏览量与访客数） */
  shareId: 'rhF0cvBDkZKFXRdu'
}

export const terms: CardListData = {
  title: 'Terms content',
  list: [
    {
      title: 'Privacy Policy',
      link: '/terms/privacy-policy'
    },
    {
      title: 'Terms and Conditions',
      link: '/terms/terms-and-conditions'
    },
    {
      title: 'Copyright',
      link: '/terms/copyright'
    },
    {
      title: 'Disclaimer',
      link: '/terms/disclaimer'
    }
  ]
}

const config = { ...theme, integ } as Config
export default config
