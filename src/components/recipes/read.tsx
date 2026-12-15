// A recipe to read: its hero in the recipe's color with its numbers, the ingredients and utensils,
// and the steps with what each waits for, uses, and how early it can be done.

import { CalendarDaysIcon, CircleDotIcon, ClockIcon, HeartIcon, PencilIcon } from "lucide-react"
import type { ReactNode } from "react"
import { aheadText, LIKING, quantity, timeText } from "@/core/format"
import { activeMinutes, recipeMinutes, stepDeps } from "@/core/kitchen"
import type { Plan, Recipe, Step } from "@/core/model"
import { go } from "@/effects/location"
import { cn } from "@/lib/cn"
import { StepNumber, Tag } from "../card"
import { PageHead, Section, Text } from "../layout"
import { tint } from "../tint"

/** What a step adds to its text: what it waits for, what it uses, and how early it can be done. */
function stepNote(plan: Plan, steps: readonly Step[], i: number): string {
  const s = steps[i]
  if (!s) return ""
  const deps = stepDeps(steps, i)
  const order =
    i > 0 && deps.length === 0
      ? "en paralelo con el anterior"
      : deps.length > 1 || (deps.length === 1 && deps[0] !== i - 1)
        ? `después del ${deps.map((j) => j + 1).join(" y ")}`
        : ""
  return [
    order,
    s.ingredients
      .flatMap((x) => {
        const known = plan.ingredients[x]
        return known ? [known.name.toLowerCase()] : []
      })
      .join(", "),
    aheadText(s.ahead),
    s.utensils.join(", "),
  ]
    .filter(Boolean)
    .join(" · ")
}

/** A line of a list under a heading, with a line under it: an amount and a name, or a step. */
function Ruled({ step, children }: { readonly step?: boolean; readonly children: ReactNode }) {
  return (
    <div
      className={cn(
        "grid border-b",
        step ? "grid-cols-[30px_1fr_auto] gap-3.5 py-3.5" : "grid-cols-[80px_1fr] py-2.25",
      )}
    >
      {children}
    </div>
  )
}

export function RecipeRead({ plan, recipe: r }: { readonly plan: Plan; readonly recipe: Recipe }) {
  const utensils = [...new Set(r.steps.flatMap((s) => s.utensils))].toSorted()
  return (
    <div style={tint(plan, r.id)}>
      <div className="border-t-6 border-(--c) bg-linear-to-b from-[color-mix(in_srgb,var(--c)_12%,var(--background))] to-background px-4 pt-5 pb-3.5 md:px-13 md:pt-11 md:pb-7">
        <PageHead
          header={{
            eyebrow: `${r.kind === "snack" ? "Snack" : "Comida"}, ${r.category}`,
            title: r.name,
            acts: [
              {
                label: "Editar",
                icon: PencilIcon,
                tone: "outline",
                press: () => go({ screen: "recipe-edit", recipe: r.id }),
              },
            ],
            facts: [
              {
                icon: CircleDotIcon,
                figure: String(r.plates),
                after: r.kind === "snack" ? "porciones" : "platos",
              },
              { icon: CalendarDaysIcon, figure: String(r.keepsDays), after: "días" },
              {
                icon: ClockIcon,
                figure: timeText(recipeMinutes(r, plan.utensils), activeMinutes(r.steps)),
              },
              { icon: HeartIcon, before: "me gusta", figure: LIKING[r.liking] },
            ],
          }}
        />
      </div>
      <div className="grid gap-5 px-4 pb-10 @3xl:grid-cols-[270px_1fr] @3xl:gap-12 md:px-13 md:pt-4 md:pb-15">
        <div className="flex flex-col gap-5">
          <Section title="Ingredientes">
            <div>
              {r.ingredients.map((i) => {
                const ing = plan.ingredients[i.ingredient]
                return (
                  <Ruled key={i.ingredient}>
                    <b className="font-semibold tabular-nums">{quantity(ing, i.amount)}</b>
                    <span>
                      {ing ? ing.name : i.ingredient}
                      {ing?.incomplete && (
                        <Tag title="Falta cargar su nutrición y su precio">incompleto</Tag>
                      )}
                    </span>
                  </Ruled>
                )
              })}
            </div>
          </Section>
          <Section title="Utensilios">
            <Text tone="muted">{utensils.length > 0 ? utensils.join(", ") : "Ninguno"}</Text>
          </Section>
        </div>
        <Section title="Pasos">
          <div>
            {r.steps.map((s, i) => {
              const note = stepNote(plan, r.steps, i)
              return (
                <Ruled key={i} step>
                  <StepNumber n={i + 1} tinted />
                  <span>
                    {s.text}
                    {note && <small className="block text-muted-foreground">{note}</small>}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-xs whitespace-nowrap [&>svg]:size-3.5",
                      s.passive ? "text-cook-ink" : "text-muted-foreground",
                    )}
                  >
                    <ClockIcon />
                    {s.minutes} min{s.passive && ", solo"}
                  </span>
                </Ruled>
              )
            })}
          </div>
        </Section>
      </div>
    </div>
  )
}
