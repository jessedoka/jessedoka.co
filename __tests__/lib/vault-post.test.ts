import { describe, it, expect } from 'vitest';

const { convertNote, isRealDate, mermaidBlocks } = await import('@/lib/vault-post.mjs');

const FRONT = 'title: "A post"\npublishedAt: 2026-12-23\nsummary: "Short"';
const note = (body: string, front = FRONT) => `---\n${front}\n---\n${body}`;
const body = (text: string, slugs: string[] = []) =>
	convertNote(note(text), { slugs }).mdx.replace(/^---\n[\s\S]*?\n---\n/, '');

describe('frontmatter', () => {
	it('keeps only the public keys', () => {
		const { mdx } = convertNote(note('Hi', `tags:\n  - area/engineering\n${FRONT}\nsession: abc123`));
		expect(mdx).toBe(`---\n${FRONT}\n---\nHi\n`);
	});

	it.each([
		['no frontmatter', 'Hi', /No frontmatter/],
		['a missing summary', note('Hi', 'title: A\npublishedAt: 2026-12-23'), /summary/],
		['an impossible date', note('Hi', FRONT.replace('2026-12-23', '2026-14-01')), /not a real date/],
		['a folded summary', note('Hi', FRONT.replace('"Short"', '>-\n  Short')), /one line/],
	])('rejects %s', (_, text, message) => {
		expect(() => convertNote(text)).toThrow(message);
	});

	it('knows real dates', () => {
		expect(isRealDate('2024-02-29')).toBe(true);
		expect(isRealDate('2026-02-29')).toBe(false);
	});
});

describe('things that must not leave the vault', () => {
	it('drops the related section but keeps what follows it', () => {
		expect(body('Text\n\n## Related\n- [[Private note]]\n\n## After\nMore')).toBe('Text\n\n## After\nMore\n');
	});

	it('drops comments', () => {
		expect(body('One %%secret%% two\n%%\nmore\nsecrets\n%%\nthree')).toBe('One  two\n\nthree\n');
	});

	it('refuses a comment it cannot remove cleanly', () => {
		expect(() => body('One %%secret')).toThrow(/comment/);
		expect(() => body('%%\n```js\nsecret\n```\n%%')).toThrow(/comment/);
	});

	it('refuses embeds and unsupported callouts', () => {
		expect(() => body('![[Diary]]')).toThrow(/embeds/);
		expect(() => body('> [!tldr]\n> Hi')).toThrow(/tldr/);
	});
});

describe('wikilinks', () => {
	it('links to other posts and flattens the rest', () => {
		const { mdx, notices } = convertNote(note('[[merkle-trees|trees]] and [[Diary]]'), { slugs: ['merkle-trees'] });
		expect(mdx).toContain('[trees](./merkle-trees) and Diary');
		expect(notices).toHaveLength(1);
	});

	it('leaves code alone', () => {
		const code = '```bash\nif [[ -f x ]]; then echo %%; fi\n```\n\n`[[x]]`\n';
		expect(body(code)).toBe(code);
	});
});

describe('figures', () => {
	it('turns a figure callout into a Figure', () => {
		const text = '> [!figure] Say "hi"\n> ```mermaid\n> flowchart LR\n>   A --> B\n> ```\n\nAfter';
		expect(body(text)).toBe(
			'<Figure caption="Say &quot;hi&quot;">\n\n```mermaid\nflowchart LR\n  A --> B\n```\n\n</Figure>\n\nAfter\n',
		);
	});

	it('unwraps site-only components', () => {
		expect(body('> [!figure] Try it\n> `<MerkleTamper />`')).toBe(
			'<Figure caption="Try it">\n\n<MerkleTamper />\n\n</Figure>\n',
		);
	});
});

it('finds mermaid blocks', () => {
	expect(mermaidBlocks('a\n\n```mermaid\npie\n  "x": 1\n```\n\n```js\n1\n```')).toEqual(['pie\n  "x": 1']);
});
