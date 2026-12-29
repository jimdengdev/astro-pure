export type { IntegrationUserConfig } from './integrations-config'
export type { ThemeUserConfig } from './theme-config'
export type { UserConfig as ConfigOutput, UserInputConfig as Config } from './user-config'

export type { IconsType } from '../libs/icons'

export interface SiteMeta {
  title: string
  description?: string
  ogImage?: string | undefined
  articleDate?: string | undefined
  /** Canonical path override (e.g. untranslated fallback pages point at the original) */
  canonicalPath?: string | undefined
  /** Emit robots noindex (fallback/duplicate pages) */
  noindex?: boolean | undefined
  /** hreflang alternates; omit to auto-derive for paired sections */
  alternates?: { lang: string; path: string }[] | undefined
  /** JSON-LD structured data object rendered in <head> */
  jsonLd?: Record<string, unknown> | undefined
}

export type CardListData = {
  title: string
  list: CardList
}

export type CardList = {
  title: string
  link?: string
  children?: CardList
}[]

export type TimelineEvent = {
  date: string
  content: string
}
