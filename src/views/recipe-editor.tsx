// Editar o cargar una receta: pegada como texto o en el formulario, con ingredientes nuevos que se
// crean en el catálogo y pasos que se reordenan arrastrando. Un pedido no tiene ni ingredientes ni pasos.
import { useState } from "react"
import { DraftFields } from "@/components/editor/fields"
import { IngredientRows } from "@/components/editor/ingredients"
import { Paste } from "@/components/editor/paste"
import { StepCards } from "@/components/editor/steps"
import { Page, Section } from "@/components/layout"
import { recipeById } from "@/core/batches"
import type { Plan, RecipeId } from "@/core/model"
import { type Draft, draftOf, NEW_RECIPE, saveRecipe } from "@/core/recipes"
import { go } from "@/effects/location"
import { act, notify } from "@/effects/store"

export function RecipeEditor({
  plan,
  recipe,
}: {
  readonly plan: Plan
  readonly recipe: RecipeId | null
}) {
  const existing = recipe === null ? undefined : recipeById(plan, recipe)
  const [draft, setDraft] = useState<Draft>(() => (existing ? draftOf(existing) : NEW_RECIPE))
  const [pasting, setPasting] = useState(false)
  const [text, setText] = useState("")
  const save = (): void => {
    const saved = saveRecipe(plan, draft, existing ? existing.id : null)
    if (!saved.ok) {
      notify(`Falta cuánto pesa la unidad de ${saved.error.join(", ")}`)
      return
    }
    const [id, next] = saved.value
    act(() => next, existing ? "Receta guardada" : "Receta cargada")
    go({ screen: "recipes", recipe: id })
  }
  return (
    <Page
      header={{
        subtitle: existing ? "Editar receta" : "Nueva receta",
        acts: [
          ...(draft.kind === "order"
            ? []
            : [
                {
                  label: "Pegar texto",
                  tone: "outline" as const,
                  pressed: pasting,
                  press: () => setPasting(!pasting),
                },
              ]),
          {
            label: "Cancelar",
            tone: "outline",
            press: () => go({ screen: "recipes", recipe: existing ? existing.id : null }),
          },
          { label: "Guardar", press: save },
        ],
      }}
    >
      {pasting && draft.kind !== "order" && (
        <Paste
          plan={plan}
          text={text}
          onText={setText}
          onUse={(d) => {
            setDraft({ ...d, name: d.name || draft.name })
            setPasting(false)
          }}
        />
      )}
      <DraftFields
        plan={plan}
        draft={draft}
        onPatch={(patch) => setDraft((d) => ({ ...d, ...patch }))}
      />
      {draft.kind !== "order" && (
        <>
          <Section title="Ingredientes">
            <IngredientRows plan={plan} draft={draft} onDraft={setDraft} />
          </Section>
          <Section title="Pasos">
            <StepCards plan={plan} draft={draft} onDraft={setDraft} />
          </Section>
        </>
      )}
    </Page>
  )
}
