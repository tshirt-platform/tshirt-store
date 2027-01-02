import { parseGroupMember, type GroupMember } from "@tshirt-platform/shared"
import { sellingRules } from "@/lib/site/selling"
import { t } from "@/lib/texts"
import type { GroupItem } from "./api"
import { itemCount, readDesign, type CartLine } from "./line-item"

export const memberOf = (line: Pick<CartLine, "metadata">): GroupMember | null => parseGroupMember(line.metadata?.group)

export interface CartGroup {
  id: string
  kind: GroupMember["kind"]
  label: string | null
  /** In their places */
  lines: CartLine[]
}

/** The cart as it is shown: lines by themselves, and groups where their first line was */
export function blocksOf(lines: CartLine[]): (CartLine | CartGroup)[] {
  const groups = new Map<string, CartGroup>()
  const blocks: (CartLine | CartGroup)[] = []
  for (const line of lines) {
    const member = memberOf(line)
    if (!member) {
      blocks.push(line)
      continue
    }
    const group = groups.get(member.id)
    if (group) {
      group.lines.push(line)
      continue
    }
    const { id, kind, label } = member
    const fresh: CartGroup = { id, kind, label, lines: [line] }
    groups.set(id, fresh)
    blocks.push(fresh)
  }
  for (const group of groups.values()) group.lines.sort((a, b) => (memberOf(a)?.no ?? 0) - (memberOf(b)?.no ?? 0))
  return blocks
}

export const isGroup = (block: CartLine | CartGroup): block is CartGroup => "lines" in block

/** The lines of a group of sizes with another design on them, each in the size it had */
export function withDesign(lines: CartLine[], groupId: string, metadata: Record<string, unknown>): GroupItem[] {
  return lines.flatMap((line) => {
    if (memberOf(line)?.id !== groupId || !line.variant_id) return []
    const garment = readDesign(line)?.garment ?? metadata.garment
    return [{ variant_id: line.variant_id, quantity: line.quantity, metadata: { ...metadata, garment, group: line.metadata?.group } }]
  })
}

/** From how many pieces a group is paid ahead, when one in this cart is that large; null otherwise. The server decides */
export function paidAheadFrom(lines: CartLine[]): number | null {
  const from = sellingRules().groupDepositFrom
  return from > 0 && blocksOf(lines).some((b) => isGroup(b) && itemCount(b.lines) >= from) ? from : null
}

/** Who a piece is for and what is printed for them: "Mẹ", "PHƯƠNG THẢO số 07". Empty when it is for nobody in particular */
export function wearerText({ member, print_name, print_number }: Pick<GroupMember, "member" | "print_name" | "print_number">): string {
  const names = [...new Set([member, print_name])].filter(Boolean).join(" · ")
  return [names, print_number && t("group.number", { number: print_number })].filter(Boolean).join(" · ")
}
