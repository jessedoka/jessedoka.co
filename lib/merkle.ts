/**
 * A tiny four-leaf Merkle tree for the illustration in
 * components/figures/merkle-tamper.tsx.
 *
 * The hash is a 32-bit mixing function (cyrb53 style) cut to 6 hex digits. It is
 * NOT cryptographic. The figure only needs the property that changing one
 * character changes the hash completely. Real trees use SHA-256.
 */

export type Two<T> = [T, T];
export type Four<T> = [T, T, T, T];

export type MerkleTree = {
  leaves: Four<string>;
  parents: Two<string>;
  root: string;
};

/** Which nodes sit on a path from a changed leaf up to the root. */
export type Changed = {
  leaves: Four<boolean>;
  parents: Two<boolean>;
  root: boolean;
};

export function toyHash(input: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return ((h1 ^ h2) >>> 0).toString(16).padStart(8, '0').slice(0, 6);
}

/** Hash each leaf, hash each pair of leaves, then hash the pair of parents. */
export function buildTree(data: Four<string>): MerkleTree {
  const leaves = data.map(toyHash) as Four<string>;
  const parents: Two<string> = [
    toyHash(leaves[0] + leaves[1]),
    toyHash(leaves[2] + leaves[3]),
  ];
  return { leaves, parents, root: toyHash(parents[0] + parents[1]) };
}

/** Change exactly one character: the last one becomes the next code point. */
export function changeOneChar(text: string): string {
  if (text === '') return 'x';
  const last = text.charCodeAt(text.length - 1);
  return text.slice(0, -1) + String.fromCharCode(last + 1);
}

/** A leaf change dirties its parent and the root, and nothing else. */
export function changedPath(tampered: Four<boolean>): Changed {
  const [a, b, c, d] = tampered;
  const left = a || b;
  const right = c || d;
  return { leaves: tampered, parents: [left, right], root: left || right };
}
