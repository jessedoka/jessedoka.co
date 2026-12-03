import { render, PeleError } from 'pele';
import type { RenderResult } from 'pele';

// Width of the blog column (`max-w-2xl` in app/blog/layout.tsx). Diagrams are
// laid out for this width so their text stays readable instead of being scaled
// down by `max-width: 100%`.
const COLUMN_WIDTH = 672;

// A left-to-right diagram much wider than the column would shrink to
// unreadable text. Past this ratio, ask pele to flip it top-to-bottom.
const TOO_WIDE_RATIO = 1.25;

function draw(source: string): RenderResult {
  const options = { maxWidth: COLUMN_WIDTH };
  const first = render(source, options);
  if (first.width <= COLUMN_WIDTH * TOO_WIDE_RATIO) return first;

  // pele flips direction when its breakpoint is above the available width.
  return render(source, {
    ...options,
    autoDirection: true,
    directionBreakpoint: COLUMN_WIDTH + 1,
  });
}

/**
 * Renders Mermaid-syntax source to inline SVG on the server.
 *
 * Colours and fonts come from the `--pele-*` CSS variables in app/globals.css,
 * so light/dark follows `prefers-color-scheme` with no client JS and no re-render.
 */
export function Diagram({ source }: { source: string }) {
  try {
    const { svg } = draw(source);
    return (
      <div
        className="pele-diagram my-6 flex justify-center [&_svg]:max-w-full [&_svg]:h-auto"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    );
  } catch (err) {
    // A broken diagram should fail the build, not ship as red text.
    if (process.env.NODE_ENV === 'production') throw err;

    const where = err instanceof PeleError ? ` (line ${err.line}, col ${err.column})` : '';
    const message = err instanceof Error ? err.message : 'Failed to render diagram';
    return (
      <pre className="text-sm text-red-500 whitespace-pre-wrap">
        {`Diagram error${where}: ${message}\n\n${source}`}
      </pre>
    );
  }
}
