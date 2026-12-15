// Pasting a recipe as text: how to write it, what was read from it, and passing it to the form.
import { Button } from "@/components/ui/button"
import type { Plan } from "@/core/model"
import { newIngredientCount, readRecipe } from "@/core/recipe-text"
import type { Draft } from "@/core/recipes"
import { TextArea } from "../controls"

const LIST =
  "list-disc pl-4.5 text-muted-foreground [&_code]:rounded-sm [&_code]:bg-card [&_code]:px-1.25"

export function Paste({
  plan,
  text,
  onText,
  onUse,
}: {
  readonly plan: Plan
  readonly text: string
  readonly onText: (s: string) => void
  readonly onUse: (d: Draft) => void
}) {
  const reading = readRecipe(text, plan)
  const fresh = newIngredientCount(reading)
  const review = reading.warnings.length - fresh
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-muted p-3.5">
      <b>Pegar una receta</b>
      <ul className={LIST}>
        <li>Primera línea: el nombre.</li>
        <li>
          Ingredientes: una línea cada uno, con la cantidad adelante:{" "}
          <code>2 atados de espinaca</code> o <code>- 200 g queso</code>. Una especia va sin
          cantidad: <code>- pimentón a gusto</code>. Los que no estén en el catálogo se ofrecen para
          crear.
        </li>
        <li>
          Pasos: numerados, <code>1. Picar la cebolla</code>. Si querés, agregá datos separados por
          coma o por <code>|</code>: <code>1. Hervir el agua | 10 min | solo | olla grande</code>.
          Si se adelanta: <code>1 día antes</code> (no el mismo día) o{" "}
          <code>hasta 3 meses antes</code>.
        </li>
        <li>Lo que no entienda queda marcado para que lo completes en el formulario.</li>
      </ul>
      <TextArea
        value={text}
        onValue={onText}
        spellCheck={false}
        aria-label="Receta como texto"
        placeholder={
          "Tarta de espinaca\n- 1 paquete de tapas\n- 2 atados de espinaca\n1. Hervir el agua | 2 min | olla grande"
        }
      />
      <div className="flex flex-wrap items-center gap-3.5">
        <Button onClick={() => onUse(reading.draft)}>Pasar al formulario</Button>
        {text.trim() && (
          <span className="text-muted-foreground">
            {reading.draft.ingredients.length} ingredientes
            {fresh > 0 && ` (${fresh} nuevos)`} y {reading.draft.steps.length} pasos reconocidos
            {review > 0 && <span className="text-bad">, {review} para revisar</span>}
          </span>
        )}
      </div>
      {reading.warnings.length > 0 && text.trim() && (
        <ul className={LIST}>
          {reading.warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
