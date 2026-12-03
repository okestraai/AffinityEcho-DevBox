import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ContentMenu } from '../components/shared/ContentMenu';

vi.mock('../../api/contentApis', () => ({ FlagContent: vi.fn(), HideContent: vi.fn().mockResolvedValue({}) }));

// A card like the Nook card: clipped corners and a click that opens the item.
function Card({ onOpen }: { onOpen: () => void }) {
  return (
    <div data-testid="card" className="overflow-hidden" onClick={onOpen}>
      <ContentMenu contentType="nook" contentId="n1" />
    </div>
  );
}

describe('ContentMenu', () => {
  it('draws the menu outside the clipped card, and using it does not open the card', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(<Card onOpen={onOpen} />);
    await user.click(screen.getByRole('button', { name: 'Content options' }));
    const menu = screen.getByRole('menu');
    expect(screen.getByTestId('card').contains(menu)).toBe(false);
    expect(menu.style.position).toBe('fixed');
    await user.click(screen.getByRole('button', { name: 'Report' }));
    expect(screen.getByText('Report Content')).toBeInTheDocument();
    expect(screen.getByTestId('card').contains(screen.getByText('Report Content'))).toBe(false);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('closes on a click elsewhere', async () => {
    const user = userEvent.setup();
    render(<><Card onOpen={() => {}} /><p>elsewhere</p></>);
    await user.click(screen.getByRole('button', { name: 'Content options' }));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await user.click(screen.getByText('elsewhere'));
    expect(screen.queryByRole('menu')).toBeNull();
  });
});
