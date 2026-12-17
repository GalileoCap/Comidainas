// Copying text for the owner to paste elsewhere.
import { err, ok, type Result } from "@/core/result"

/**
 * Puts `text` on the clipboard. The browser may refuse, as one without permission does.
 * @effects writes the clipboard
 */
export async function copyText(text: string): Promise<Result<null, "refused">> {
  try {
    await navigator.clipboard.writeText(text)
    return ok(null)
  } catch {
    return err("refused")
  }
}
