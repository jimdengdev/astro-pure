/**
 * Same-origin JSON endpoint for the footer's live Umami stats.
 * Uses the read-only public share API; never exposes admin credentials.
 */
import { getSiteStats } from '@/lib/umami'

export const prerender = false

export async function GET() {
  const stats = await getSiteStats()

  if (!stats) {
    return new Response(JSON.stringify({ pageviews: null, visitors: null }), {
      status: 503,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
      }
    })
  }

  return new Response(JSON.stringify(stats), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      // Short CDN cache; client fetches with no-store and getSiteStats caches 2 min in memory.
      'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120'
    }
  })
}
