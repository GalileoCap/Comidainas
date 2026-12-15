// What every screen shares: the page, its title row and the notice under it.
export const layout = {
  shell: "grid h-dvh grid-rows-[1fr_auto] md:grid-cols-[210px_1fr] md:grid-rows-none",
  main: "min-w-0 overflow-auto",
  page: "mx-auto max-w-[920px] px-4.5 pt-7 pb-10 md:px-8 md:pt-11 md:pb-20",
  head: "flex flex-wrap items-baseline gap-2.5",
  title: "font-heading text-[32px] leading-tight font-semibold",
  muted: "text-muted-foreground",
  faint: "text-muted-foreground/60",
  grow: "flex-1",
  banner: "mt-4.5 flex flex-wrap items-center gap-2 rounded-xl bg-primary-soft px-4 py-3",
  problem: "flex flex-wrap items-center gap-2 bg-bad-soft px-4 py-2 text-bad",
  /** A word or a number after its icon. */
  iconText: "inline-flex items-center gap-1.5 [&>svg]:size-4",
  /** A small gray line under something. */
  note: "text-[13px] text-muted-foreground",
  /** An outline button that stays on while what it opens is open. */
  pressed: "aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary",
  section: "mt-7 mb-1.5 flex items-center gap-2 font-heading text-[19px] font-semibold",
} as const
