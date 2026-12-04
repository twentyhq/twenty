import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

import { Select } from '@/ui/input/components/Select';

const Wrapper = ({ children }: { children: ReactNode }) => (
  <JotaiProvider store={createStore()}>{children}</JotaiProvider>
);

describe('Select disabled option with a description', () => {
  it('shows the description on hover and ignores clicks', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();

    render(
      <Select
        dropdownId="select-dropdown"
        options={[
          { label: 'Option A', value: 'a' },
          {
            label: 'Option B',
            value: 'b',
            disabled: true,
            description: 'Not available here',
          },
        ]}
        value="a"
        onChange={onChange}
      />,
      { wrapper: Wrapper },
    );

    await user.click(screen.getByText('Option A'));
    const disabledOption = await screen.findByRole('option', {
      name: 'Option B',
    });

    expect(disabledOption).toHaveAttribute('aria-disabled', 'true');

    await user.hover(disabledOption);

    expect(
      await screen.findByText('Not available here', {}, { timeout: 2000 }),
    ).toBeInTheDocument();

    await user.click(disabledOption);

    expect(onChange).not.toHaveBeenCalled();
  });
});
