import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import React from 'react';
import { MerkleTamper } from '@/components/figures/merkle-tamper';

// vitest runs with `globals: false`, so Testing Library does not register its
// automatic cleanup. Without this, `screen` would also see earlier renders.
afterEach(cleanup);

// Every node renders a label <text> then a hash <text>, in the order: root,
// parent 1, parent 2, leaf 1..4. Pick the hash (odd-index) texts.
function hashes(container: HTMLElement) {
  const texts = Array.from(container.querySelectorAll('text')).map((t) => t.textContent ?? '');
  const hash = (n: number) => texts[n * 2 + 1];
  return {
    root: hash(0),
    parents: [hash(1), hash(2)],
    leaves: [hash(3), hash(4), hash(5), hash(6)],
  };
}

const leafButtons = () => screen.getAllByRole('button', { name: /^Leaf \d/ });

describe('MerkleTamper', () => {
  it('starts untouched with four leaf buttons and a hint', () => {
    render(<MerkleTamper />);
    const buttons = leafButtons();
    expect(buttons).toHaveLength(4);
    buttons.forEach((b) => expect(b).toHaveAttribute('aria-pressed', 'false'));
    expect(screen.getByText(/Click a leaf to change one character/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reset' })).not.toBeInTheDocument();
  });

  it('changes only the hashes above the clicked leaf', () => {
    const { container } = render(<MerkleTamper />);
    const before = hashes(container);

    fireEvent.click(leafButtons()[2]!);
    const after = hashes(container);

    // the clicked leaf, its parent and the root move...
    expect(after.leaves[2]).not.toBe(before.leaves[2]);
    expect(after.parents[1]).not.toBe(before.parents[1]);
    expect(after.root).not.toBe(before.root);
    // ...the other branch and the sibling leaf do not.
    expect(after.leaves[0]).toBe(before.leaves[0]);
    expect(after.leaves[1]).toBe(before.leaves[1]);
    expect(after.leaves[3]).toBe(before.leaves[3]);
    expect(after.parents[0]).toBe(before.parents[0]);

    expect(leafButtons()[2]).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/Highlighted hashes changed/)).toBeInTheDocument();
  });

  it('changes exactly one character of the leaf text', () => {
    const { container } = render(<MerkleTamper />);
    fireEvent.click(leafButtons()[0]!);
    const labels = Array.from(container.querySelectorAll('text')).map((t) => t.textContent);
    expect(labels).toContain('Alicf'); // Alice -> Alicf
    expect(labels).not.toContain('Alice');
  });

  it('clicking the same leaf again restores the original hashes', () => {
    const { container } = render(<MerkleTamper />);
    const before = hashes(container);
    fireEvent.click(leafButtons()[1]!);
    fireEvent.click(leafButtons()[1]!);
    expect(hashes(container)).toEqual(before);
    expect(leafButtons()[1]).toHaveAttribute('aria-pressed', 'false');
  });

  it('Reset restores every leaf and hides itself', () => {
    const { container } = render(<MerkleTamper />);
    const before = hashes(container);
    fireEvent.click(leafButtons()[0]!);
    fireEvent.click(leafButtons()[3]!);

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));

    expect(hashes(container)).toEqual(before);
    leafButtons().forEach((b) => expect(b).toHaveAttribute('aria-pressed', 'false'));
    expect(screen.queryByRole('button', { name: 'Reset' })).not.toBeInTheDocument();
  });

  it('can be operated from the keyboard (Enter and Space)', () => {
    render(<MerkleTamper />);
    const leaf = leafButtons()[0]!;
    fireEvent.keyDown(leaf, { key: 'Enter' });
    expect(leaf).toHaveAttribute('aria-pressed', 'true');
    fireEvent.keyDown(leaf, { key: ' ' });
    expect(leaf).toHaveAttribute('aria-pressed', 'false');
  });
});
