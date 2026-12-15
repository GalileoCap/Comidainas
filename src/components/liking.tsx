// How much a recipe is liked, as a badge: gray a little, plain normal, wine a lot.
import { HeartIcon } from "lucide-react"
import { LIKING } from "@/core/format"
import type { Liking } from "@/core/model"
import { cn } from "@/lib/cn"
import { PlainButton } from "./controls"
import { ACCENTED, PILL } from "./shared-looks"

const TONE: Readonly<Record<Liking, string>> = {
  1: "bg-muted text-muted-foreground",
  2: "bg-card",
  3: cn(ACCENTED, "border-primary/30"),
}

const NEXT: Readonly<Record<Liking, Liking>> = { 1: 2, 2: 3, 3: 1 }

/** The badge, which with `onLiking` is a button that steps to the next liking. */
export function LikingBadge({
  liking,
  onLiking,
}: {
  readonly liking: Liking
  readonly onLiking?: (l: Liking) => void
}) {
  const look = cn(PILL, "inline-flex items-center gap-1 whitespace-nowrap", TONE[liking])
  const body = (
    <>
      <HeartIcon className={cn("size-3.5", liking === 3 && "fill-current")} />
      Me gusta {LIKING[liking]}
    </>
  )
  if (onLiking === undefined) return <span className={look}>{body}</span>
  return (
    <PlainButton
      aria-label={`Me gusta ${LIKING[liking]}, tocá para cambiar`}
      title="Tocá para cambiar"
      className={cn(look, "hover:border-primary")}
      onClick={() => onLiking(NEXT[liking])}
    >
      {body}
    </PlainButton>
  )
}
