// El editor de recetas: el texto pegado, los datos, los ingredientes en filas y los pasos en tarjetas.
export const editor = {
  head: "flex flex-wrap items-center gap-2",
  paste: "my-3 rounded-[10px] bg-muted p-3.5",
  pasteList:
    "my-1.5 list-disc pl-4.5 text-muted-foreground [&_code]:rounded-sm [&_code]:bg-background [&_code]:px-1.25",
  pasteActs: "mt-3 flex flex-wrap items-center gap-3.5",
  name: "h-auto rounded-none border-0 border-b px-0 py-1 font-heading text-[26px] font-semibold shadow-none focus-visible:ring-0 md:text-[26px]",
  fields: "mt-3.5 mb-1.5 flex flex-wrap items-center gap-x-4.5 gap-y-2 text-muted-foreground",
  category: "w-36",
  row: "grid grid-cols-[60px_44px_1fr_32px] items-center gap-2.5 py-1.5 md:grid-cols-[74px_58px_1fr_32px]",
  pick: "flex min-w-0 items-center gap-1.5",
  amount: "w-full",
  toTaste: "col-span-2 text-muted-foreground",
  fresh:
    "mb-1.5 flex flex-wrap items-center gap-2 rounded-lg bg-muted px-2.5 py-2 text-muted-foreground md:ml-33",
  freshName: "w-44 bg-background",
  more: "mt-1",
  card: "my-2.5 rounded-xl border bg-background px-4 py-3.5",
  cardOver: "outline-2 -outline-offset-2 outline-primary",
  cardHead: "flex items-center gap-2",
  grip: "inline-flex cursor-grab py-0.5 text-muted-foreground/60 hover:text-muted-foreground [&>svg]:size-4",
  number:
    "grid size-6 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-semibold text-primary",
  stepText: "min-w-0 flex-1",
  cardMore: "mt-2 flex flex-wrap items-center gap-x-4.5 gap-y-2 text-[13px] text-muted-foreground",
  warn: "text-bad",
} as const
