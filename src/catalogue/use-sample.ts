// The sample plan as the catalogue holds it, and today, for the entries that draw with them.
import type { Day } from "@/core/days"
import type { Plan } from "@/core/model"
import { useToday } from "@/effects/clock"
import { useStore } from "@/effects/store"

export function useSample(): { readonly plan: Plan; readonly today: Day } {
  return { plan: useStore().plan, today: useToday() }
}

/** A press that does nothing, for a piece shown alone. */
export const NOTHING = (): void => undefined
