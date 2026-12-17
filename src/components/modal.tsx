// A window over the screen for editing one thing: its title, its fields and a foot with what
// closes it. Every dialog of the app goes through it, so they all share one frame (A40).
import type { ReactNode } from "react"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export function Modal({
  open,
  onClose,
  title,
  description,
  foot,
  children,
}: {
  readonly open: boolean
  readonly onClose: () => void
  readonly title: string
  /** A line under the title, for what the fields cannot say. */
  readonly description?: string
  /** What goes at the bottom right, such as Listo in a ModalClose. */
  readonly foot?: ReactNode
  readonly children: ReactNode
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => o || onClose()}>
      {open && (
        <DialogContent {...(description === undefined && { "aria-describedby": undefined })}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description !== undefined && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>
          {children}
          {foot !== undefined && <DialogFooter>{foot}</DialogFooter>}
        </DialogContent>
      )}
    </Dialog>
  )
}

/** A control of the foot that closes the window when used. */
export function ModalClose({ children }: { readonly children: ReactNode }) {
  return <DialogClose asChild>{children}</DialogClose>
}
