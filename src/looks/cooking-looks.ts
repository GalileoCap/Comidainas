// The cooking mode: the steps in a column, the alarms and the ingredients on a dark side.
export const cooking = {
  overlay:
    "fixed inset-0 z-20 overflow-auto bg-background md:grid md:grid-cols-[1fr_320px] md:grid-rows-[auto_1fr] md:overflow-hidden",
  bar: "sticky top-0 z-10 flex flex-wrap items-center gap-2.5 border-b bg-background px-4 py-2.5 md:col-span-2 md:gap-4 md:px-6 md:py-3",
  clock: "text-[22px] font-semibold tabular-nums",
  progress: "h-1.5 min-w-20 flex-1 overflow-hidden rounded-full bg-muted",
  fill: "h-full bg-primary",
  steps: "px-4 pt-3.5 pb-24 md:overflow-auto md:px-12 md:pt-5 md:pb-32",
  step: "grid w-full grid-cols-[56px_1fr] gap-3 py-3 text-[17px] text-muted-foreground/50",
  now: "text-2xl font-medium text-foreground",
  done: "line-through",
  time: "pt-1 text-[13px] tabular-nums",
  note: "block text-[13px] font-normal",
  noteNow: "text-muted-foreground",
  prep: "mt-2.5 md:ml-17 md:columns-2",
  prepHead: "mt-3 mb-1.5 text-[13px] font-medium text-muted-foreground first:mt-0",
  bottom:
    "fixed right-0 bottom-0 left-0 flex gap-2.5 bg-linear-to-b from-transparent to-background to-30% px-4 py-3 md:right-80 md:px-12 md:py-4",
  side: "bg-[#1c1c1e] px-4 pt-5 pb-24 text-[#e5e5ea] md:overflow-auto md:p-5.5",
  sideHead: "mb-2 text-[13px] font-medium text-[#8e8e93]",
  sideBlock: "mb-5.5",
  hint: "text-[#8e8e93]",
  timer:
    "grid grid-cols-[1fr_auto_auto_auto] items-center gap-1.5 border-b border-[#2c2c2e] py-1.5",
  left: "min-w-10 text-right font-medium text-[#ffd60a] tabular-nums",
  due: "text-[#ff453a]",
  dark: "h-auto rounded-sm bg-[#2c2c2e] px-1.5 text-xs leading-[18px] text-[#e5e5ea] hover:bg-[#3a3a3c]",
  form: "flex items-center gap-1.5",
  field: "min-w-0 flex-1 border-0 bg-[#2c2c2e] text-white",
  minutes: "w-14 border-0 bg-[#2c2c2e] text-white",
  item: "py-0.5",
  alarms:
    "fixed top-[70px] right-3 left-3 z-30 flex flex-col gap-2 md:right-auto md:left-1/2 md:-translate-x-1/2",
  alarm:
    "flex items-center gap-2.5 rounded-[10px] bg-[#ff9f0a] py-2.5 pr-3 pl-4 font-semibold text-foreground shadow-xl [&>svg]:size-4",
} as const
