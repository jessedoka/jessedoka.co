#!/usr/bin/env node
/**
 * Copies one post from the Obsidian vault's publish/ folder into content/.
 *
 *   yarn post                 list every post and whether the site matches the vault
 *   yarn post merkle-trees    convert that note, write it, and show the diff
 *   add --force               replace a site copy that has uncommitted changes
 *
 * publish/ mirrors content/: publish/blockchain/merkle-trees.md becomes
 * content/blockchain/merkle-trees.mdx. The vault is the source of truth, so edit
 * posts there. This never commits or pushes: this repo is public, so read the
 * diff first.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serialize } from 'next-mdx-remote/serialize';
import { render } from 'pele';
import remarkGfm from 'remark-gfm';
import { convertNote, mermaidBlocks, PostError } from '../lib/vault-post.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = path.join(REPO, 'content');
const PUBLISH = process.env.VAULT_PUBLISH_DIR ?? path.join(os.homedir(), 'Documents/BEAR/publish');

/** Relative paths without the extension. Links to files outside the folder are skipped. */
function list(dir, ext, sub = '') {
	return fs.readdirSync(path.join(dir, sub), { withFileTypes: true }).flatMap((item) => {
		const rel = path.join(sub, item.name);
		if (item.isDirectory()) return list(dir, ext, rel);
		return item.isFile() && item.name.endsWith(ext) ? [rel.slice(0, -ext.length)] : [];
	});
}

const git = (...args) => execFileSync('git', args, { cwd: REPO, encoding: 'utf8' });
const read = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null);
const notePath = (post) => path.join(PUBLISH, `${post}.md`);
// Trailing whitespace on the first --- or at the end of the file isn't a real difference.
const tidy = (text) => text?.replace(/^---[ \t]+\n/, '---\n').trimEnd();
const same = (a, b) => tidy(a) === tidy(b);
const sitePath = (post) => path.join(CONTENT, `${post}.mdx`);

function convert(post, posts) {
	const slug = path.basename(post);
	if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
		throw new PostError(`"${slug}" becomes the web address. Rename the note to lower-case-with-dashes.`);
	}
	if (posts.filter((other) => path.basename(other) === slug).length > 1) {
		throw new PostError(`Two posts are called "${slug}", so they would share a web address.`);
	}
	return convertNote(fs.readFileSync(notePath(post), 'utf8'), { slugs: posts.map((p) => path.basename(p)) });
}

/** Component names a post may use, read from the map in components/mdx.tsx. */
function siteComponents() {
	const map = /let components = \{([\s\S]*?)\n\};/.exec(read(path.join(REPO, 'components/mdx.tsx')) ?? '');
	if (!map) throw new Error('Could not find the components map in components/mdx.tsx.');
	return new Set([...map[1].matchAll(/^\t([A-Z]\w*)[,:]/gm)].map((match) => match[1]));
}

/**
 * Posts are rendered when someone opens them, not at build time, so a broken one
 * would deploy fine and then show visitors an error. Catch it here instead.
 */
async function validate(mdx) {
	const body = mdx.replace(/^---\n[\s\S]*?\n---\n/, '');
	let compiled;
	try {
		({ compiledSource: compiled } = await serialize(body, { mdxOptions: { remarkPlugins: [remarkGfm] }, blockJS: false }));
	} catch (err) {
		throw new PostError(`The site can't read this post. A stray { or < in the text is the usual cause.\n${err.message}`);
	}
	const known = siteComponents();
	for (const [, name] of compiled.matchAll(/_missingMdxReference\("(\w+)"/g)) {
		if (!known.has(name)) throw new PostError(`The site has no <${name}> component.`);
	}
	for (const source of mermaidBlocks(body)) {
		try {
			render(source);
		} catch (err) {
			throw new PostError(`A diagram won't draw: ${err.message}\n${source}`);
		}
	}
}

function status(posts) {
	for (const post of posts) {
		let state;
		try {
			const current = read(sitePath(post));
			const next = convert(post, posts).mdx;
			state = current === null ? 'not on the site' : same(current, next) ? 'in sync' : 'differs';
		} catch (err) {
			if (!(err instanceof PostError)) throw err;
			state = `needs fixing: ${err.message}`;
		}
		console.log(`${post.padEnd(52)} ${state}`);
	}
	for (const post of list(CONTENT, '.mdx').filter((p) => !posts.includes(p))) {
		console.log(`${post.padEnd(52)} only on the site`);
	}
}

async function publish(name, posts, force) {
	const wanted = name.replace(/\.mdx?$/, '');
	const post = posts.find((p) => p === wanted || path.basename(p) === wanted);
	if (!post) throw new PostError(`No note called "${wanted}" in ${PUBLISH}`);

	const { mdx, notices } = convert(post, posts);
	await validate(mdx);

	const target = sitePath(post);
	const current = read(target);
	notices.forEach((notice) => console.log(`note: ${notice}`));
	if (current !== null && same(current, mdx)) return console.log(`${post} is already up to date.`);

	// Git is the undo button, so don't write over edits it hasn't seen.
	if (!force && current !== null && git('status', '--porcelain', '--', target).trim()) {
		throw new PostError(`content/${post}.mdx has uncommitted changes. Commit them, or add --force to replace them.`);
	}
	fs.mkdirSync(path.dirname(target), { recursive: true });
	fs.writeFileSync(target, mdx);
	console.log(current === null ? `New post:\n\n${mdx}` : git('diff', '--', target));
	console.log(`Wrote content/${post}.mdx. Read it through, then commit and push to publish.`);
}

try {
	if (!fs.existsSync(PUBLISH)) throw new PostError(`No publish folder at ${PUBLISH}. Set VAULT_PUBLISH_DIR.`);
	const posts = list(PUBLISH, '.md');
	const args = process.argv.slice(2);
	const name = args.find((arg) => !arg.startsWith('--'));
	if (name) await publish(name, posts, args.includes('--force'));
	else status(posts);
} catch (err) {
	if (!(err instanceof PostError)) throw err;
	console.error(err.message);
	process.exitCode = 1;
}
