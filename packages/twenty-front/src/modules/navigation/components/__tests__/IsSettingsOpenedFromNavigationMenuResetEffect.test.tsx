import { render } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { MemoryRouter } from 'react-router-dom';

import { IsSettingsOpenedFromNavigationMenuResetEffect } from '@/navigation/components/IsSettingsOpenedFromNavigationMenuResetEffect';
import { isSettingsOpenedFromNavigationMenuState } from '@/navigation/states/isSettingsOpenedFromNavigationMenuState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';

const renderAt = (pathname: string) =>
  render(
    <JotaiProvider store={jotaiStore}>
      <MemoryRouter initialEntries={[pathname]}>
        <IsSettingsOpenedFromNavigationMenuResetEffect />
      </MemoryRouter>
    </JotaiProvider>,
  );

describe('IsSettingsOpenedFromNavigationMenuResetEffect', () => {
  beforeEach(() => {
    jotaiStore.set(isSettingsOpenedFromNavigationMenuState.atom, true);
  });

  it('keeps the flag on settings pages', () => {
    renderAt('/settings/general');

    expect(jotaiStore.get(isSettingsOpenedFromNavigationMenuState.atom)).toBe(
      true,
    );
  });

  it('resets the flag when leaving settings', () => {
    renderAt('/objects/companies');

    expect(jotaiStore.get(isSettingsOpenedFromNavigationMenuState.atom)).toBe(
      false,
    );
  });
});
