'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import { buildTree, changeOneChar, changedPath } from '@/lib/merkle';
import type { Four } from '@/lib/merkle';

/**
 * Interactive Merkle tree: click a leaf to change one character in it and watch
 * the hashes above it change while the other branch stays put.
 *
 * Drawn as plain SVG and coloured with the shared --pele-* variables from
 * app/globals.css, so it matches the pele diagrams in light and dark mode.
 * Wrap it in <Figure> from MDX.
 */

const NAMES: Four<string> = ['Alice', 'Bob', 'Charlie', 'Dave'];

// Geometry, in viewBox units.
// Kept compact, with large type for its size, so the text stays readable when
// the SVG scales down to a phone-width column.
const WIDTH = 420;
const HEIGHT = 252;
const NODE_H = 48;
const RADIUS = 6; // keep in step with --pele-radius
const LEAF_Y = 194;
const MID_Y = 102;
const ROOT_Y = 10;
const ARROW = 8;
const SPREAD = 10; // where the two arrows meeting at one node land, either side of centre

const LEAF_W = 90;
const LEAF_CX = [45, 155, 265, 375] as const;
const PARENT_W = 110;
const PARENT_CX = [100, 320] as const;
const ROOT_W = 120;
const ROOT_CX = 210;

const FG = 'var(--pele-fg)';
const MUTED = 'var(--pele-muted)';
const ACCENT = 'var(--pele-accent)';

function Edge({
  x1,
  y1,
  x2,
  y2,
  changed,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  changed: boolean;
}) {
  const color = changed ? ACCENT : 'var(--pele-line)';
  const mid = (y1 + y2) / 2;
  return (
    <g>
      <path
        d={`M${x1} ${y1} C${x1} ${mid} ${x2} ${mid} ${x2} ${y2}`}
        fill="none"
        style={{ stroke: color }}
        strokeWidth={changed ? 1.5 : 1}
      />
      <polygon
        points={`${x2 - 4},${y2} ${x2 + 4},${y2} ${x2},${y2 - ARROW}`}
        style={{ fill: color }}
      />
    </g>
  );
}

function Box({
  cx,
  y,
  w,
  label,
  hash,
  changed,
  interactive = false,
}: {
  cx: number;
  y: number;
  w: number;
  label: ReactNode;
  hash: string;
  changed: boolean;
  interactive?: boolean;
}) {
  return (
    <g>
      <rect
        x={cx - w / 2}
        y={y}
        width={w}
        height={NODE_H}
        rx={RADIUS}
        className={
          interactive
            ? 'fill-[var(--pele-surface)] group-hover:fill-[var(--pele-surface-alt)] group-focus-visible:fill-[var(--pele-surface-alt)]'
            : 'fill-[var(--pele-surface)]'
        }
        style={{ stroke: changed ? ACCENT : 'var(--pele-border)' }}
        strokeWidth={changed ? 1.5 : 1}
      />
      <text
        x={cx}
        y={y + 21}
        textAnchor="middle"
        fontSize={15}
        style={{ fill: FG }}
        className="select-none"
      >
        {label}
      </text>
      <text
        x={cx}
        y={y + 39}
        textAnchor="middle"
        fontSize={12.5}
        style={{ fill: changed ? ACCENT : MUTED, fontFamily: 'var(--pele-font-mono)' }}
        className="select-none"
      >
        {hash}
      </text>
    </g>
  );
}

export function MerkleTamper() {
  const [tampered, setTampered] = useState<Four<boolean>>([false, false, false, false]);

  const data = NAMES.map((name, i) => (tampered[i] ? changeOneChar(name) : name)) as Four<string>;
  const tree = buildTree(data);
  const changed = changedPath(tampered);
  const anyChanged = tampered.some(Boolean);

  const toggle = (i: number) =>
    setTampered((t) => t.map((v, k) => (k === i ? !v : v)) as Four<boolean>);

  const leafBottom = LEAF_Y;
  const midBottom = MID_Y + NODE_H + ARROW;
  const rootBottom = ROOT_Y + NODE_H + ARROW;

  return (
    <div>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="group"
        aria-label="A Merkle tree with four leaves. Click a leaf to change one character in it."
        className="mx-auto block h-auto w-full max-w-[460px]"
        style={{ fontFamily: 'var(--pele-font)' }}
      >
        {/* edges first, so the boxes sit on top of them */}
        {LEAF_CX.map((cx, i) => {
          const parent = Math.floor(i / 2);
          return (
            <Edge
              key={`leaf-edge-${i}`}
              x1={cx}
              y1={leafBottom}
              x2={PARENT_CX[parent]! + (i % 2 === 0 ? -SPREAD : SPREAD)}
              y2={midBottom}
              changed={changed.leaves[i as 0 | 1 | 2 | 3]}
            />
          );
        })}
        {PARENT_CX.map((cx, j) => (
          <Edge
            key={`parent-edge-${j}`}
            x1={cx}
            y1={MID_Y}
            x2={ROOT_CX + (j === 0 ? -SPREAD : SPREAD)}
            y2={rootBottom}
            changed={changed.parents[j as 0 | 1]}
          />
        ))}

        <Box
          cx={ROOT_CX}
          y={ROOT_Y}
          w={ROOT_W}
          label="Merkle root"
          hash={tree.root}
          changed={changed.root}
        />
        {PARENT_CX.map((cx, j) => (
          <Box
            key={`parent-${j}`}
            cx={cx}
            y={MID_Y}
            w={PARENT_W}
            label={j === 0 ? 'L1 + L2' : 'L3 + L4'}
            hash={tree.parents[j as 0 | 1]}
            changed={changed.parents[j as 0 | 1]}
          />
        ))}
        {LEAF_CX.map((cx, i) => {
          const text = data[i as 0 | 1 | 2 | 3];
          const on = tampered[i as 0 | 1 | 2 | 3];
          return (
            <g
              key={`leaf-${i}`}
              role="button"
              tabIndex={0}
              aria-pressed={on}
              aria-label={`Leaf ${i + 1}, ${text}. ${on ? 'Changed' : 'Original'}. Press to ${
                on ? 'restore it' : 'change one character'
              }.`}
              onClick={() => toggle(i)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  toggle(i);
                }
              }}
              className="group cursor-pointer outline-none"
            >
              <Box
                cx={cx}
                y={LEAF_Y}
                w={LEAF_W}
                label={
                  on ? (
                    <>
                      {text.slice(0, -1)}
                      <tspan style={{ fill: ACCENT }}>{text.slice(-1)}</tspan>
                    </>
                  ) : (
                    text
                  )
                }
                hash={tree.leaves[i as 0 | 1 | 2 | 3]}
                changed={on}
                interactive
              />
            </g>
          );
        })}
      </svg>

      <div className="mt-3 flex items-center justify-between gap-4 text-xs text-neutral-500 dark:text-neutral-400">
        <p aria-live="polite">
          {anyChanged
            ? 'Highlighted hashes changed. Everything else is untouched.'
            : 'Click a leaf to change one character in it.'}
        </p>
        {anyChanged ? (
          <button
            type="button"
            onClick={() => setTampered([false, false, false, false])}
            className="shrink-0 underline underline-offset-2 decoration-neutral-400 hover:text-neutral-900 dark:decoration-neutral-600 dark:hover:text-neutral-100"
          >
            Reset
          </button>
        ) : null}
      </div>
      <p className="mt-1 text-[11px] text-neutral-400 dark:text-neutral-500">
        Short toy hashes for illustration. Real trees use SHA-256.
      </p>
    </div>
  );
}
