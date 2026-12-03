import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import React from 'react';
import {
  slugify,
  createHeading,
  Table,
  TableBox,
  TBody,
  Th,
  Td,
  CustomLink,
  Callout,
  ProsCard,
  ConsCard,
  Code,
  Pre,
} from '@/components/mdx';
import { serialize } from 'next-mdx-remote/serialize';

vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock('next/image', () => ({
  default: (props: Record<string, unknown>) => <img {...props} alt={props.alt as string} />,
}));

// vitest runs with `globals: false`, so Testing Library does not auto-clean between tests.
afterEach(cleanup);

describe('slugify', () => {
  it('converts to kebab-case', () => {
    expect(slugify('What is a Merkle Tree?')).toBe('what-is-a-merkle-tree');
  });

  it('replaces & with -and-', () => {
    expect(slugify('Foo & Bar')).toBe('foo-and-bar');
  });

  it('strips non-word characters except hyphen', () => {
    expect(slugify('Hello World!')).toBe('hello-world');
  });

  it('collapses multiple hyphens', () => {
    expect(slugify('a   b')).toBe('a-b');
  });

  it('trims whitespace', () => {
    expect(slugify('  title  ')).toBe('title');
  });
});

describe('createHeading', () => {
  it('renders heading with correct level and id', () => {
    const H2 = createHeading(2);
    const { container } = render(<H2>What is a Merkle Tree?</H2>);
    const h2 = container.querySelector('h2');
    expect(h2).toBeInTheDocument();
    expect(h2).toHaveAttribute('id', 'what-is-a-merkle-tree');
  });

  it('includes anchor link with hash href', () => {
    const H3 = createHeading(3);
    const { container } = render(<H3>Building the Tree</H3>);
    const anchor = container.querySelector('a.anchor');
    expect(anchor).toBeInTheDocument();
    expect(anchor).toHaveAttribute('href', '#building-the-tree');
  });
});

describe('Table', () => {
  it('renders headers and rows', () => {
    const data = {
      headers: ['A', 'B'],
      rows: [
        ['1', '2'],
        ['3', '4'],
      ],
    };
    render(<Table data={data} />);
    expect(screen.getByText('A')).toBeInTheDocument();
    expect(screen.getByText('B')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
  });

  it('renders table element', () => {
    const data = { headers: ['H'], rows: [['c']] };
    const { container } = render(<Table data={data} />);
    expect(container.querySelector('table')).toBeInTheDocument();
  });

  it('puts headers in thead and rows in tbody', () => {
    const data = { headers: ['H'], rows: [['a'], ['b']] };
    const { container } = render(<Table data={data} />);
    expect(container.querySelectorAll('thead th')).toHaveLength(1);
    expect(container.querySelectorAll('tbody tr')).toHaveLength(2);
  });

  it('is wrapped in the rounded box', () => {
    const { container } = render(<Table data={{ headers: ['H'], rows: [['c']] }} />);
    expect(container.firstElementChild).toHaveClass('rounded-xl');
  });
});

describe('TableBox', () => {
  it('wraps the table in a rounded, bordered box', () => {
    const { container } = render(
      <TableBox>
        <tbody>
          <tr>
            <td>cell</td>
          </tr>
        </tbody>
      </TableBox>
    );
    const box = container.firstElementChild;
    expect(box).toHaveClass('rounded-xl', 'border');
    expect(box?.querySelector('table')).toBeInTheDocument();
    expect(screen.getByText('cell')).toBeInTheDocument();
  });

  it('opts out of Tailwind Typography table styles', () => {
    const { container } = render(
      <TableBox>
        <tbody />
      </TableBox>
    );
    expect(container.firstElementChild).toHaveClass('not-prose');
  });

  it('scrolls wide tables inside the box instead of the page', () => {
    const { container } = render(
      <TableBox>
        <tbody />
      </TableBox>
    );
    const table = container.querySelector('table');
    expect(table?.parentElement).toHaveClass('overflow-x-auto');
  });
});

describe('TBody', () => {
  it('stripes odd rows so rows alternate', () => {
    const { container } = render(
      <table>
        <TBody>
          <tr>
            <td>1</td>
          </tr>
          <tr>
            <td>2</td>
          </tr>
        </TBody>
      </table>
    );
    const tbody = container.querySelector('tbody');
    expect(tbody?.className).toContain('[&>tr:nth-child(odd)]:bg-neutral-100');
    expect(tbody?.className).toContain('dark:[&>tr:nth-child(odd)]:bg-black/50');
    expect(tbody?.querySelectorAll('tr')).toHaveLength(2);
  });
});

describe('Th and Td', () => {
  it('Th renders a header cell with the header line', () => {
    render(
      <table>
        <thead>
          <tr>
            <Th>Name</Th>
          </tr>
        </thead>
      </table>
    );
    const th = screen.getByRole('columnheader', { name: 'Name' });
    expect(th).toHaveClass('border-b', 'font-medium');
  });

  it('Td rounds the first and last cell so a striped row has rounded ends', () => {
    render(
      <table>
        <tbody>
          <tr>
            <Td>cell</Td>
          </tr>
        </tbody>
      </table>
    );
    const td = screen.getByRole('cell', { name: 'cell' });
    expect(td.className).toContain('first:rounded-l-[8px]');
    expect(td.className).toContain('last:rounded-r-[8px]');
  });

  it('passes through GFM column alignment (inline textAlign) and extra classes', () => {
    render(
      <table>
        <tbody>
          <tr>
            <Td style={{ textAlign: 'right' }} className="extra">
              9
            </Td>
          </tr>
        </tbody>
      </table>
    );
    const td = screen.getByRole('cell', { name: '9' });
    expect(td).toHaveStyle({ textAlign: 'right' });
    expect(td).toHaveClass('extra');
  });
});

describe('CustomLink', () => {
  it('renders Next Link for internal href', () => {
    render(<CustomLink href="/blog/foo">Link</CustomLink>);
    const a = screen.getByRole('link', { name: 'Link' });
    expect(a).toHaveAttribute('href', '/blog/foo');
  });

  it('renders anchor for hash href', () => {
    render(<CustomLink href="#section">Anchor</CustomLink>);
    const a = screen.getByRole('link', { name: 'Anchor' });
    expect(a).toHaveAttribute('href', '#section');
  });

  it('renders external link with target _blank and noopener noreferrer', () => {
    render(<CustomLink href="https://example.com">External</CustomLink>);
    const a = screen.getByRole('link', { name: 'External' });
    expect(a).toHaveAttribute('target', '_blank');
    expect(a).toHaveAttribute('rel', 'noopener noreferrer');
  });
});

describe('Callout', () => {
  it('renders emoji and children', () => {
    render(
      <Callout emoji="💡">
        <p>Note content</p>
      </Callout>
    );
    expect(screen.getByText('💡')).toBeInTheDocument();
    expect(screen.getByText('Note content')).toBeInTheDocument();
  });
});

describe('ProsCard', () => {
  it('renders title and pros list', () => {
    render(
      <ProsCard title="Vitest" pros={['Fast', 'ESM native']} />
    );
    expect(screen.getByText(/You might use Vitest if/)).toBeInTheDocument();
    expect(screen.getByText('Fast')).toBeInTheDocument();
    expect(screen.getByText('ESM native')).toBeInTheDocument();
  });
});

describe('ConsCard', () => {
  it('renders title and cons list', () => {
    render(
      <ConsCard title="Jest" cons={['Slow', 'CJS']} />
    );
    expect(screen.getByText(/You might not use Jest if/)).toBeInTheDocument();
    expect(screen.getByText('Slow')).toBeInTheDocument();
    expect(screen.getByText('CJS')).toBeInTheDocument();
  });
});

describe('Code', () => {
  it('renders inline code without language as plain code', () => {
    const { container } = render(
      <Code className="">const x = 1</Code>
    );
    expect(container.querySelector('code')).toHaveTextContent('const x = 1');
  });

  it('renders code with unknown language as plain code', () => {
    const { container } = render(
      <Code className="language-unknown">code</Code>
    );
    expect(container.querySelector('code')).toHaveTextContent('code');
  });

  it('renders highlighted code for known language', () => {
    const { container } = render(
      <Code className="language-python">{'def foo(): pass'}</Code>
    );
    expect(container.querySelector('pre')).toBeInTheDocument();
    expect(container.querySelector('code')).toHaveAttribute('class', 'language-python');
  });

  it('renders a mermaid block as an inline pele SVG, not highlighted code', () => {
    const { container } = render(
      <Code className="language-mermaid">{'flowchart TD\n  A["start here"] --> B["finish"]'}</Code>
    );
    // No Prism-highlighted <code> for mermaid blocks
    expect(container.querySelector('code')).not.toBeInTheDocument();
    // Rendered synchronously (no client JS), themed by --pele-* CSS variables
    expect(container.querySelector('svg.pele')).toBeInTheDocument();
    expect(container).toHaveTextContent('start here');
    expect(container).toHaveTextContent('finish');
  });

  it('shows the error and the source for an invalid diagram outside production', () => {
    const { container } = render(
      <Code className="language-mermaid">{'this is not a diagram'}</Code>
    );
    expect(container.querySelector('svg')).not.toBeInTheDocument();
    expect(container.querySelector('pre')).toHaveTextContent('Diagram error');
    expect(container.querySelector('pre')).toHaveTextContent('this is not a diagram');
  });

  it('throws for an invalid diagram in production so the build fails', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(() =>
        render(<Code className="language-mermaid">{'this is not a diagram'}</Code>)
      ).toThrow();
    } finally {
      consoleError.mockRestore();
      vi.unstubAllEnvs();
    }
  });
});

describe('Pre', () => {
  it('does not wrap highlighted code in a second <pre>', () => {
    // `Code` already renders <pre class="language-*">. A wrapper <pre> would add a
    // second layer of padding and push the code box in from the text column.
    const { container } = render(
      <Pre>
        <Code className="language-python">{'def foo(): pass'}</Code>
      </Pre>
    );
    const pres = container.querySelectorAll('pre');
    expect(pres).toHaveLength(1);
    expect(pres[0]).toHaveClass('language-python');
    expect(pres[0].parentElement).toBe(container);
  });

  it('keeps the <pre> wrapper for code that is not highlighted', () => {
    const { container } = render(
      <Pre>
        <Code className="language-unknown">plain text</Code>
      </Pre>
    );
    const pre = container.querySelector('pre');
    expect(pre).toBeInTheDocument();
    expect(pre?.querySelector('code')).toHaveTextContent('plain text');
  });

  it('skips the wrapper for mermaid blocks', () => {
    const { container } = render(
      <Pre>
        <Code className="language-mermaid">{'graph TD; A-->B;'}</Code>
      </Pre>
    );
    expect(container.querySelector('pre')).not.toBeInTheDocument();
  });
});

describe('MDX compilation with blockJS:false', () => {
  it('preserves data prop on Table when blockJS is false', async () => {
    const mdxSource = `
<Table
  data={{
    headers: ['A', 'B'],
    rows: [['1', '2']],
  }}
/>
`;
    const result = await serialize(mdxSource, { blockJS: false });
    expect(result.compiledSource).toContain('data');
    expect(result.compiledSource).toContain('headers');
    expect(result.compiledSource).toContain('rows');
  });

  it('strips data prop when blockJS is true (default)', async () => {
    const mdxSource = '<Table data={{ headers: ["A"], rows: [["1"]] }} />';
    const result = await serialize(mdxSource, { blockJS: true });
    expect(result.compiledSource).not.toContain('headers');
    expect(result.compiledSource).toMatch(/_\s*jsxDEV\s*\(\s*Table\s*,\s*\{\s*\}\s*/);
  });
});
