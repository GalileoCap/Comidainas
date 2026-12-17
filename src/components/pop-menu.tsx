// A card, a row or a chip that opens a menu about itself. The anchor is a div acting as a button,
// so it can hold buttons of its own and receive drops.

import { type ComponentProps, type MouseEvent, type ReactNode, useState } from "react"
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover"
import { cn } from "@/lib/cn"
import { PlainButton } from "./controls"
import { ACCENTED } from "./shared-looks"

/** A click handler for a button inside an anchor, so the click does not also open the menu. */
export const alone =
  (f: () => void) =>
  (e: MouseEvent): void => {
    e.stopPropagation()
    f()
  }

export function PopMenu({
  label,
  renderMenu,
  wide,
  children,
  className,
  ...rest
}: Omit<ComponentProps<"div">, "children"> & {
  readonly label: string
  /** The menu's content, given the function that closes it. */
  readonly renderMenu: (close: () => void) => ReactNode
  /** A taller menu with a MenuList that scrolls between a fixed MenuHead and MenuFoot. */
  readonly wide?: boolean
  readonly children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- the anchor holds buttons of its own, which a button cannot
          role="button"
          tabIndex={0}
          aria-label={label}
          aria-haspopup="dialog"
          aria-expanded={open}
          className={cn("cursor-pointer", className)}
          onClick={(e) => {
            // A menu inside another's anchor opens alone.
            e.stopPropagation()
            setOpen(!open)
          }}
          onKeyDown={(e) => {
            if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return
            e.preventDefault()
            e.stopPropagation()
            setOpen(!open)
          }}
          {...rest}
        >
          {children}
        </div>
      </PopoverAnchor>
      <PopoverContent
        align="start"
        collisionPadding={8}
        className={cn(
          "w-[min(20rem,calc(100vw-1rem))] gap-0.5 text-body",
          // Every menu has the same padding, so no content can reach the edge. A wide menu's head
          // and foot reach it on their own.
          "p-3",
          wide
            ? "max-h-[min(35rem,var(--radix-popover-content-available-height))] overflow-hidden"
            : "relative max-h-[min(70vh,var(--radix-popover-content-available-height))] overflow-auto",
        )}
        // The menu is a portal, but React still bubbles its events to the anchor.
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        {renderMenu(() => setOpen(false))}
      </PopoverContent>
    </Popover>
  )
}

export function MenuTitle({ children }: { readonly children: ReactNode }) {
  return <div className="flex items-center px-2 pb-1 font-semibold">{children}</div>
}

/** A row of the menu that acts. `on` marks the option already chosen. */
export function MenuItem({
  on,
  className,
  ...props
}: ComponentProps<"button"> & { readonly on?: boolean }) {
  return (
    <PlainButton
      className={cn(
        "flex w-full items-center justify-between gap-3 rounded-md px-2 py-2",
        on ? ACCENTED : "hover:bg-muted",
        className,
      )}
      {...props}
    />
  )
}

export function MenuSep() {
  return <div className="my-1.5 border-t" />
}

/** A row of the menu that shows something, with what it shows spread to both ends. */
export function MenuLine({
  quiet,
  children,
}: {
  readonly quiet?: boolean
  readonly children: ReactNode
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 px-2 py-1.5",
        quiet && "text-muted-foreground",
      )}
    >
      {children}
    </div>
  )
}

/** The parts of a wide menu: a head that stays, a list that scrolls, a foot that stays. */
export function MenuHead({ children }: { readonly children: ReactNode }) {
  return <div className="-mx-3 -mt-3 border-b px-4 pt-4 pb-2.5">{children}</div>
}

export function MenuList({ children }: { readonly children: ReactNode }) {
  return <div className="relative -mx-3 min-h-0 overflow-auto px-2.5 pt-1.5 pb-2.5">{children}</div>
}

export function MenuFoot({ children }: { readonly children: ReactNode }) {
  return <div className="-mx-3 -mb-3 border-t px-2.5 py-1.5 text-muted-foreground">{children}</div>
}

/** A small gray heading inside a menu's list. */
export function MenuGroup({ children }: { readonly children: ReactNode }) {
  return <div className="px-2 pt-2.5 pb-0.5 text-xs text-muted-foreground">{children}</div>
}
