import { describe, it, expect } from 'vitest';
import { toyHash, buildTree, changeOneChar, changedPath } from '@/lib/merkle';
import type { Four } from '@/lib/merkle';

const NAMES: Four<string> = ['Alice', 'Bob', 'Charlie', 'Dave'];

describe('toyHash', () => {
  it('is deterministic and 6 hex digits', () => {
    expect(toyHash('Alice')).toBe(toyHash('Alice'));
    expect(toyHash('Alice')).toMatch(/^[0-9a-f]{6}$/);
  });

  it('gives different hashes for inputs that differ by one character', () => {
    expect(toyHash('Alice')).not.toBe(toyHash('Alicf'));
  });

  it('handles the empty string', () => {
    expect(toyHash('')).toMatch(/^[0-9a-f]{6}$/);
  });
});

describe('buildTree', () => {
  it('hashes pairs of children into parents and parents into the root', () => {
    const t = buildTree(NAMES);
    expect(t.leaves).toEqual(NAMES.map(toyHash));
    expect(t.parents[0]).toBe(toyHash(t.leaves[0] + t.leaves[1]));
    expect(t.parents[1]).toBe(toyHash(t.leaves[2] + t.leaves[3]));
    expect(t.root).toBe(toyHash(t.parents[0] + t.parents[1]));
  });

  it('only changes the hashes on the path above a changed leaf', () => {
    const before = buildTree(NAMES);
    const edited: Four<string> = [NAMES[0], NAMES[1], changeOneChar(NAMES[2]), NAMES[3]];
    const after = buildTree(edited);

    // the changed leaf, its parent and the root move...
    expect(after.leaves[2]).not.toBe(before.leaves[2]);
    expect(after.parents[1]).not.toBe(before.parents[1]);
    expect(after.root).not.toBe(before.root);
    // ...everything on the other branch stays put.
    expect(after.leaves[0]).toBe(before.leaves[0]);
    expect(after.leaves[1]).toBe(before.leaves[1]);
    expect(after.leaves[3]).toBe(before.leaves[3]);
    expect(after.parents[0]).toBe(before.parents[0]);
  });
});

describe('changeOneChar', () => {
  it('changes exactly the last character', () => {
    expect(changeOneChar('Alice')).toBe('Alicf');
    expect(changeOneChar('Bob')).toBe('Boc');
    expect(changeOneChar('Alice')).toHaveLength('Alice'.length);
  });

  it('copes with an empty string', () => {
    expect(changeOneChar('')).toBe('x');
  });
});

describe('changedPath', () => {
  it('marks nothing when nothing is changed', () => {
    expect(changedPath([false, false, false, false])).toEqual({
      leaves: [false, false, false, false],
      parents: [false, false],
      root: false,
    });
  });

  it('marks the parent and root above a changed left leaf', () => {
    const c = changedPath([true, false, false, false]);
    expect(c.parents).toEqual([true, false]);
    expect(c.root).toBe(true);
  });

  it('marks the parent and root above a changed right leaf', () => {
    const c = changedPath([false, false, false, true]);
    expect(c.parents).toEqual([false, true]);
    expect(c.root).toBe(true);
  });

  it('marks both parents when leaves on both branches change', () => {
    const c = changedPath([true, false, true, false]);
    expect(c.parents).toEqual([true, true]);
    expect(c.root).toBe(true);
  });
});
