// Configuración: secciones angostas, filas de utensilios e ingredientes, y la grilla de personas.
export const settings = {
  text: "mb-3 max-w-xl text-muted-foreground",
  chips: "flex flex-wrap gap-1.5",
  diners: "grid max-w-xs grid-cols-[1fr_auto_auto] items-center gap-x-4 gap-y-1.5",
  utensils: "max-w-sm",
  row: "flex items-center gap-2 py-1",
  ingredient:
    "grid max-w-2xl grid-cols-[auto_1fr_32px] items-center gap-x-2.5 gap-y-1 border-b py-1.5 md:grid-cols-[1fr_auto_minmax(14rem,auto)_32px]",
  ingredientName: "flex min-w-0 items-center max-md:col-span-2",
  nameField:
    "min-w-0 flex-1 border-transparent bg-transparent px-1.5 shadow-none hover:border-input",
  food: "inline-flex items-center gap-1.5 text-muted-foreground max-md:col-span-2",
  /** On the phone the remove button goes up beside the name, and the fields get a line. */
  remove: "max-md:col-start-3 max-md:row-start-1",
  acts: "flex flex-wrap items-center gap-2.5",
  confirm: "mt-3 flex flex-wrap items-center gap-2.5 rounded-xl bg-bad-soft px-4 py-3",
} as const
