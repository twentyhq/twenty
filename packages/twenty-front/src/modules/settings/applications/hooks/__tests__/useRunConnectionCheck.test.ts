import { act, renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';

import { useRunConnectionCheck } from '@/settings/applications/hooks/useRunConnectionCheck';
import { connectionCheckFamilyState } from '@/settings/applications/states/connectionCheckFamilyState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { ApplicationHealthStatus } from '~/generated-metadata/graphql';

const mockRunConnectionCheck = jest.fn();

jest.mock('@apollo/client/react', () => ({
  ...jest.requireActual('@apollo/client/react'),
  useMutation: () => [mockRunConnectionCheck],
}));

const CONNECTED_ACCOUNT_ID = 'connected-account-id';

const WARNING_RESULT = {
  __typename: 'ApplicationHealthCheckResult' as const,
  status: ApplicationHealthStatus.WARNING,
  title: 'GitHub is not installed on any of your accounts',
  description: null,
  action: null,
};

const readResult = () =>
  jotaiStore.get(connectionCheckFamilyState.atomFamily(CONNECTED_ACCOUNT_ID))
    .result;

const renderRunConnectionCheck = () =>
  renderHook(() => useRunConnectionCheck(), {
    wrapper: ({ children }) => JotaiProvider({ store: jotaiStore, children }),
  }).result;

describe('useRunConnectionCheck', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetJotaiStore();
  });

  it('keeps an answer on its way when a re-check starts meanwhile', async () => {
    let resolveFirstCheck: (value: unknown) => void = () => {};

    mockRunConnectionCheck.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveFirstCheck = resolve;
      }),
    );
    mockRunConnectionCheck.mockRejectedValue(new Error('Rate limited'));

    const result = renderRunConnectionCheck();

    let firstCheck: Promise<void> = Promise.resolve();

    await act(async () => {
      firstCheck = result.current.runConnectionCheck(CONNECTED_ACCOUNT_ID);
      await result.current.runConnectionCheck(CONNECTED_ACCOUNT_ID);
    });

    expect(mockRunConnectionCheck).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveFirstCheck({ data: { runConnectionCheck: WARNING_RESULT } });
      await firstCheck;
    });

    expect(readResult()).toEqual(WARNING_RESULT);
  });

  it('keeps the last result when a re-check fails', async () => {
    mockRunConnectionCheck
      .mockResolvedValueOnce({ data: { runConnectionCheck: WARNING_RESULT } })
      .mockRejectedValueOnce(new Error('Rate limited'));

    const result = renderRunConnectionCheck();

    await act(async () => {
      await result.current.runConnectionCheck(CONNECTED_ACCOUNT_ID);
    });
    await act(async () => {
      await result.current.runConnectionCheck(CONNECTED_ACCOUNT_ID);
    });

    expect(mockRunConnectionCheck).toHaveBeenCalledTimes(2);
    expect(readResult()).toEqual(WARNING_RESULT);
  });
});
