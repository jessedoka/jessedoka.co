import type { ReactNode } from 'react';

/**
 * A framed figure with a one-line takeaway in the margin.
 *
 * Below `min-[1200px]` the caption sits under the frame. On wide screens it
 * hangs into the free margin to the right of the centered 672px blog column
 * (see app/blog/layout.tsx), so the prose never gets narrower. The widths are
 * chosen so the caption still fits inside the viewport at the breakpoint:
 * 600 (half the viewport) + 336 (half the column) + 24 + 208 = 1168 <= 1200.
 *
 * Use it from MDX around a ```mermaid fence or any custom figure:
 *
 *   <Figure caption="One sentence that states what the picture shows.">
 *
 *   ```mermaid
 *   flowchart LR
 *     A --> B
 *   ```
 *
 *   </Figure>
 */
export function Figure({
  caption,
  children,
}: {
  caption?: ReactNode;
  children: ReactNode;
}) {
  return (
    <figure className="not-prose relative my-8">
      <div className="rounded-sm border border-neutral-200 dark:border-neutral-800 px-2 py-6 sm:px-4 [&_.pele-diagram]:my-0">
        {children}
      </div>
      {caption ? (
        <figcaption className="mt-3 font-serif italic text-[15px] leading-6 text-neutral-500 dark:text-neutral-400 min-[1200px]:absolute min-[1200px]:top-0 min-[1200px]:left-full min-[1200px]:ml-6 min-[1200px]:mt-0 min-[1200px]:w-52 min-[1400px]:w-64">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
