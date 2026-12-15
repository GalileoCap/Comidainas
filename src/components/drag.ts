// Dragging: a recipe or a cooking to a day, plates from one meal to another, a step to its place.
// The kind travels in the data type, which a drop target can read while the drag passes over it.
import { type DragEvent, useState } from "react"

export type DragKind = "recipe" | "cooking" | "plates" | "step"

const TYPE = "application/x-comidainas-"

/** The props that make an element draggable, carrying `value`. */
export const dragFrom = (kind: DragKind, value: string) => ({
  draggable: true,
  onDragStart: (e: DragEvent<HTMLElement>): void => {
    e.stopPropagation()
    e.dataTransfer.setData(TYPE + kind, value)
    e.dataTransfer.effectAllowed = "move"
  },
})

/** A drop target for `kinds`, and whether a drag it takes is over it now. */
export function useDrop(
  kinds: readonly DragKind[],
  onDrop: (kind: DragKind, value: string) => void,
) {
  const [over, setOver] = useState(false)
  const takes = (e: DragEvent<HTMLElement>): DragKind | undefined =>
    kinds.find((k) => e.dataTransfer.types.includes(TYPE + k))
  return {
    over,
    props: {
      onDragOver: (e: DragEvent<HTMLElement>): void => {
        if (!takes(e)) return
        e.preventDefault()
        e.stopPropagation()
        setOver(true)
      },
      onDragLeave: (e: DragEvent<HTMLElement>): void => {
        if (e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget)) return
        setOver(false)
      },
      onDrop: (e: DragEvent<HTMLElement>): void => {
        const kind = takes(e)
        setOver(false)
        if (!kind) return
        e.preventDefault()
        e.stopPropagation()
        onDrop(kind, e.dataTransfer.getData(TYPE + kind))
      },
    },
  }
}
