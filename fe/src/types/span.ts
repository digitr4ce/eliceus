import type { FromSpanSelection, Timestamped } from "./common"

export type Span = {
  id: number
} & FromSpanSelection &
  Timestamped
