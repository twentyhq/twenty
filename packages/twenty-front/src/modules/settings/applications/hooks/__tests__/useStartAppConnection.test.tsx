import { act, renderHook } from '@testing-library/react';

import { useStartAppConnection } from '@/settings/applications/hooks/useStartAppConnection';

const mockTriggerAppOAuth = jest.fn();

jest.mock('@/settings/applications/hooks/useTriggerAppOAuth', () => ({
  useTriggerAppOAuth: () => ({ triggerAppOAuth: mockTriggerAppOAuth }),
}));

jest.mock('~/hooks/useNavigateSettings', () => ({
  useNavigateSettings: () => jest.fn(),
}));

describe('useStartAppConnection', () => {
  beforeEach(() => {
    mockTriggerAppOAuth.mockClear();
    window.history.pushState({}, '', '/settings/app-preferences?tab=1#general');
  });

  it('sends the user back to the page they started from when the connection fails', async () => {
    const { result } = renderHook(() => useStartAppConnection());

    await act(() =>
      result.current.startAppConnection({
        applicationId: 'app-1',
        connectionProviderName: 'google-meet-user',
        connectionProviderType: 'oauth',
        redirectLocation: '/settings/app-preferences/app-1#general',
      }),
    );

    expect(mockTriggerAppOAuth).toHaveBeenCalledTimes(1);
    expect(mockTriggerAppOAuth).toHaveBeenCalledWith({
      applicationId: 'app-1',
      providerName: 'google-meet-user',
      reconnectingConnectedAccountId: undefined,
      redirectLocation: '/settings/app-preferences/app-1#general',
      errorRedirectLocation: '/settings/app-preferences?tab=1#general',
    });
  });
});
