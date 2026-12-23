/**
 * Turns one Obsidian note into the MDX the site expects.
 *
 * Pure functions only: scripts/publish-post.mjs does the reading and writing.
 * Anything this can't convert safely is an error, so a note never reaches the
 * public repo half-converted.
 */

// The only frontmatter that leaves the vault. Tags and everything else stay behind.
const PUBLIC_KEYS = ['title', 'publishedAt', 'summary', 'image', 'random'];
const REQUIRED_KEYS = ['title', 'publishedAt', 'summary'];

export class PostError extends Error {}

/** True for a real calendar date written YYYY-MM-DD (so not 2026-14-01). */
export function isRealDate(value) {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const date = new Date(`${value}T00:00:00Z`);
	return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function splitNote(note) {
	const match = /^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(note);
	if (!match) throw new PostError('No frontmatter: the note must start with a --- block.');
	return { frontmatter: match[1], body: note.slice(match[0].length) };
}

function convertFrontmatter(frontmatter) {
	const kept = [];
	const values = {};
	for (const line of frontmatter.split('\n')) {
		const match = /^([A-Za-z_][\w-]*):(.*)$/.exec(line);
		if (!match || !PUBLIC_KEYS.includes(match[1])) continue;
		const value = match[2].trim();
		// The site reads frontmatter one line at a time (db/blog.ts).
		if (/^[>|][+-]?$/.test(value)) throw new PostError(`"${match[1]}" must fit on one line.`);
		if (value.includes('---')) throw new PostError(`"${match[1]}" can't contain ---.`);
		kept.push(`${match[1]}: ${value}`);
		values[match[1]] = value.replace(/^(['"])(.*)\1$/, '$2');
	}
	for (const key of REQUIRED_KEYS) {
		if (!values[key]) throw new PostError(`Missing "${key}" in the frontmatter.`);
	}
	if (!isRealDate(values.publishedAt)) {
		throw new PostError(`publishedAt "${values.publishedAt}" is not a real date. Use YYYY-MM-DD.`);
	}
	return kept.join('\n');
}

/** Splits into code fences and the prose between them, so code is never rewritten. */
function splitFences(text) {
	const parts = [];
	let lines = [];
	let fence = null;
	const flush = (code) => {
		if (lines.length) parts.push({ code, text: lines.join('\n') });
		lines = [];
	};
	for (const line of text.split('\n')) {
		const mark = /^\s*(`{3,}|~{3,})(.*)$/.exec(line);
		if (!fence && mark) {
			flush(false);
			fence = mark[1];
			lines.push(line);
		} else if (fence && mark && mark[1][0] === fence[0] && mark[1].length >= fence.length && !mark[2].trim()) {
			lines.push(line);
			fence = null;
			flush(true);
		} else {
			lines.push(line);
		}
	}
	if (fence) throw new PostError('A code block is never closed.');
	flush(false);
	return parts;
}

function mapProse(text, fn) {
	return splitFences(text)
		.map((part) => (part.code ? part.text : fn(part.text)))
		.join('\n');
}

/** Like mapProse, but also leaves `inline code` alone. */
function mapWords(text, fn) {
	return mapProse(text, (prose) =>
		prose
			.split(/(`+[^`\n]+`+)/)
			.map((piece, i) => (i % 2 ? piece : fn(piece)))
			.join(''),
	);
}

/** Drops the vault-only "## related" section, up to the next heading of the same level. */
function dropRelated(text) {
	let dropping = false;
	return splitFences(text)
		.map((part) => {
			if (part.code) return dropping ? null : part.text;
			const lines = part.text.split('\n').filter((line) => {
				if (/^##?\s/.test(line)) dropping = /^##\s+related\s*$/i.test(line);
				return !dropping;
			});
			return lines.length ? lines.join('\n') : null;
		})
		.filter((part) => part !== null)
		.join('\n');
}

/**
 * > [!figure] Caption        ->  <Figure caption="Caption"> ... </Figure>
 * > `<MerkleTamper />`       ->  <MerkleTamper />   (site-only component)
 */
function convertFigures(text) {
	return mapProse(text, (prose) => {
		const out = [];
		const lines = prose.split('\n');
		for (let i = 0; i < lines.length; i++) {
			const start = /^>\s*\[!figure\][+-]?\s*(.*)$/i.exec(lines[i]);
			if (!start) {
				out.push(lines[i]);
				continue;
			}
			const inner = [];
			while (i + 1 < lines.length && lines[i + 1].startsWith('>')) {
				inner.push(lines[++i].replace(/^> ?/, ''));
			}
			const content = mapProse(inner.join('\n'), (p) => p.replace(/^`(<[A-Z]\w*[^`]*\/>)`$/gm, '$1')).trim();
			if (!content) throw new PostError('A [!figure] callout is empty.');
			const caption = start[1].trim().replace(/&/g, '&amp;').replace(/"/g, '&quot;');
			out.push(caption ? `<Figure caption="${caption}">` : '<Figure>', '', content, '', '</Figure>');
		}
		return out.join('\n');
	});
}

/**
 * @param {string} note Raw note text.
 * @param {{ slugs?: string[] }} [options] Slugs of posts that [[wikilinks]] may point at.
 * @returns {{ mdx: string, notices: string[] }}
 */
export function convertNote(note, { slugs = [] } = {}) {
	const notices = [];
	const { frontmatter, body } = splitNote(note.replace(/\r\n/g, '\n'));
	const publicFrontmatter = convertFrontmatter(frontmatter);

	// Private %%comments%% go first. A leftover %% means one is unclosed or wraps
	// a code block, and guessing could publish it.
	let text = mapWords(body, (words) => words.replace(/%%[\s\S]*?%%/g, ''));
	mapWords(text, (words) => {
		if (words.includes('%%')) throw new PostError('A %%comment%% is not closed, or wraps code. Remove it first.');
		return words;
	});

	text = convertFigures(dropRelated(text));

	text = mapWords(text, (words) => {
		if (/!\[\[/.test(words)) throw new PostError("![[embeds]] don't work on the site. Use ![alt](https://...) instead.");
		const callout = /^>\s*\[!([\w-]+)\]/m.exec(words);
		if (callout) throw new PostError(`The site has no [!${callout[1]}] callout. Only [!figure] is supported.`);
		return words.replace(/\[\[([^\]|#]*)(#[^\]|]*)?(?:\|([^\]]+))?\]\]/g, (_, target, heading, alias) => {
			const label = alias ?? (target || heading.slice(1));
			const slug = target.split('/').pop().trim();
			if (slugs.includes(slug)) return `[${label}](./${slug})`;
			notices.push(`[[${target}]] is not a post, so it became plain text: "${label}"`);
			return label;
		});
	});

	return { mdx: `---\n${publicFrontmatter}\n---\n${text.trimEnd()}\n`, notices };
}

/** Every ```mermaid block in a post, so the caller can test-draw them. */
export function mermaidBlocks(mdx) {
	return splitFences(mdx)
		.filter((part) => part.code && /^\s*[`~]{3,}\s*mermaid\s*$/.test(part.text.split('\n')[0]))
		.map((part) => part.text.split('\n').slice(1, -1).join('\n'));
}
