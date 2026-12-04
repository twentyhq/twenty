import { useListenToBrowserEvent } from '@/browser-event/hooks/useListenToBrowserEvent';
import { QUEUE_JOB_BROWSER_EVENT_NAME } from '@/queue-job/constants/QueueJobBrowserEventName';
import { isTerminalJobState } from '@/queue-job/utils/isTerminalJobState';
import { type SettingsApplicationLifecycleJob } from '@/settings/applications/types/SettingsApplicationLifecycleJob';
import { useQuery } from '@apollo/client/react';
import { useCallback, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import {
  FindApplicationLifecycleJobsDocument,
  type JobStatus,
} from '~/generated-metadata/graphql';

export const useApplicationLifecycleJobs =
  (): SettingsApplicationLifecycleJob[] => {
    const { data, refetch } = useQuery(FindApplicationLifecycleJobsDocument, {
      fetchPolicy: 'cache-and-network',
    });
    const [progressByJobId, setProgressByJobId] = useState<
      Record<string, number>
    >({});

    const lifecycleJobs = data?.findApplicationLifecycleJobs ?? [];

    const handleQueueJobEvent = useCallback(
      (jobStatus?: JobStatus) => {
        if (!isDefined(jobStatus)) {
          return;
        }

        const isKnownJob = lifecycleJobs.some(
          (lifecycleJob) => lifecycleJob.jobStatus.jobId === jobStatus.jobId,
        );

        // Jobs started elsewhere (another tab or member) only reach us as events
        if (!isKnownJob || isTerminalJobState(jobStatus.state)) {
          void refetch().catch(() => undefined);
          return;
        }

        const progress = jobStatus.progress;

        if (isDefined(progress)) {
          setProgressByJobId((currentProgressByJobId) => ({
            ...currentProgressByJobId,
            [jobStatus.jobId]: progress,
          }));
        }
      },
      [lifecycleJobs, refetch],
    );

    useListenToBrowserEvent<JobStatus>({
      eventName: QUEUE_JOB_BROWSER_EVENT_NAME,
      onBrowserEvent: handleQueueJobEvent,
    });

    return lifecycleJobs
      .filter(({ jobStatus }) => !isTerminalJobState(jobStatus.state))
      .map(({ universalIdentifier, operation, jobStatus }) => ({
        universalIdentifier,
        operation,
        progress:
          progressByJobId[jobStatus.jobId] ?? jobStatus.progress ?? undefined,
      }));
  };
