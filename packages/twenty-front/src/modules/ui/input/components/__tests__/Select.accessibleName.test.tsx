import { render, screen } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';

import { Select } from '@/ui/input/components/Select';

describe('Select accessible name', () => {
  it('names the trigger with its aria label and keeps the selected value', () => {
    render(
      <JotaiProvider store={createStore()}>
        <Select
          dropdownId="select-dropdown"
          ariaLabel="Accent color"
          options={[
            { label: 'Violet', value: 'violet' },
            { label: 'Blue', value: 'blue' },
          ]}
          value="violet"
          onChange={jest.fn()}
        />
      </JotaiProvider>,
    );

    expect(
      screen.getByRole('button', { name: 'Accent color Violet' }),
    ).toBeInTheDocument();
  });
});
