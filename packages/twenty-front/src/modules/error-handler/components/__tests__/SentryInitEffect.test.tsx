import { act, render, waitFor } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';

import { currentUserState } from '@/auth/states/currentUserState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { isCurrentUserLoadedState } from '@/auth/states/isCurrentUserLoadedState';
import { sentryConfigState } from '@/client-config/states/sentryConfigState';
import { SentryInitEffect } from '@/error-handler/components/SentryInitEffect';
import {
  mockCurrentWorkspace,
  mockedUserData,
} from '~/testing/mock-data/users';

const mockStopReplay = jest.fn().mockResolvedValue(undefined);

jest.mock('@sentry/react', () => ({
  init: jest.fn(),
  browserTracingIntegration: jest.fn(),
  globalHandlersIntegration: jest.fn(),
  setUser: jest.fn(),
  addIntegration: jest.fn(),
  getReplay: jest.fn(),
  replayIntegration: jest.fn(() => 'replay'),
}));

const { init, setUser, addIntegration, getReplay } =
  jest.requireMock('@sentry/react');

describe('SentryInitEffect', () => {
  it('should initialize Sentry once the config is known, then follow the user and the workspace sharing policy', async () => {
    const store = createStore();

    render(
      <JotaiProvider store={store}>
        <SentryInitEffect />
      </JotaiProvider>,
    );

    expect(init).not.toHaveBeenCalled();

    act(() =>
      store.set(sentryConfigState.atom, { dsn: 'https://key@sentry.test/1' }),
    );

    await waitFor(() => expect(setUser).toHaveBeenLastCalledWith(null));
    expect(init).toHaveBeenCalledTimes(1);
    expect(addIntegration).not.toHaveBeenCalled();

    act(() => store.set(currentUserState.atom, mockedUserData));

    expect(setUser).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: mockedUserData.id }),
    );

    act(() => {
      store.set(currentWorkspaceState.atom, mockCurrentWorkspace);
      store.set(isCurrentUserLoadedState.atom, true);
    });

    expect(setUser).toHaveBeenLastCalledWith(
      expect.objectContaining({
        id: mockedUserData.id,
        workspaceId: mockCurrentWorkspace.id,
      }),
    );
    expect(addIntegration).toHaveBeenCalledWith('replay');

    getReplay.mockReturnValue({
      getReplayId: () => 'replay-id',
      stop: mockStopReplay,
    });
    act(() =>
      store.set(currentWorkspaceState.atom, {
        ...mockCurrentWorkspace,
        aiDataPolicy: {
          requiredDataResidencyRegion: null,
          isZeroDataRetentionRequired: false,
          isProductImprovementDataSharingEnabled: false,
        },
      }),
    );

    expect(mockStopReplay).toHaveBeenCalledTimes(1);
  });
});
