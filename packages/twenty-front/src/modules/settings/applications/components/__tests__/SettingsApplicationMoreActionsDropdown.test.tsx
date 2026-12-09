import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'jotai';
import { type ReactNode } from 'react';

import {
  SettingsApplicationMoreActionsDropdown,
  type SettingsApplicationMoreActionsUninstall,
} from '@/settings/applications/components/SettingsApplicationMoreActionsDropdown';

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
  uninstall = { onUninstall: jest.fn() },
}: {
  onMarketplaceClick?: () => void;
  uninstall?: SettingsApplicationMoreActionsUninstall;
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
      uninstall={uninstall}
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

    renderDropdown({
      uninstall: { onUninstall: jest.fn(), disabledReason: DISABLED_REASON },
    });
    await openMenu(user);

    const uninstallItem = screen.getByRole('menuitem', { name: 'Uninstall' });

    expect(uninstallItem).toBeDisabled();

    await user.click(uninstallItem);

    expect(mockOpenDialog).not.toHaveBeenCalled();

    act(() => {
      (uninstallItem.parentElement as HTMLElement).focus();
    });

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      DISABLED_REASON,
    );
  });

  it('starts the uninstall progress at 10% before the first progress event', () => {
    renderDropdown({
      uninstall: { onUninstall: jest.fn(), isUninstalling: true },
    });

    expect(
      screen.getByRole('button', { name: 'Uninstalling (10%)' }),
    ).toBeInTheDocument();
  });

  it('shows the uninstall progress once it passes 10%', () => {
    renderDropdown({
      uninstall: {
        onUninstall: jest.fn(),
        isUninstalling: true,
        uninstallProgress: 60,
      },
    });

    expect(
      screen.getByRole('button', { name: 'Uninstalling (60%)' }),
    ).toBeInTheDocument();
  });
});
