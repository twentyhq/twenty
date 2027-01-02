import {
  metadataStoreState,
  type MetadataEntityStoreStatus,
} from '@/metadata-store/states/metadataStoreState';
import { MainNavigationDrawerScrollableItems } from '@/navigation/components/MainNavigationDrawerScrollableItems';
import { render, screen } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';

jest.mock('@/navigation/hooks/useMainNavigationDrawerEmptyState', () => ({
  useMainNavigationDrawerEmptyState: () => ({
    activeNavigationMenuTab: null,
    emptyStateReason: null,
    isEditingEmptyTab: false,
  }),
}));

jest.mock('@/getting-started/components/GettingStartedOpenedSection', () => ({
  GettingStartedOpenedSection: () => null,
}));

jest.mock(
  '@/navigation-menu-item/display/sections/components/NavigationDrawerOpenedSection',
  () => ({ NavigationDrawerOpenedSection: () => <div>Opened</div> }),
);

jest.mock(
  '@/navigation-menu-item/display/containers/components/NavigationMenuTabContent',
  () => ({ NavigationMenuTabContent: () => <div>Workspace</div> }),
);

const renderWithNavigationMenuItemsStatus = (
  status: MetadataEntityStoreStatus,
) => {
  const store = createStore();

  store.set(metadataStoreState.atomFamily('navigationMenuItems'), {
    current: [],
    draft: [],
    status,
  });

  render(
    <JotaiProvider store={store}>
      <MainNavigationDrawerScrollableItems />
    </JotaiProvider>,
  );
};

describe('MainNavigationDrawerScrollableItems', () => {
  it('should not show the current object as opened outside the menu before the menu is loaded', () => {
    renderWithNavigationMenuItemsStatus('empty');

    expect(screen.queryByText('Opened')).not.toBeInTheDocument();
    expect(screen.queryByText('Workspace')).not.toBeInTheDocument();
  });

  it.each(['up-to-date', 'draft-pending'] as const)(
    'should show the menu when its items are %s',
    async (status) => {
      renderWithNavigationMenuItemsStatus(status);

      expect(await screen.findByText('Workspace')).toBeInTheDocument();
      expect(screen.getByText('Opened')).toBeInTheDocument();
    },
  );
});
