// Hoy: cards for the meals, the cooking, the shopping and the fridge.
export const today = {
  cards: "mt-7 grid gap-4 md:grid-cols-2",
  card: "min-w-0 rounded-2xl border bg-background px-5.5 pt-4.5 pb-5",
  wide: "md:col-span-2",
  clickable: "hover:border-foreground/25",
  short: "border-[#f1c2c8] bg-bad-soft",
  cook: "border-cook-line bg-cook",
  label:
    "mb-3 flex items-center gap-1.5 text-sm font-semibold text-muted-foreground [&>svg]:size-4 [&>svg]:text-primary",
  cookLabel: "mb-0 text-cook-ink [&>svg]:text-cook-ink",
  plate: "flex items-center gap-1.5 py-0.5 text-[19px] font-medium",
  missing: "inline-flex items-center gap-1 text-xs font-semibold text-bad [&>svg]:size-3.5",
  row: "flex items-center gap-3 py-1.5",
  rowMain: "flex min-w-0 flex-1 items-center gap-1.5",
  ahead:
    "mt-1.5 border-t border-cook-line pt-2 text-muted-foreground [&_b]:font-medium [&_b]:text-foreground",
  cookHead: "mb-1.5 flex flex-wrap items-center gap-3.5",
  expiring: "text-bad",
  nav: "text-lg",
} as const
