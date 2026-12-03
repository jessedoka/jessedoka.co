import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { Figure } from '@/components/figure';

describe('Figure', () => {
  it('renders children inside the figure and the caption in a figcaption', () => {
    const { container } = render(
      <Figure caption="Change one leaf and the root changes.">
        <svg data-testid="art" />
      </Figure>
    );
    const figure = container.querySelector('figure');
    expect(figure).toBeInTheDocument();
    expect(figure).toContainElement(screen.getByTestId('art'));
    expect(container.querySelector('figcaption')).toHaveTextContent(
      'Change one leaf and the root changes.'
    );
  });

  it('accepts JSX as the caption', () => {
    render(
      <Figure
        caption={
          <>
            Read the <a href="/blog/merkle-trees">full post</a>.
          </>
        }
      >
        <svg />
      </Figure>
    );
    expect(screen.getByRole('link', { name: 'full post' })).toHaveAttribute(
      'href',
      '/blog/merkle-trees'
    );
  });

  it('omits the figcaption when there is no caption', () => {
    const { container } = render(
      <Figure>
        <svg />
      </Figure>
    );
    expect(container.querySelector('figcaption')).not.toBeInTheDocument();
  });

  it('opts out of prose styling so typography rules do not leak into the figure', () => {
    const { container } = render(
      <Figure caption="x">
        <svg />
      </Figure>
    );
    expect(container.querySelector('figure')).toHaveClass('not-prose');
  });
});
