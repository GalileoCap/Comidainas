// Every catalogue entry in the tree, found by its file name, and the search over them (A23).
import type { Entry } from "./entry"

export type Listed = {
  /** The file's base name: `card` for `card.catalog.tsx`. `scripts/catalogue.ts` keeps it unique. */
  readonly slug: string
  readonly file: string
  readonly entry: Entry
}

const FOUND = import.meta.glob<Entry>("/src/**/*.catalog.tsx", { eager: true, import: "entry" })

const slugOf = (file: string): string =>
  file.slice(file.lastIndexOf("/") + 1).replace(".catalog.tsx", "")

export const ENTRIES: readonly Listed[] = Object.entries(FOUND)
  .map(([file, entry]) => ({ slug: slugOf(file), file: file.slice(1), entry }))
  .toSorted((a, b) => a.entry.name.localeCompare(b.entry.name, "es"))

const words = ({ slug, entry }: Listed): string =>
  [slug, entry.name, entry.use, ...entry.variants.flatMap((v) => [v.name, v.about])]
    .join(" ")
    .toLowerCase()

/** The entries holding every word of `query`, in any order. An empty query holds them all. */
export function search(query: string): readonly Listed[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
  return ENTRIES.filter((one) => terms.every((t) => words(one).includes(t)))
}
