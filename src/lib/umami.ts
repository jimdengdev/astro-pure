import { analytics } from '@/site-config'

export interface SiteStats {
  pageviews: number
  visitors: number
}

const CACHE_TTL_MS = 2 * 60 * 1000
const FAILURE_BACKOFF_MS = 60 * 1000
const REQUEST_TIMEOUT_MS = 3_000

let cached: { stats: SiteStats; expiresAt: number } | null = null
let retryAfter = 0

function asCount(value: unknown): number | null {
  const count = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(count) && count >= 0 ? count : null
}

/**
 * 读取 Umami v2 的累计统计（全时段）。
 *
 * 使用网站公开的 shareId 换取短期 share token，只读访问 stats API，
 * 不依赖也不暴露管理员凭据。2 分钟内存缓存；请求失败时静默隐藏并在
 * 1 分钟后重试，不阻塞页面渲染。
 */
export async function getSiteStats(): Promise<SiteStats | null> {
  if (analytics.provider !== 'umami' || !analytics.shareId) return null

  const now = Date.now()
  if (cached && cached.expiresAt > now) return cached.stats
  if (now < retryAfter) return cached?.stats ?? null

  try {
    const shareRes = await fetch(
      `${analytics.serverUrl}/api/share/${encodeURIComponent(analytics.shareId)}`,
      { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) }
    )
    if (!shareRes.ok) throw new Error(`share request failed: HTTP ${shareRes.status}`)
    const share = (await shareRes.json()) as { websiteId?: string; token?: string }
    if (!share.websiteId || !share.token) throw new Error('invalid share response')

    const params = new URLSearchParams({ startAt: '0', endAt: String(Date.now()) })
    const statsRes = await fetch(
      `${analytics.serverUrl}/api/websites/${encodeURIComponent(share.websiteId)}/stats?${params}`,
      {
        headers: { Accept: 'application/json', 'x-umami-share-token': share.token },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      }
    )
    if (!statsRes.ok) throw new Error(`stats request failed: HTTP ${statsRes.status}`)
    const data = (await statsRes.json()) as {
      pageviews?: { value?: number }
      visitors?: { value?: number }
    }
    const pageviews = asCount(data.pageviews?.value)
    const visitors = asCount(data.visitors?.value)
    if (pageviews === null || visitors === null) throw new Error('invalid stats response')

    const stats = { pageviews, visitors }
    cached = { stats, expiresAt: Date.now() + CACHE_TTL_MS }
    retryAfter = 0
    return stats
  } catch (error) {
    retryAfter = Date.now() + FAILURE_BACKOFF_MS
    console.warn('[umami] failed to load site stats; stats will be hidden temporarily', error)
    return cached?.stats ?? null
  }
}
