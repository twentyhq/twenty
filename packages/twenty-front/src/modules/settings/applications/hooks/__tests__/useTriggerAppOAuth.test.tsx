import { act, renderHook } from '@testing-library/react';

import { useTriggerAppOAuth } from '@/settings/applications/hooks/useTriggerAppOAuth';

const mockRedirect = jest.fn();
const mockUseMutation = jest.fn();

jest.mock('@apollo/client/react', () => ({
  ...jest.requireActual('@apollo/client/react'),
  useMutation: () => mockUseMutation(),
}));

jest.mock('@/domain-manager/hooks/useRedirect', () => ({
  useRedirect: () => ({ redirect: mockRedirect }),
}));

describe('useTriggerAppOAuth', () => {
  beforeEach(() => {
    mockRedirect.mockClear();
    mockUseMutation.mockReturnValue([
      jest.fn().mockResolvedValue({
        data: {
          generateTransientToken: { transientToken: { token: 'transient' } },
        },
      }),
    ]);
  });

  it('redirects to the authorize endpoint with the transient token', async () => {
    const { result } = renderHook(() => useTriggerAppOAuth());

    await act(() =>
      result.current.triggerAppOAuth({
        applicationId: 'app-1',
        providerName: 'linear',
        reconnectingConnectedAccountId: 'account-1',
        redirectLocation: '/settings/app-preferences/app-1#general',
        errorRedirectLocation: '/settings/app-preferences',
      }),
    );

    const authorizeUrl = new URL(mockRedirect.mock.calls[0][0], 'http://test');

    expect(authorizeUrl.pathname).toMatch(/\/auth\/apps\/authorize$/);
    expect(Object.fromEntries(authorizeUrl.searchParams)).toEqual({
      applicationId: 'app-1',
      providerName: 'linear',
      transientToken: 'transient',
      reconnectingConnectedAccountId: 'account-1',
      redirectLocation: '/settings/app-preferences/app-1#general',
      errorRedirectLocation: '/settings/app-preferences',
    });
  });
});
