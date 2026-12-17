// A QR code of a text, as one path, dark on light in both themes.
import { encode } from "uqr"

/** The QR's dark modules as one SVG path, one unit square each. */
const pathOf = (data: readonly (readonly boolean[])[]): string =>
  data.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ""))).join("")

/** The QR code of `text`, described to a screen reader by `label`. */
export function Qr({ text, label }: { readonly text: string; readonly label: string }) {
  const qr = encode(text, { border: 2 })
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${qr.size} ${qr.size}`}
      shapeRendering="crispEdges"
      className="size-48 rounded-lg bg-qr-paper text-qr-ink"
    >
      <path d={pathOf(qr.data)} fill="currentColor" />
    </svg>
  )
}
