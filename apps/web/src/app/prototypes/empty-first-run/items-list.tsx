import { Card } from "@resonory/ui/card";
import type { ItemCard } from "@resonory/shared/schemas/items";
import { itemTypeLabel } from "@/lib/item-type-label";

/** State (c): the Library with Items. Same placeholder list the production Library shows until its grid slice. */
export function ItemsList({ items }: { items: ItemCard[] }) {
  return (
    <ul className="mx-auto grid max-w-[720px] list-none gap-3 p-0">
      {items.map((item) => (
        <li key={item.id}>
          <Card>
            <strong>{item.title ?? item.sourceUrl}</strong>
            <div className="text-[13px] text-text-secondary">
              {[itemTypeLabel(item.type), item.status].filter(Boolean).join(" · ")}
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}
