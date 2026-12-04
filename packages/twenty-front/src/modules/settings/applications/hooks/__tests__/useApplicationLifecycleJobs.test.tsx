import { type MockedResponse } from '@apollo/client/testing';
import { MockedProvider } from '@apollo/client/testing/react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { type ReactNode } from 'react';

import { dispatchBrowserEvent } from '@/browser-event/utils/dispatchBrowserEvent';
import { QUEUE_JOB_BROWSER_EVENT_NAME } from '@/queue-job/constants/QueueJobBrowserEventName';
import { useApplicationLifecycleJobs } from '@/settings/applications/hooks/useApplicationLifecycleJobs';
import { SSE_CLIENT_RECONNECTED_EVENT_NAME } from '@/sse-db-event/constants/SseClientReconnectedEventName';
import {
  ApplicationLifecycleOperation,
  FindApplicationLifecycleJobsDocument,
  JobState,
} from '~/generated-metadata/graphql';

const UNIVERSAL_IDENTIFIER = 'linkedin';
const UPGRADE_JOB_ID = `upgrade-application.workspace-id.${UNIVERSAL_IDENTIFIER}-5c98b035-5b09-4550-a4fb-b52056c494d1`;

const UPGRADE_JOB = {
  __typename: 'ApplicationLifecycleJob',
  universalIdentifier: UNIVERSAL_IDENTIFIER,
  operation: ApplicationLifecycleOperation.UPGRADE,
  jobStatus: {
    __typename: 'JobStatus',
    jobId: UPGRADE_JOB_ID,
    state: JobState.ACTIVE,
    progress: 40,
  },
};

const buildLifecycleJobsMock = (
  getLifecycleJobs: () => (typeof UPGRADE_JOB)[],
): MockedResponse => ({
  request: { query: FindApplicationLifecycleJobsDocument },
  result: () => ({
    data: { findApplicationLifecycleJobs: getLifecycleJobs() },
  }),
  maxUsageCount: Number.POSITIVE_INFINITY,
});

const renderUseApplicationLifecycleJobs = (mock: MockedResponse) =>
  renderHook(() => useApplicationLifecycleJobs(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <MockedProvider mocks={[mock]}>{children}</MockedProvider>
    ),
  });

describe('useApplicationLifecycleJobs', () => {
  it('drops a job that completed while the event stream was disconnected', async () => {
    let serverLifecycleJobs = [UPGRADE_JOB];
    const { result } = renderUseApplicationLifecycleJobs(
      buildLifecycleJobsMock(() => serverLifecycleJobs),
    );

    await waitFor(() =>
      expect(result.current).toEqual([
        {
          universalIdentifier: UNIVERSAL_IDENTIFIER,
          operation: ApplicationLifecycleOperation.UPGRADE,
          progress: 40,
        },
      ]),
    );

    serverLifecycleJobs = [];

    act(() => {
      dispatchBrowserEvent(SSE_CLIENT_RECONNECTED_EVENT_NAME);
    });

    await waitFor(() => expect(result.current).toEqual([]));
  });

  it('ignores queue events of jobs that are not app operations', async () => {
    const getLifecycleJobs = jest.fn(() => []);
    const { result } = renderUseApplicationLifecycleJobs(
      buildLifecycleJobsMock(getLifecycleJobs),
    );

    await waitFor(() => expect(getLifecycleJobs).toHaveBeenCalledTimes(1));

    act(() => {
      dispatchBrowserEvent(QUEUE_JOB_BROWSER_EVENT_NAME, {
        jobId: 'add-people-to-message-list.workspace-id',
        state: JobState.ACTIVE,
      });
    });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });

    expect(getLifecycleJobs).toHaveBeenCalledTimes(1);
    expect(result.current).toEqual([]);
  });

  it('refetches once for a burst of events from an unknown app operation', async () => {
    const getLifecycleJobs = jest.fn(() => [UPGRADE_JOB]);
    const { result } = renderUseApplicationLifecycleJobs(
      buildLifecycleJobsMock(getLifecycleJobs),
    );

    await waitFor(() => expect(getLifecycleJobs).toHaveBeenCalledTimes(1));

    const unknownJobId = `install-application.workspace-id.slack-0b1c2d3e-4f50-4617-8293-a4b5c6d7e8f9`;

    act(() => {
      for (const progress of [10, 20, 30]) {
        dispatchBrowserEvent(QUEUE_JOB_BROWSER_EVENT_NAME, {
          jobId: unknownJobId,
          state: JobState.ACTIVE,
          progress,
        });
      }
    });

    await waitFor(() => expect(getLifecycleJobs).toHaveBeenCalledTimes(2));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });

    expect(getLifecycleJobs).toHaveBeenCalledTimes(2);
    expect(result.current).toHaveLength(1);
  });
});
