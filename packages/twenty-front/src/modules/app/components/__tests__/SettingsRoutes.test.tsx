import { render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation, useRoutes } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';

import { createSettingsRouteObjects } from '@/app/components/SettingsRoutes';

jest.mock('@/settings/components/SettingsProtectedRouteWrapper', () => ({
  SettingsProtectedRouteWrapper: () => <div>No access</div>,
}));

const LocationProbe = () => {
  const { pathname } = useLocation();

  return <div data-testid="location">{pathname}</div>;
};

const TestRoutes = () =>
  useRoutes([
    {
      path: AppPath.SettingsCatchAll.replace('/*', ''),
      children: createSettingsRouteObjects({}),
    },
    { path: AppPath.NotFoundWildcard, element: <LocationProbe /> },
  ]);

const renderAt = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <TestRoutes />
    </MemoryRouter>,
  );

describe('SettingsRoutes for a member without the Developers permission', () => {
  it.each([
    ['/settings/developers#webhooks', '/outgoing-webhooks'],
    ['/settings/mcp-apis#webhooks', '/outgoing-webhooks'],
    ['/settings/developers/webhooks/new', '/outgoing-webhooks/new'],
    ['/settings/developers/webhooks/id', '/outgoing-webhook/id'],
    ['/settings/mcp-apis/webhooks/id', '/outgoing-webhook/id'],
  ])('redirects the old webhook link %s to %s', (oldUrl, newPath) => {
    renderAt(oldUrl);

    expect(screen.getByTestId('location').textContent).toBe(newPath);
  });

  it('keeps the Developers page behind its permission', () => {
    renderAt('/settings/developers');

    expect(screen.getByText('No access')).toBeInTheDocument();
  });
});
