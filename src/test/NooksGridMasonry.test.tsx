import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NooksGrid, masonryColumns } from '../components/dashboard/Nooks/NooksGrid';

vi.mock('../components/dashboard/Nooks/NooksCard', () => ({
  NookCard: ({ nook }: any) => <div data-testid="card">{nook.title}</div>,
}));

describe('Nooks masonry', () => {
  it('deals cards across columns left to right, so the newest read across the top', () => {
    expect(masonryColumns([1, 2, 3, 4, 5, 6, 7], 3)).toEqual([[1, 4, 7], [2, 5], [3, 6]]);
    expect(masonryColumns([1, 2], 1)).toEqual([[1, 2]]);
  });

  it('stacks cards in independent columns instead of rows that stretch to the tallest card', () => {
    Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true });
    const nooks = Array.from({ length: 5 }, (_, i) => ({ id: `n${i}`, title: `Nook ${i}` }));
    render(
      <NooksGrid
        nooks={nooks}
        viewMode="all"
        totalCount={5}
        onNookClick={() => {}}
        onCreateClick={() => {}}
        onViewModeChange={() => {}}
        onResetFilters={() => {}}
      />,
    );
    const grid = screen.getByTestId('nooks-masonry');
    expect(grid.className).toContain('items-start');
    const columns = Array.from(grid.children);
    expect(columns).toHaveLength(3);
    expect(columns[0].textContent).toBe('Nook 0Nook 3');
    expect(columns[2].textContent).toBe('Nook 2');
  });
});
