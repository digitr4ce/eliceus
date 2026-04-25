import { FileText, User, Calendar } from "lucide-react"
import { amber, green, sky } from "@radix-ui/colors"

export const NODE_TYPE_CONFIG = {
  Document: { icon: FileText, bg: sky.sky3, border: sky.sky9, badgeVariant: "default" as const },
  Entity: { icon: User, bg: green.green3, border: green.green9, badgeVariant: "default" as const },
  Event: { icon: Calendar, bg: amber.amber3, border: amber.amber9, badgeVariant: "default" as const },
}
