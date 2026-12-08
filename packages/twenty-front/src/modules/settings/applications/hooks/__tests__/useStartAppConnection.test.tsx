import { act, renderHook } from '@testing-library/react';
import { type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';

import { useStartAppConnection } from '@/settings/applications/hooks/useStartAppConnection';

const mockTriggerAppOAuth = jest.fn();

jest.mock('@/settings/applications/hooks/useTriggerAppOAuth', () => ({
  useTriggerAppOAuth: () => ({ triggerAppOAuth: mockTriggerAppOAuth }),
}));

jest.mock('~/hooks/useNavigateSettings', () => ({
  useNavigateSettings: () => jest.fn(),
}));

const Wrapper = ({ children }: { children: ReactNode }) => (
  <MemoryRouter initialEntries={['/settings/app-preferences?tab=1#general']}>
    {children}
  </MemoryRouter>
);

describe('useStartAppConnection', () => {
  beforeEach(() => {
    mockTriggerAppOAuth.mockClear();
  });

  it('sends the user back to the page they started from when the connection fails', async () => {
    const { result } = renderHook(() => useStartAppConnection(), {
      wrapper: Wrapper,
    });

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
