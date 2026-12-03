import { Link } from 'next-view-transitions';
import Image from 'next/image';
import { MDXRemote } from 'next-mdx-remote/rsc';
import React from 'react';
import type { ReactNode } from 'react';
import Prism from "prismjs";
import "prism-themes/themes/prism-one-dark.css";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";
import { Diagram } from "./diagram";
import { Figure } from "./figure";
import { MerkleTamper } from "./figures/merkle-tamper";

// import all languages
import "prismjs/components/prism-jsx";
import "prismjs/components/prism-typescript";
import "prismjs/components/prism-tsx";
import "prismjs/components/prism-python";
import "prismjs/components/prism-json";

// Tables: a rounded box, a header line, and alternating (zebra) body rows.
// Used for both markdown tables (via the `components` map below) and <Table data>.

// GFM column alignment (`:---:`, `---:`) arrives as an inline `textAlign` style,
// which beats the default `text-left` class below, so no extra handling is needed.

export function TableBox({ children }: { children?: ReactNode }) {
  return (
    // `not-prose` keeps Tailwind Typography's own table rules out of the way.
    <div className="not-prose my-6 rounded-xl border border-neutral-200 p-2 dark:border-neutral-800">
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-0 text-sm">{children}</table>
      </div>
    </div>
  );
}

export function TBody({ children }: { children?: ReactNode }) {
  return (
    <tbody className="[&>tr:nth-child(odd)]:bg-neutral-100 dark:[&>tr:nth-child(odd)]:bg-black/50">
      {children}
    </tbody>
  );
}

export function Th({ className, ...props }: React.ComponentPropsWithoutRef<'th'>) {
  return (
    <th
      className={cn(
        'whitespace-nowrap border-b border-neutral-200 px-4 pb-3 pt-2 text-left font-medium text-neutral-500 dark:border-neutral-800 dark:text-neutral-400',
        className
      )}
      {...props}
    />
  );
}

// Explicit pixel radii: `rounded-lg/md/sm` map to var(--radius) in
// tailwind.config.ts, and --radius is not defined anywhere, so they render square.
export function Td({ className, ...props }: React.ComponentPropsWithoutRef<'td'>) {
  return (
    <td
      className={cn(
        'px-4 py-2.5 text-left tabular-nums text-neutral-700 first:rounded-l-[8px] last:rounded-r-[8px] dark:text-neutral-300',
        className
      )}
      {...props}
    />
  );
}

export function Table({ data }: { data: { headers: string[]; rows: string[][] } }) {
  return (
    <TableBox>
      <thead>
        <tr>
          {data.headers.map((header, index) => (
            <Th key={index}>{header}</Th>
          ))}
        </tr>
      </thead>
      <TBody>
        {data.rows.map((row, index) => (
          <tr key={index}>
            {row.map((cell, cellIndex) => (
              <Td key={cellIndex}>{cell}</Td>
            ))}
          </tr>
        ))}
      </TBody>
    </TableBox>
  );
}

export function CustomLink(props: any) {
  let href = props.href;

  if (href.startsWith('/')) {
    return (
      <Link href={href} {...props}>
        {props.children}
      </Link>
    );
  }

  if (href.startsWith('#')) {
    return <a {...props} />;
  }

  return <a target="_blank" rel="noopener noreferrer" {...props} />;
}

function RoundedImage(props: any) {
  return <Image alt={props.alt} className="rounded-lg" {...props} />;
}

export function Callout(props: any) {
  return (
    <div className="px-4 py-3 border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 rounded p-1 text-sm flex items-center text-neutral-900 dark:text-neutral-100 mb-8">
      <div className="flex items-center w-4 mr-4">{props.emoji}</div>
      <div className="w-full callout">{props.children}</div>
    </div>
  );
}

export function ProsCard({ title, pros }: {
  title: string;
  pros: string[];
}) {
  return (
    <div className="border border-emerald-200 dark:border-emerald-900 bg-neutral-50 dark:bg-neutral-900 rounded-xl p-6 my-4 w-full">
      <span>{`You might use ${title} if...`}</span>
      <div className="mt-4">
        {pros.map((pro) => (
          <div key={pro} className="flex font-medium items-baseline mb-2">
            <div className="h-4 w-4 mr-2">
              <svg className="h-4 w-4 text-emerald-500" viewBox="0 0 24 24">
                <g
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                  <path d="M22 4L12 14.01l-3-3" />
                </g>
              </svg>
            </div>
            <span>{pro}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ConsCard({ title, cons }: {
  title: string;
  cons: string[];
}) {
  return (
    <div className="border border-red-200 dark:border-red-900 bg-neutral-50 dark:bg-neutral-900 rounded-xl p-6 my-6 w-full">
      <span>{`You might not use ${title} if...`}</span>
      <div className="mt-4">
        {cons.map((con) => (
          <div key={con} className="flex font-medium items-baseline mb-2">
            <div className="h-4 w-4 mr-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="h-4 w-4 text-red-500"
              >
                <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
              </svg>
            </div>
            <span>{con}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// True when `Code` will render this class as a highlighted block (its own <pre>).
function isHighlighted(className?: string) {
  return !!className && !!Prism.languages[className.replace("language-", "")];
}

export function Code({ ...props }) {
  let code = props.children.trim();

  // Render ```mermaid fences as diagrams (via pele) instead of highlighting the source
  if (props.className === "language-mermaid") {
    return <Diagram source={code} />;
  }

  // If no language is specified, return the code block without highlighting
  if (!isHighlighted(props.className)) {
    return (
      <code className='font-medium'>{code}</code>
    );
  }

  let language = props.className.replace("language-", "");

  // using prism to highlight code
  let html = Prism.highlight(code, Prism.languages[language]!, language);
  let className = `language-${language}`;

  return (
    <pre className={className}>
      <code
        className={className}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </pre>
  );
}

export function Pre(props: any) {
  // A diagram is a block-level <div>, and highlighted code renders its own
  // <pre class="language-*">. Skip the wrapper for both: it keeps the HTML valid
  // (no <div> or <pre> nested inside <pre>) and avoids a second layer of padding
  // that pushed the code box in from the text column.
  let child = props.children;
  let className = child?.props?.className;
  if (className === "language-mermaid" || isHighlighted(className)) {
    return child;
  }
  return <pre {...props} />;
}

export function slugify(str: string) {
  return str
    .toString()
    .toLowerCase()
    .trim() // Remove whitespace from both ends of a string
    .replace(/\s+/g, '-') // Replace spaces with -
    .replace(/&/g, '-and-') // Replace & with 'and'
    .replace(/[^\w\-]+/g, '') // Remove all non-word characters except for -
    .replace(/\-\-+/g, '-'); // Replace multiple - with single -
}

export function createHeading(level: number) {
  const Heading = ({ children }: { children: ReactNode }) => {
    let slug = slugify(children as string);
    return React.createElement(
      `h${level}`,
      { id: slug },
      [
        React.createElement('a', {
          href: `#${slug}`,
          key: `link-${slug}`,
          className: 'anchor',
        }),
      ],
      children
    );
  };

  Heading.displayName = `Heading${level}`;

  return Heading;
}

let components = {
  h1: createHeading(1),
  h2: createHeading(2),
  h3: createHeading(3),
  h4: createHeading(4),
  h5: createHeading(5),
  h6: createHeading(6),
  table: TableBox,
  tbody: TBody,
  th: Th,
  td: Td,
  Image: RoundedImage,
  a: CustomLink,
  Callout,
  ProsCard,
  ConsCard,
  Figure,
  MerkleTamper,
  code: Code,
  pre: Pre,
  Table,
};

export function CustomMDX(props: any) {
  return (
    <MDXRemote
      {...props}
      options={{
        ...props.options,
        mdxOptions: { remarkPlugins: [remarkGfm] },
        blockJS: false,
      }}
      components={{ ...components, ...(props.components || {}) }}
    />
  );
}
