import { act, renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';

import { useRunConnectionChecks } from '@/settings/applications/hooks/useRunConnectionChecks';
import { connectionCheckFamilyState } from '@/settings/applications/states/connectionCheckFamilyState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { ApplicationHealthStatus } from '~/generated-metadata/graphql';

const mockRunConnectionChecks = jest.fn();

jest.mock('@apollo/client/react', () => ({
  ...jest.requireActual('@apollo/client/react'),
  useMutation: () => [mockRunConnectionChecks],
}));

const APPLICATION_ID = 'application-id';
const NOT_INSTALLED_CONNECTION_ID = 'not-installed-connection-id';
const HEALTHY_CONNECTION_ID = 'healthy-connection-id';

const WARNING_RESULT = {
  __typename: 'ApplicationHealthCheckResult' as const,
  status: ApplicationHealthStatus.WARNING,
  title: 'GitHub is not installed on any of your accounts',
  description: null,
  action: null,
};

const OK_RESULT = {
  __typename: 'ApplicationHealthCheckResult' as const,
  status: ApplicationHealthStatus.OK,
  title: null,
  description: null,
  action: null,
};

const CHECKS_RESPONSE = {
  data: {
    runConnectionChecks: [
      {
        connectedAccountId: NOT_INSTALLED_CONNECTION_ID,
        result: WARNING_RESULT,
      },
      { connectedAccountId: HEALTHY_CONNECTION_ID, result: OK_RESULT },
    ],
  },
};

const readResult = (connectedAccountId: string) =>
  jotaiStore.get(connectionCheckFamilyState.atomFamily(connectedAccountId));

const renderRunConnectionChecks = () =>
  renderHook(() => useRunConnectionChecks(), {
    wrapper: ({ children }) => JotaiProvider({ store: jotaiStore, children }),
  }).result;

describe('useRunConnectionChecks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetJotaiStore();
  });

  it("stores each connection's result from a single request", async () => {
    mockRunConnectionChecks.mockResolvedValue(CHECKS_RESPONSE);

    const result = renderRunConnectionChecks();

    await act(() => result.current.runConnectionChecks(APPLICATION_ID));

    expect(mockRunConnectionChecks).toHaveBeenCalledTimes(1);
    expect(mockRunConnectionChecks).toHaveBeenCalledWith({
      variables: { applicationId: APPLICATION_ID },
    });
    expect(readResult(NOT_INSTALLED_CONNECTION_ID)).toEqual(WARNING_RESULT);
    expect(readResult(HEALTHY_CONNECTION_ID)).toEqual(OK_RESULT);
  });

  it('shares one request between runs started for the same app at once', async () => {
    mockRunConnectionChecks.mockResolvedValue(CHECKS_RESPONSE);

    const result = renderRunConnectionChecks();

    await act(() =>
      Promise.all([
        result.current.runConnectionChecks(APPLICATION_ID),
        result.current.runConnectionChecks(APPLICATION_ID),
      ]),
    );

    expect(mockRunConnectionChecks).toHaveBeenCalledTimes(1);
  });

  it('keeps the last results when a run fails', async () => {
    mockRunConnectionChecks
      .mockResolvedValueOnce(CHECKS_RESPONSE)
      .mockRejectedValueOnce(new Error('Rate limited'));

    const result = renderRunConnectionChecks();

    await act(() => result.current.runConnectionChecks(APPLICATION_ID));
    await act(() => result.current.runConnectionChecks(APPLICATION_ID));

    expect(mockRunConnectionChecks).toHaveBeenCalledTimes(2);
    expect(readResult(NOT_INSTALLED_CONNECTION_ID)).toEqual(WARNING_RESULT);
  });
});
