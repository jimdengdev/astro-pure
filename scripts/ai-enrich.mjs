#!/usr/bin/env node
/**
 * AI enrichment for blog posts: fill missing `aiSummary` frontmatter and
 * generate English translations (`<slug>-en.md`) for Chinese posts that do
 * not have one yet. Results are committed as files; nothing runs at build
 * or request time.
 *
 * Usage:
 *   AI_API_KEY=... AI_MODEL=... node scripts/ai-enrich.mjs [--dry-run]
 *   AI_BASE_URL defaults to https://api.openai.com/v1 (any OpenAI-compatible
 *   endpoint works, e.g. OpenRouter / Inferaft / Cloudflare Workers AI).
 *
 * Existing summaries and translations are never overwritten; delete the
 * field/file first if you want a regeneration.
 */
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const BLOG_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'content', 'blog')
const DRY_RUN = process.argv.includes('--dry-run')
const BASE_URL = (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '')
const API_KEY = process.env.AI_API_KEY
const MODEL = process.env.AI_MODEL

const parsePost = (file) => {
  const raw = readFileSync(join(BLOG_DIR, file), 'utf8')
  const match = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
  if (!match) return null
  const [, frontmatter, body] = match
  const field = (name) => frontmatter.match(new RegExp(`^${name}:\\s*['"]?(.*?)['"]?\\s*$`, 'm'))?.[1]
  return {
    file,
    raw,
    frontmatter,
    body,
    title: field('title') || file,
    draft: /^draft:\s*true/m.test(frontmatter),
    isEnglish: /^(en|english)$/i.test(field('language') || ''),
    link: field('link'),
    hasSummary: /^aiSummary:/m.test(frontmatter)
  }
}

const slugOf = (post) => post.link || post.file.replace(/\.(md|mdx)$/, '')

async function chat(system, user) {
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${API_KEY}` },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user }
      ],
      temperature: 0.3
    })
  })
  if (!res.ok) throw new Error(`AI API ${res.status}: ${(await res.text()).slice(0, 300)}`)
  const data = await res.json()
  return data.choices[0].message.content.trim()
}

const posts = readdirSync(BLOG_DIR)
  .filter((f) => /\.(md|mdx)$/.test(f))
  .map(parsePost)
  .filter((p) => p && !p.draft)

const englishSlugs = new Set(posts.filter((p) => p.isEnglish).map(slugOf))
const needSummary = posts.filter((p) => !p.hasSummary)
const needTranslation = posts.filter((p) => !p.isEnglish && !englishSlugs.has(slugOf(p)))

console.log(`Published posts: ${posts.length}`)
console.log(`Missing aiSummary: ${needSummary.map((p) => p.file).join(', ') || 'none'}`)
console.log(`Missing English translation: ${needTranslation.map((p) => p.file).join(', ') || 'none'}`)
if (DRY_RUN) process.exit(0)
if (!needSummary.length && !needTranslation.length) process.exit(0)
if (!API_KEY || !MODEL) {
  console.error('Set AI_API_KEY and AI_MODEL (and optionally AI_BASE_URL) first.')
  process.exit(1)
}

for (const post of needSummary) {
  const lang = post.isEnglish ? 'English' : 'Chinese'
  const summary = await chat(
    `You write concise blog TL;DRs. Reply with only the summary, 2-3 sentences, in ${lang}. No preamble.`,
    `Title: ${post.title}\n\n${post.body.slice(0, 12000)}`
  )
  const updated = post.raw.replace(
    /^---\n([\s\S]*?)\n---/,
    (_, fm) => `---\n${fm}\naiSummary: '${summary.replace(/'/g, "''")}'\n---`
  )
  writeFileSync(join(BLOG_DIR, post.file), updated)
  console.log(`summary -> ${post.file}`)
}

for (const post of needTranslation) {
  const slug = slugOf(post)
  const target = `${slug}-en.md`
  if (existsSync(join(BLOG_DIR, target))) continue
  const translated = await chat(
    [
      'Translate this Chinese blog post into natural English, completely, without abridging.',
      'Keep code blocks, commands, URLs, image links and config verbatim (code comments may be translated).',
      'Output only the translated Markdown file, including frontmatter:',
      'title/description translated (description at most 160 characters), publishDate/updatedDate/heroImage/series unchanged,',
      'tags translated to lowercase English, draft: false, language: \'English\',',
      `link: '${slug}', and an aiSummary field with a 2-3 sentence English summary.`
    ].join(' '),
    post.raw
  )
  writeFileSync(join(BLOG_DIR, target), translated.endsWith('\n') ? translated : translated + '\n')
  console.log(`translation -> ${target}`)
}
