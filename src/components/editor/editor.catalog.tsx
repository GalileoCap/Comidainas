// The recipe editor's pieces over a draft of the sample's tarta: its data, ingredients, steps and
// the pasted text.
import { useState } from "react"
import type { Entry } from "@/catalogue/entry"
import { TARTA } from "@/catalogue/sample"
import { useSample } from "@/catalogue/use-sample"
import { recipeById } from "@/core/batches"
import { type Draft, draftOf, NEW_RECIPE } from "@/core/recipes"
import { DraftFields } from "./fields"
import { IngredientRows } from "./ingredients"
import { Paste } from "./paste"
import { StepCards } from "./steps"

function useDraft(): [Draft, (d: Draft) => void] {
  const { plan } = useSample()
  const tarta = recipeById(plan, TARTA)
  return useState<Draft>(() => (tarta ? draftOf(tarta) : NEW_RECIPE))
}

function Fields() {
  const { plan } = useSample()
  const [draft, setDraft] = useDraft()
  return <DraftFields plan={plan} draft={draft} onPatch={(p) => setDraft({ ...draft, ...p })} />
}

function Ingredients() {
  const { plan } = useSample()
  const [draft, setDraft] = useDraft()
  return <IngredientRows plan={plan} draft={draft} onDraft={setDraft} />
}

function Steps() {
  const { plan } = useSample()
  const [draft, setDraft] = useDraft()
  return <StepCards plan={plan} draft={draft} onDraft={setDraft} />
}

function Pasted() {
  const { plan } = useSample()
  const [text, setText] = useState("Budín\n- 3 banana\n- 1 cda de miel\n1. Pisar | 5 min | bowl")
  return <Paste plan={plan} text={text} onText={setText} onUse={() => setText("")} />
}

export const entry: Entry = {
  tier: "special",
  name: "Editor de recetas",
  use: "Las partes del editor: los datos de la receta con su nombre grande, las filas de ingredientes (uno nuevo se crea en el catálogo), los pasos como líneas que se reordenan arrastrando y se editan en un diálogo, y el texto pegado con lo que se entendió.",
  variants: [
    { name: "Datos", about: "Tipo, categoría, gusto, rinde, duración y tiempo.", draw: Fields },
    { name: "Ingredientes", about: "Con una especia a gusto.", draw: Ingredients },
    {
      name: "Pasos",
      about:
        "Una línea por paso: arrastrá la agarradera para reordenar, tocá el paso para editarlo en un diálogo.",
      draw: Steps,
    },
    { name: "Pegar texto", about: "Con un ingrediente nuevo para revisar.", draw: Pasted },
  ],
}
