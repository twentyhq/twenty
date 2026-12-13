import { Dropdown } from '@/ui/layout/dropdown/components/Dropdown';
import { isDropdownOpenComponentState } from '@/ui/layout/dropdown/states/isDropdownOpenComponentState';
import { act, render, screen, waitFor } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';

const setDropdownOpen = (
  store: ReturnType<typeof createStore>,
  dropdownId: string,
  isOpen: boolean,
) => {
  act(() => {
    store.set(
      isDropdownOpenComponentState.atomFamily({ instanceId: dropdownId }),
      isOpen,
    );
  });
};

const renderDropdown = (dropdownId: string) => (
  <Dropdown
    dropdownId={dropdownId}
    clickableComponent={<button type="button">Filter</button>}
    dropdownComponents={<div>Dropdown content</div>}
  />
);

describe('Dropdown', () => {
  it('constrains the menu height after its dropdownId changes', async () => {
    const store = createStore();
    setDropdownOpen(store, 'view-a-filter', true);

    const { rerender } = render(
      <JotaiProvider store={store}>
        {renderDropdown('view-a-filter')}
      </JotaiProvider>,
    );

    await waitFor(() => {
      expect(
        document.getElementById('view-a-filter-options')?.style.maxHeight,
      ).not.toBe('');
    });

    setDropdownOpen(store, 'view-a-filter', false);
    rerender(
      <JotaiProvider store={store}>
        {renderDropdown('view-b-filter')}
      </JotaiProvider>,
    );
    setDropdownOpen(store, 'view-b-filter', true);

    expect(await screen.findByText('Dropdown content')).toBeVisible();
    await waitFor(() => {
      expect(
        document.getElementById('view-b-filter-options')?.style.maxHeight,
      ).not.toBe('');
    });
  });
});
