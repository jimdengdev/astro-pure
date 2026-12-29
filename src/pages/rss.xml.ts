import type { AstroGlobal } from 'astro'
import { blogRss } from '@/lib/blog-rss'

export const prerender = true

export const GET = (context: AstroGlobal) => blogRss('en', context)
