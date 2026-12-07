import { render, screen } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';

import {
  type CurrentWorkspace,
  currentWorkspaceState,
} from '@/auth/states/currentWorkspaceState';
import { SettingsApplicationConnectCard } from '@/settings/app-preferences/components/SettingsApplicationConnectCard';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';

jest.mock('@/settings/applications/hooks/useStartAppConnection', () => ({
  useStartAppConnection: () => ({ startAppConnection: jest.fn() }),
}));

const renderCard = (logoUrl: string | null) =>
  render(
    <JotaiProvider store={jotaiStore}>
      <SettingsApplicationConnectCard
        applicationId="application-id"
        connectionProvider={{
          name: 'linkedin',
          type: 'custom',
          displayName: 'LinkedIn',
          logoUrl,
        }}
        title="Connect with LinkedIn"
        redirectLocation="/settings"
      />
    </JotaiProvider>,
  );

describe('SettingsApplicationConnectCard', () => {
  it('should show the connection provider logo', () => {
    renderCard('https://example.com/linkedin.svg');

    expect(screen.getByRole('img', { name: 'LinkedIn' })).toBeInTheDocument();
  });

  it('should show the app logo when the connection provider has none', () => {
    jotaiStore.set(currentWorkspaceState.atom, {
      installedApplications: [{ id: 'application-id', name: 'Meet' }],
    } as CurrentWorkspace);

    renderCard(null);

    // jsdom never loads images, so the avatar shows the app's initial
    expect(screen.getByText('M')).toBeInTheDocument();
  });
});
