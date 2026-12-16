import { render, screen, waitFor } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';

import { NavigationMenuSectionIdContext } from '@/navigation-menu-item/common/contexts/NavigationMenuSectionIdContext';
import { navigationMenuSectionRenderedHeightFamilyState } from '@/navigation-menu-item/common/states/navigationMenuSectionRenderedHeightFamilyState';
import { NavigationMenuItemEntrance } from '@/navigation-menu-item/edit/components/NavigationMenuItemEntrance';

const SECTION_ID = 'section-id';

const renderEntrance = ({
  sectionHeightBeforeModeSwitch,
}: {
  sectionHeightBeforeModeSwitch: number | null;
}) => {
  const store = createStore();
  store.set(
    navigationMenuSectionRenderedHeightFamilyState.atomFamily(SECTION_ID),
    sectionHeightBeforeModeSwitch,
  );

  jest
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(0, 0, 200, 28));

  render(
    <JotaiProvider store={store}>
      <NavigationMenuSectionIdContext.Provider value={SECTION_ID}>
        <NavigationMenuItemEntrance>
          <button type="button">Add item</button>
        </NavigationMenuItemEntrance>
      </NavigationMenuSectionIdContext.Provider>
    </JotaiProvider>,
  );

  return screen.getByRole('button', { name: 'Add item' }).parentElement;
};

describe('NavigationMenuItemEntrance', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('grows and fades in, then releases its content', async () => {
    const container = renderEntrance({ sectionHeightBeforeModeSwitch: null });

    expect(container).toHaveStyle({ height: '0px', opacity: '0' });

    await waitFor(() => expect(container?.style.height).toBe(''), {
      timeout: 3000,
    });
    expect(container?.style.opacity).toBe('');
  });

  it('stays still while its section animates a mode switch', () => {
    const container = renderEntrance({ sectionHeightBeforeModeSwitch: 120 });

    expect(container?.style.height).toBe('');
  });
});
