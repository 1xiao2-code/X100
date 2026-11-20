import { cn } from "@/lib/utils"
import { categoryLabel } from "@/lib/labels"

/**
 * The "Category · Year" line that sits above a collection title.
 *
 * Category and Year are deliberately rendered as one small eyebrow rather than
 * as extra chips in the tag row: the two are different tiers of information
 * (classification vs. keywords) and flattening them into identical pills makes
 * the reader think they belong to the same list.
 */
export default function CollectionEyebrow({
  category,
  year,
  tone = "light",
  className,
}: {
  category: string
  /** Renders nothing when absent, so a collection without a year doesn't leave a gap. */
  year?: number
  /** `light` = white text over a cover image, `amber` = highlight card, `muted` = on page background */
  tone?: "light" | "amber" | "muted"
  className?: string
}) {
  return (
    <p
      className={cn(
        // Chinese sits better at a slightly tighter tracking than uppercase Latin.
        "flex items-center gap-2 text-[11px] font-medium tracking-[0.14em]",
        tone === "amber" && "text-neon-2",
        tone === "light" && "text-white/75",
        tone === "muted" && "text-muted-foreground",
        className,
      )}
    >
      <span>{categoryLabel(category)}</span>
      {year ? (
        <>
          <span aria-hidden="true" className="opacity-60">
            ·
          </span>
          <span className="tabular-nums tracking-[0.1em]">{year}</span>
        </>
      ) : null}
    </p>
  )
}
