import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { MemoryRouter } from 'react-router-dom';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { MainNavigationDrawerEmptyState } from '@/navigation/components/MainNavigationDrawerEmptyState';
import { type MainNavigationDrawerEmptyStateReason } from '@/navigation/types/MainNavigationDrawerEmptyStateReason';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { mockedUserData } from '~/testing/mock-data/users';

const mockEnterLayoutCustomizationMode = jest.fn();

jest.mock(
  '@/layout-customization/hooks/useEnterLayoutCustomizationMode',
  () => ({
    useEnterLayoutCustomizationMode: () => ({
      enterLayoutCustomizationMode: mockEnterLayoutCustomizationMode,
    }),
  }),
);

jest.mock('@/workspace/hooks/useIsFeatureEnabled', () => ({
  useIsFeatureEnabled: () => true,
}));

jest.mock('twenty-ui/utilities', () => ({
  ...jest.requireActual('twenty-ui/utilities'),
  useIsMobile: () => false,
}));

const renderEmptyState = ({
  reason,
  permissionFlags,
}: {
  reason: MainNavigationDrawerEmptyStateReason;
  permissionFlags: PermissionFlagType[];
}) => {
  const store = createStore();

  store.set(currentUserWorkspaceState.atom, {
    ...mockedUserData.currentUserWorkspace,
    permissionFlags,
  });

  render(
    <I18nProvider i18n={i18n}>
      <JotaiProvider store={store}>
        <MemoryRouter>
          <MainNavigationDrawerEmptyState
            reason={reason}
            containerId="sales-tab-id"
          />
        </MemoryRouter>
      </JotaiProvider>
    </I18nProvider>,
  );
};

describe('MainNavigationDrawerEmptyState', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('invites editors to fill an empty tab', async () => {
    renderEmptyState({
      reason: 'empty-tab',
      permissionFlags: [
        PermissionFlagType.NAVIGATION_UPDATE,
        PermissionFlagType.RECORD_LAYOUT_UPDATE,
      ],
    });

    expect(screen.getByText('Empty tab')).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: 'Customize tab' }),
    );

    expect(mockEnterLayoutCustomizationMode).toHaveBeenCalledTimes(1);
  });

  it('tells editors when rules hide every item of the tab', () => {
    renderEmptyState({
      reason: 'hidden-tab',
      permissionFlags: [
        PermissionFlagType.NAVIGATION_UPDATE,
        PermissionFlagType.RECORD_LAYOUT_UPDATE,
      ],
    });

    expect(screen.getByText('Tab not shared')).toBeInTheDocument();
    expect(
      screen.getByText(
        "Visibility rules hide this tab's content from your role.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Customize tab' }),
    ).toBeInTheDocument();
  });

  it('shows the others that the tab is not shared, without an action', () => {
    renderEmptyState({ reason: 'hidden-tab', permissionFlags: [] });

    expect(screen.getByText('Tab not shared')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
