// Admin country picker for limiting a Global forum to some countries.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { CountryMultiSelect } from '../admin/components/CountryMultiSelect';

function Harness({ initial = [] as string[], onChange = (_: string[]) => {} }) {
  const [value, setValue] = useState<string[]>(initial);
  return (
    <CountryMultiSelect
      value={value}
      onChange={(codes) => {
        setValue(codes);
        onChange(codes);
      }}
    />
  );
}

describe('CountryMultiSelect', () => {
  it('shows "All countries" when nothing is picked', () => {
    render(<Harness />);
    expect(screen.getByText('All countries')).toBeInTheDocument();
  });

  it('adds a searched country and removes it again', async () => {
    const changes: string[][] = [];
    render(<Harness onChange={(c) => changes.push(c)} />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Countries'), 'Nigeria');
    await user.click(screen.getByRole('button', { name: /Nigeria/ }));
    expect(changes[changes.length - 1]).toEqual(['NG']);
    expect(screen.queryByText('All countries')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Remove Nigeria' }));
    expect(changes[changes.length - 1]).toEqual([]);
    expect(screen.getByText('All countries')).toBeInTheDocument();
  });

  it('adds the first match with Enter and does not offer picked countries again', async () => {
    const changes: string[][] = [];
    render(<Harness initial={['GH']} onChange={(c) => changes.push(c)} />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Countries'), 'ghana');
    expect(screen.queryByRole('listbox')).toBeNull();
    await user.clear(screen.getByLabelText('Countries'));
    await user.type(screen.getByLabelText('Countries'), 'kenya{Enter}');
    expect(changes[changes.length - 1]).toEqual(['GH', 'KE']);
  });
});
