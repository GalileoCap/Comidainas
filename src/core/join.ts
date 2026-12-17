// The link that joins another device to a plan (A45, docs/plan-sync.md, La primera vez). The
// token goes after the "#", so it reaches no server log.
export const SITE = "https://comidainas.smplworks.net"
/** What starts the part of a join link after the site. */
export const JOIN = "#sumarse="
const TOKEN = /^[A-Za-z0-9_-]{43}$/

export const joinLink = (token: string): string => `${SITE}/${JOIN}${token}`

/** The token in a join link, or in one pasted alone. Null when the text holds none. */
export function tokenIn(text: string): string | null {
  const at = text.indexOf(JOIN)
  const token = (at < 0 ? text : text.slice(at + JOIN.length)).trim()
  return TOKEN.test(token) ? token : null
}

/** The token in the address the app opened at, when it is a join link. */
export const linkedToken = (hash: string): string | null =>
  hash.startsWith(JOIN) ? tokenIn(hash) : null
