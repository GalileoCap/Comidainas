// The store's message at the bottom of the screen, with Deshacer when the change can be undone.
import type { Notice } from "@/effects/store"
import { undo } from "@/effects/store"
import { PlainButton } from "./controls"

export function NoticeBar({ notice }: { readonly notice: Notice | null }) {
  if (!notice) return null
  return (
    <output className="fixed bottom-20 left-1/2 z-40 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-lg bg-foreground px-3.5 py-2 text-background md:bottom-5">
      {notice.text}
      {notice.undo && (
        <PlainButton className="font-semibold text-primary-soft hover:underline" onClick={undo}>
          Deshacer
        </PlainButton>
      )}
    </output>
  )
}
