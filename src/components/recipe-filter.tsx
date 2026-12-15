// Finding a recipe: a search over names, categories and ingredients, the kind, and on request the
// time, the yield and an ingredient. Used in Recetas, the drawer of the week and "+ Cocinar",
// whose menu focuses the search box as it opens.

import { ListFilterIcon } from "lucide-react"
import { useState } from "react"
import type { Plan, RecipeKind } from "@/core/model"
import { type RecipeFilter, usedIngredients } from "@/core/search"
import { cn } from "@/lib/cn"
import { Chip, type Option, PlainButton, SearchField, SelectField } from "./controls"
import { ACCENTED } from "./shared-looks"

const KINDS: readonly [RecipeKind | "all", string][] = [
  ["all", "Todas"],
  ["meal", "Comidas"],
  ["snack", "Snacks"],
  ["order", "Pedidos"],
]
const ANY = ""
const TIMES: readonly Option[] = [
  [ANY, "Cualquier tiempo"],
  ["30", "Hasta 30 min"],
  ["60", "Hasta 1 h"],
  ["90", "Hasta 1 h 30"],
]
const YIELDS: readonly Option[] = [
  [ANY, "Rinda lo que rinda"],
  ["2", "2 platos o más"],
  ["4", "4 o más"],
  ["6", "6 o más"],
]

const numberOrNull = (v: string): number | null => (v === ANY ? null : Number(v))
const shown = (n: number | null): string => (n === null ? ANY : String(n))

export function RecipeFilterBox({
  plan,
  value,
  onValue,
  onEnter,
}: {
  readonly plan: Plan
  readonly value: RecipeFilter
  readonly onValue: (f: RecipeFilter) => void
  /** Enter in the search box: choose the first recipe found. */
  readonly onEnter?: () => void
}) {
  const [more, setMore] = useState(false)
  const active = [value.maxMinutes, value.minPlates, value.ingredient].filter(
    (x) => x !== null,
  ).length
  const set = (patch: Partial<RecipeFilter>): void => onValue({ ...value, ...patch })
  const ingredients: readonly Option[] = [
    [ANY, "Con cualquier ingrediente"],
    ...usedIngredients(plan).map(([id, name]): Option => [id, `Con ${name.toLowerCase()}`]),
  ]
  return (
    <div className="mb-2.5 flex flex-col gap-2">
      <div className="flex gap-1.5">
        <SearchField
          value={value.text}
          onValue={(text) => set({ text })}
          label="Buscar recetas"
          title="Busca en nombres, categorías e ingredientes"
          onEnter={onEnter}
        />
        <PlainButton
          title="Más filtros"
          aria-pressed={more || active > 0}
          className={cn(
            "inline-flex items-center gap-1 rounded-lg border px-2",
            more || active > 0 ? cn("border-primary", ACCENTED) : "bg-card",
          )}
          onClick={() => setMore(!more)}
        >
          <ListFilterIcon className="size-4" />
          {active > 0 && active}
        </PlainButton>
      </div>
      <div className="flex flex-wrap gap-1">
        {KINDS.map(([k, t]) => (
          <Chip key={k} on={value.kind === k} onClick={() => set({ kind: k })}>
            {t}
          </Chip>
        ))}
      </div>
      {more && (
        <div className="grid grid-cols-2 gap-1.5">
          <SelectField
            label="Tiempo"
            value={shown(value.maxMinutes)}
            options={TIMES}
            onValue={(v) => set({ maxMinutes: numberOrNull(v) })}
          />
          <SelectField
            label="Platos"
            value={shown(value.minPlates)}
            options={YIELDS}
            onValue={(v) => set({ minPlates: numberOrNull(v) })}
          />
          <SelectField
            label="Ingrediente"
            className="col-span-2"
            value={value.ingredient === null ? ANY : value.ingredient}
            options={ingredients}
            onValue={(v) => set({ ingredient: v === ANY ? null : ingredientOf(plan, v) })}
          />
        </div>
      )}
    </div>
  )
}

/** The catalog's id for a value the select gave back. */
const ingredientOf = (plan: Plan, v: string) =>
  usedIngredients(plan).find(([id]) => id === v)?.[0] ?? null
