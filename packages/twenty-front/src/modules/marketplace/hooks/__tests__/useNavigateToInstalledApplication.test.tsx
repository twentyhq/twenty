import { type MockedResponse } from '@apollo/client/testing';
import { MockedProvider } from '@apollo/client/testing/react';
import { act, renderHook } from '@testing-library/react';
import { type ReactNode } from 'react';
import { SettingsPath } from 'twenty-shared/types';

import { useNavigateToInstalledApplication } from '@/marketplace/hooks/useNavigateToInstalledApplication';
import {
  type ApplicationConnectionProviderFragmentFragment,
  ConnectionProviderScope,
  MyApplicationPreferencesDocument,
} from '~/generated-metadata/graphql';

const APPLICATION_ID = 'installed-application-id';

const mockNavigateSettings = jest.fn();

jest.mock('~/hooks/useNavigateSettings', () => ({
  useNavigateSettings: () => mockNavigateSettings,
}));

const USER_CONNECTION_PROVIDER: ApplicationConnectionProviderFragmentFragment =
  {
    __typename: 'ApplicationConnectionProvider',
    id: 'connection-provider-id',
    applicationId: APPLICATION_ID,
    type: 'oauth',
    name: 'linear',
    displayName: 'Linear',
    scope: ConnectionProviderScope.USER,
    logoUrl: null,
    hasConnectionCheck: false,
    oauth: {
      __typename: 'ApplicationConnectionProviderOAuthConfig',
      scopes: [],
      isClientCredentialsConfigured: true,
    },
  };

const buildApplicationPreferencesMock = (
  connectionProviders: ApplicationConnectionProviderFragmentFragment[],
): MockedResponse => ({
  request: { query: MyApplicationPreferencesDocument },
  result: {
    data: {
      myApplicationPreferences: [
        {
          __typename: 'ApplicationPreferences',
          applicationId: APPLICATION_ID,
          settingsMenuItems: [],
          variables: [],
          connectionProviders,
        },
      ],
    },
  },
});

const renderNavigateToInstalledApplication = (mocks: MockedResponse[]) =>
  renderHook(() => useNavigateToInstalledApplication(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <MockedProvider mocks={mocks}>{children}</MockedProvider>
    ),
  });

describe('useNavigateToInstalledApplication', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('opens the app preferences when the user has an account to connect', async () => {
    const { result } = renderNavigateToInstalledApplication([
      buildApplicationPreferencesMock([USER_CONNECTION_PROVIDER]),
    ]);

    await act(() =>
      result.current.navigateToInstalledApplication(APPLICATION_ID),
    );

    expect(mockNavigateSettings).toHaveBeenCalledTimes(1);
    expect(mockNavigateSettings).toHaveBeenCalledWith(
      SettingsPath.AppPreferencesApp,
      { applicationId: APPLICATION_ID },
    );
  });

  it('opens the application settings when the app has no account to connect', async () => {
    const { result } = renderNavigateToInstalledApplication([
      buildApplicationPreferencesMock([]),
    ]);

    await act(() =>
      result.current.navigateToInstalledApplication(APPLICATION_ID),
    );

    expect(mockNavigateSettings).toHaveBeenCalledTimes(1);
    expect(mockNavigateSettings).toHaveBeenCalledWith(
      SettingsPath.ApplicationDetail,
      { applicationId: APPLICATION_ID },
    );
  });

  it('opens the application settings when the app preferences cannot be loaded', async () => {
    const { result } = renderNavigateToInstalledApplication([
      {
        request: { query: MyApplicationPreferencesDocument },
        error: new Error('Network error'),
      },
    ]);

    await act(() =>
      result.current.navigateToInstalledApplication(APPLICATION_ID),
    );

    expect(mockNavigateSettings).toHaveBeenCalledTimes(1);
    expect(mockNavigateSettings).toHaveBeenCalledWith(
      SettingsPath.ApplicationDetail,
      { applicationId: APPLICATION_ID },
    );
  });
});
