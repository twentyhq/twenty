import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'jotai';
import { type ReactNode } from 'react';

import { SettingsApplicationMoreActionsDropdown } from '@/settings/applications/components/SettingsApplicationMoreActionsDropdown';

const mockOpenDialog = jest.fn();

jest.mock('@/ui/layout/dialog/hooks/useDialog', () => ({
  useDialog: jest.fn(() => ({
    openDialog: mockOpenDialog,
  })),
}));

jest.mock('@/ui/layout/dialog/components/ConfirmationDialog', () => ({
  ConfirmationDialog: () => null,
}));

const DISABLED_REASON =
  'Transfer the app ownership or uninstall it from all other workspaces first.';

const Wrapper = ({ children }: { children: ReactNode }) => (
  <I18nProvider i18n={i18n}>
    <Provider>{children}</Provider>
  </I18nProvider>
);

const renderDropdown = ({
  onMarketplaceClick = jest.fn(),
  isUninstalling,
  uninstallProgress,
  uninstallDisabledReason,
}: {
  onMarketplaceClick?: () => void;
  isUninstalling?: boolean;
  uninstallProgress?: number;
  uninstallDisabledReason?: string;
} = {}) =>
  render(
    <SettingsApplicationMoreActionsDropdown
      applicationId="application-id"
      links={[
        {
          label: 'View in marketplace',
          Icon: null,
          onClick: onMarketplaceClick,
        },
      ]}
      onUninstall={jest.fn()}
      isUninstalling={isUninstalling}
      uninstallProgress={uninstallProgress}
      uninstallDisabledReason={uninstallDisabledReason}
    />,
    { wrapper: Wrapper },
  );

const openMenu = async (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: 'More actions' }));

describe('SettingsApplicationMoreActionsDropdown', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('opens the marketplace link from the menu', async () => {
    const user = userEvent.setup();
    const onMarketplaceClick = jest.fn();

    renderDropdown({ onMarketplaceClick });
    await openMenu(user);
    await user.click(
      screen.getByRole('menuitem', { name: 'View in marketplace' }),
    );

    expect(onMarketplaceClick).toHaveBeenCalledTimes(1);
  });

  it('asks for confirmation before uninstalling', async () => {
    const user = userEvent.setup();

    renderDropdown();
    await openMenu(user);
    await user.click(screen.getByRole('menuitem', { name: /Uninstall/ }));

    expect(mockOpenDialog).toHaveBeenCalledTimes(1);
  });

  it('disables the uninstall and explains why when a reason is given', async () => {
    const user = userEvent.setup();

    renderDropdown({ uninstallDisabledReason: DISABLED_REASON });
    await openMenu(user);

    const uninstallItem = screen.getByRole('menuitem', { name: 'Uninstall' });

    expect(uninstallItem).toBeDisabled();

    await user.click(uninstallItem);

    expect(mockOpenDialog).not.toHaveBeenCalled();

    act(() => {
      uninstallItem.parentElement?.focus();
    });

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      DISABLED_REASON,
    );
  });

  it('starts the uninstall progress at 10% before the first progress event', () => {
    renderDropdown({ isUninstalling: true });

    expect(
      screen.getByRole('button', { name: 'Uninstalling (10%)' }),
    ).toBeInTheDocument();
  });

  it('shows the uninstall progress once it passes 10%', () => {
    renderDropdown({ isUninstalling: true, uninstallProgress: 60 });

    expect(
      screen.getByRole('button', { name: 'Uninstalling (60%)' }),
    ).toBeInTheDocument();
  });
});
