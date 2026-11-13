import { cn } from "@/lib/utils"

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
        "flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em]",
        tone === "amber" && "text-amber-300",
        tone === "light" && "text-white/75",
        tone === "muted" && "text-gray-500 dark:text-gray-400",
        className,
      )}
    >
      <span>{category}</span>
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
