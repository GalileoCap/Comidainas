// The catalogue gate (A23): every component src/components exports (a capitalized name, not a
// CONSTANT), the special ones included,
// is imported by a `.catalog.tsx` entry; every entry exports `entry`; no two entries share a slug.
// Usage: node scripts/catalogue.ts [ROOT]
import { readdirSync, readFileSync } from "node:fs"
import { basename, dirname, join, relative, resolve } from "node:path"

const root = resolve(process.argv[2] ?? ".")
const src = join(root, "src")

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)],
  )

const files = walk(src)
const entries = files.filter((f) => f.endsWith(".catalog.tsx"))
const components = files.filter(
  (f) =>
    f.startsWith(join(src, "components")) &&
    f.endsWith(".tsx") &&
    !f.startsWith(join(src, "components", "ui")) &&
    !f.endsWith(".catalog.tsx") &&
    !f.endsWith(".test.tsx"),
)

/** The file an import names, from the file that imports it. */
function resolveImport(from: string, spec: string): string | null {
  const base = spec.startsWith("@/")
    ? join(src, spec.slice(2))
    : spec.startsWith(".")
      ? join(dirname(from), spec)
      : null
  if (base === null) return null
  return [`${base}.tsx`, `${base}.ts`, base].find((f) => files.includes(f)) ?? null
}

const IMPORT = /import\s+(?:type\s+)?\{([^}]*)\}\s+from\s+["']([^"']+)["']/g
const shown = new Set<string>()
for (const e of entries) {
  for (const [, names, spec] of readFileSync(e, "utf8").matchAll(IMPORT)) {
    const file = resolveImport(e, spec ?? "")
    if (file === null) continue
    for (const n of (names ?? "").split(",")) {
      const name = n
        .trim()
        .replace(/^type\s+/, "")
        .split(/\s+as\s+/)[0]
      if (name) shown.add(`${file}:${name}`)
    }
  }
}

const EXPORT = /^export\s+(?:function|const)\s+([A-Z][a-z]\w*)/gm
const problems: string[] = []
for (const c of components) {
  for (const [, name] of readFileSync(c, "utf8").matchAll(EXPORT)) {
    if (!shown.has(`${c}:${name}`))
      problems.push(`${relative(root, c)}: ${name} has no catalogue entry that imports it`)
  }
}

const slugs = new Map<string, string>()
for (const e of entries) {
  const slug = basename(e, ".catalog.tsx")
  const other = slugs.get(slug)
  if (other !== undefined)
    problems.push(`${relative(root, e)}: the slug "${slug}" is taken by ${relative(root, other)}`)
  slugs.set(slug, e)
  if (!/^export const entry\b/m.test(readFileSync(e, "utf8")))
    problems.push(`${relative(root, e)}: an entry file exports \`entry\``)
}

for (const p of problems) console.error(`catalogue: ${p}`)
if (problems.length > 0) process.exit(1)
console.log(`catalogue: ${components.length} component files, ${entries.length} entries, all shown`)
