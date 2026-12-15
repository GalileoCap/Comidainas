// The liking badge, read and changed.
import { useState } from "react"
import type { Entry } from "@/catalogue/entry"
import type { Liking } from "@/core/model"
import { Row } from "./layout"
import { LikingBadge } from "./liking"

function Change() {
  const [liking, setLiking] = useState<Liking>(2)
  return <LikingBadge liking={liking} onLiking={setLiking} />
}

export const entry: Entry = {
  tier: "standard",
  name: "Me gusta",
  use: "Cuánto gusta una receta, en un badge. En el editor es un botón: cada toque pasa al siguiente.",
  variants: [
    {
      name: "Los tres",
      about: "Poco en gris, normal claro, mucho en vino.",
      draw: () => (
        <Row gap="sm">
          <LikingBadge liking={1} />
          <LikingBadge liking={2} />
          <LikingBadge liking={3} />
        </Row>
      ),
    },
    { name: "Para cambiar", about: "Tocalo: poco, normal, mucho y de vuelta.", draw: Change },
  ],
}
