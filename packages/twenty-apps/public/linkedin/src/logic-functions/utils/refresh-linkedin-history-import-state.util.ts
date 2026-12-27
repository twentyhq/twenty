import { getJobs, type JobStatusResult } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_HISTORY_IMPORT_PLANNER_QUEUEING_GRACE_MILLISECONDS } from 'src/constants/linkedin-history-import-planner-queueing-grace-milliseconds.constant';
import { type LinkedinHistoryImportChatProgress } from 'src/logic-functions/types/linkedin-history-import-chat-progress.type';
import { type LinkedinHistoryImportPlanning } from 'src/logic-functions/types/linkedin-history-import-planning.type';
import {
  getLinkedinHistoryImportChatJobId,
  getLinkedinPlanHistoryImportJobId,
} from 'src/logic-functions/utils/get-linkedin-history-import-job-id.util';
import { getLinkedinHistoryImportState } from 'src/logic-functions/utils/get-linkedin-history-import-state.util';
import {
  deleteLinkedinHistoryImportData,
  deleteLinkedinHistoryImportFinishedChatProgresses,
  getLinkedinHistoryImportChatProgress,
  getLinkedinHistoryImportFinishedChatProgresses,
  getLinkedinHistoryImportPlanning,
  saveLinkedinHistoryImportChatProgress,
  saveLinkedinHistoryImportFinishedChatProgresses,
} from 'src/logic-functions/utils/linkedin-history-import-kv.util';
import { saveLinkedinHistoryImportState } from 'src/logic-functions/utils/save-linkedin-history-import-state.util';
import { scheduleLinkedinHistoryImportChatJob } from 'src/logic-functions/utils/schedule-linkedin-history-import-chat-job.util';
import { scheduleNextLinkedinHistoryImportContacts } from 'src/logic-functions/utils/schedule-next-linkedin-history-import-contacts.util';
import { type LinkedinHistoryImportState } from 'src/types/linkedin-history-import-state.type';

const LINKEDIN_HISTORY_IMPORT_MAX_RECOVERIES = 3;

const JOB_FAILURE_HANDLER_JOB_ID_SUFFIX = '.on-failure';

const STALLED_ERROR = {
  code: 'STALLED' as const,
  message: 'The import stopped making progress.',
};

type LinkedinHistoryImportRun = { connectedAccountId: string; runId: string };

export const finishLinkedinHistoryImport = async ({
  connectedAccountId,
  state,
}: {
  connectedAccountId: string;
  state: LinkedinHistoryImportState;
}): Promise<LinkedinHistoryImportState> => {
  await saveLinkedinHistoryImportState({ connectedAccountId, state });
  await deleteLinkedinHistoryImportData({
    connectedAccountId,
    runId: state.runId,
  });

  console.log(
    `[linkedin] history run ${state.runId}: ${state.status}, ${state.importedConversationCount} of ${state.totalConversationCount ?? '-'} conversations imported, ${state.processedConversationCount} processed${isDefined(state.error) ? ` (${state.error.code}: ${state.error.message})` : ''}`,
  );

  return state;
};

const getFutureDate = (date: string | undefined): string | undefined =>
  isDefined(date) && Date.parse(date) > Date.now() ? date : undefined;

const getPlanningError = async ({
  run,
  planning,
  startedAt,
}: {
  run: LinkedinHistoryImportRun;
  planning: LinkedinHistoryImportPlanning;
  startedAt: string;
}): Promise<LinkedinHistoryImportState['error']> => {
  if (isDefined(planning.error)) {
    return planning.error;
  }

  const planJobId =
    planning.planJobId ?? getLinkedinPlanHistoryImportJobId(run);
  const [planJob] = await getJobs([planJobId]);

  // A run is saved before its planner is queued
  if (
    !isDefined(planJob) &&
    Date.now() - Date.parse(startedAt) <
      LINKEDIN_HISTORY_IMPORT_PLANNER_QUEUEING_GRACE_MILLISECONDS
  ) {
    return undefined;
  }

  // A finished planner always lists its conversations, unless it is one from before this format
  if (!isDefined(planJob) || planJob.state === 'COMPLETED') {
    // The planner may have paused or listed the conversations after its planning was read
    const latestPlanning = await getLinkedinHistoryImportPlanning(run);

    if (
      isDefined(latestPlanning.chatIds) ||
      latestPlanning.planJobId !== planning.planJobId
    ) {
      return undefined;
    }

    console.log(
      `[linkedin] history run ${run.runId}: stalled, planning job ${planJobId} is ${planJob?.state ?? 'missing'} and listed no conversation`,
    );

    return STALLED_ERROR;
  }

  return planJob.state === 'FAILED'
    ? { code: 'UNKNOWN', message: planJob.failedReason ?? '' }
    : undefined;
};

const getJobStatuses = async (jobIds: string[]): Promise<JobStatusResult[]> =>
  jobIds.length > 0 ? getJobs(jobIds) : [];

const failChat = async ({
  run,
  chatId,
  error,
}: {
  run: LinkedinHistoryImportRun;
  chatId: string;
  error: NonNullable<LinkedinHistoryImportChatProgress['error']>;
}): Promise<LinkedinHistoryImportChatProgress> => {
  const progress: LinkedinHistoryImportChatProgress = {
    status: 'FAILED',
    error,
  };

  console.log(
    `[linkedin] history run ${run.runId} conversation ${chatId}: marked FAILED by the refresh (${error.code}: ${error.message})`,
  );

  await saveLinkedinHistoryImportChatProgress({ ...run, chatId, progress });

  return progress;
};

const checkImportingChat = async ({
  run,
  chatId,
  progress,
  jobStatusById,
}: {
  run: LinkedinHistoryImportRun;
  chatId: string;
  progress: LinkedinHistoryImportChatProgress;
  jobStatusById: Map<string, JobStatusResult>;
}): Promise<LinkedinHistoryImportChatProgress> => {
  if (!isDefined(progress.job)) {
    return failChat({ run, chatId, error: STALLED_ERROR });
  }

  const jobId = getLinkedinHistoryImportChatJobId(progress.job);
  const job = jobStatusById.get(jobId);

  if (job?.state === 'FAILED') {
    return failChat({
      run,
      chatId,
      error: { code: 'UNKNOWN', message: job.failedReason ?? '' },
    });
  }

  if (isDefined(job) && job.state !== 'COMPLETED') {
    return progress;
  }

  const failureHandlerJob = jobStatusById.get(
    `${jobId}${JOB_FAILURE_HANDLER_JOB_ID_SUFFIX}`,
  );

  // A job that failed without a retry left ends COMPLETED, and its onJobFailure would mark FAILED an attempt queued before it has run
  if (
    isDefined(failureHandlerJob) &&
    failureHandlerJob.state !== 'COMPLETED' &&
    failureHandlerJob.state !== 'FAILED'
  ) {
    return progress;
  }

  // The job or its failure handler may have moved the conversation on after its progress was read
  const latestProgress = await getLinkedinHistoryImportChatProgress({
    ...run,
    chatId,
  });

  if (
    latestProgress?.status !== 'IMPORTING' ||
    !isDefined(latestProgress.job) ||
    getLinkedinHistoryImportChatJobId(latestProgress.job) !== jobId
  ) {
    return latestProgress ?? progress;
  }

  const recoveryCount = (progress.recoveryCount ?? 0) + 1;

  if (recoveryCount > LINKEDIN_HISTORY_IMPORT_MAX_RECOVERIES) {
    return failChat({ run, chatId, error: STALLED_ERROR });
  }

  const attempt = (progress.job.payload.attempt ?? 0) + 1;

  console.log(
    `[linkedin] history run ${run.runId} conversation ${chatId}: job ${jobId} is ${job?.state ?? 'missing'} without finishing it, queued again (recovery ${recoveryCount} of ${LINKEDIN_HISTORY_IMPORT_MAX_RECOVERIES})`,
  );

  await scheduleLinkedinHistoryImportChatJob({
    job:
      progress.job.kind === 'CONTACTS'
        ? { kind: 'CONTACTS', payload: { ...progress.job.payload, attempt } }
        : { kind: 'MESSAGES', payload: { ...progress.job.payload, attempt } },
    recoveryCount,
  });

  return progress;
};

const isChatFinished = ({
  status,
}: Pick<LinkedinHistoryImportChatProgress, 'status'>) =>
  status === 'IMPORTED' || status === 'SKIPPED' || status === 'FAILED';

const getUnfinishedChatProgresses = async ({
  run,
  chatIds,
}: {
  run: LinkedinHistoryImportRun;
  chatIds: string[];
}): Promise<LinkedinHistoryImportChatProgress[]> => {
  const progresses = await Promise.all(
    chatIds.map((chatId) =>
      getLinkedinHistoryImportChatProgress({ ...run, chatId }),
    ),
  );
  const importingJobIds = progresses.flatMap((progress) =>
    progress?.status === 'IMPORTING' && isDefined(progress.job)
      ? [getLinkedinHistoryImportChatJobId(progress.job)]
      : [],
  );
  const jobStatuses = await getJobStatuses(importingJobIds);
  const failureHandlerJobIds = jobStatuses.flatMap((job) =>
    job.state === 'COMPLETED'
      ? [`${job.jobId}${JOB_FAILURE_HANDLER_JOB_ID_SUFFIX}`]
      : [],
  );
  const failureHandlerJobStatuses = await getJobStatuses(failureHandlerJobIds);
  const jobStatusById = new Map(
    [...jobStatuses, ...failureHandlerJobStatuses].map((job) => [
      job.jobId,
      job,
    ]),
  );

  return Promise.all(
    progresses.map((progress, index) => {
      const chatId = chatIds[index];

      if (!isDefined(progress)) {
        return failChat({ run, chatId, error: STALLED_ERROR });
      }

      if (progress.status !== 'IMPORTING') {
        return progress;
      }

      return checkImportingChat({ run, chatId, progress, jobStatusById });
    }),
  );
};

const isImportingRun = async ({
  connectedAccountId,
  runId,
}: LinkedinHistoryImportRun): Promise<boolean> => {
  const latestState = await getLinkedinHistoryImportState(connectedAccountId);

  return latestState?.runId === runId && latestState.status === 'IMPORTING';
};

const getChatProgresses = async ({
  run,
  chatIds,
}: {
  run: LinkedinHistoryImportRun;
  chatIds: string[];
}): Promise<LinkedinHistoryImportChatProgress[]> => {
  const finishedChatProgresses =
    await getLinkedinHistoryImportFinishedChatProgresses(run);
  const unfinishedChatIds = chatIds.filter(
    (chatId) => !isDefined(finishedChatProgresses[chatId]),
  );
  const unfinishedChatProgresses = await getUnfinishedChatProgresses({
    run,
    chatIds: unfinishedChatIds,
  });
  const newlyFinishedChatProgresses = Object.fromEntries(
    unfinishedChatIds.flatMap((chatId, index) => {
      const progress = unfinishedChatProgresses[index];

      return isChatFinished(progress) ? [[chatId, progress]] : [];
    }),
  );

  if (Object.keys(newlyFinishedChatProgresses).length > 0) {
    await saveLinkedinHistoryImportFinishedChatProgresses({
      ...run,
      finishedChatProgresses: {
        ...finishedChatProgresses,
        ...newlyFinishedChatProgresses,
      },
    });

    // The run can be cancelled and cleaned up while this poll waits on its jobs
    if (!(await isImportingRun(run))) {
      await deleteLinkedinHistoryImportFinishedChatProgresses(run);
    }
  }

  const unfinishedChatProgressById = new Map(
    unfinishedChatIds.map((chatId, index) => [
      chatId,
      unfinishedChatProgresses[index],
    ]),
  );

  return chatIds.flatMap((chatId) => {
    const progress =
      finishedChatProgresses[chatId] ?? unfinishedChatProgressById.get(chatId);

    return isDefined(progress) ? [progress] : [];
  });
};

const getEarliestResumeAt = (
  importingProgresses: LinkedinHistoryImportChatProgress[],
): string | undefined => {
  const resumeDates = importingProgresses.map((progress) =>
    getFutureDate(progress.resumeAt),
  );

  if (resumeDates.length === 0 || !resumeDates.every(isDefined)) {
    return undefined;
  }

  return resumeDates.sort()[0];
};

const finishIfStillImporting = async ({
  connectedAccountId,
  state,
}: {
  connectedAccountId: string;
  state: LinkedinHistoryImportState;
}): Promise<LinkedinHistoryImportState | null> => {
  const latestState = await getLinkedinHistoryImportState(connectedAccountId);

  if (
    latestState?.runId !== state.runId ||
    latestState.status !== 'IMPORTING'
  ) {
    return latestState;
  }

  return finishLinkedinHistoryImport({ connectedAccountId, state });
};

export const refreshLinkedinHistoryImportState = async (
  connectedAccountId: string,
): Promise<LinkedinHistoryImportState | null> => {
  const state = await getLinkedinHistoryImportState(connectedAccountId);

  if (!isDefined(state) || state.status !== 'IMPORTING') {
    return state;
  }

  const run = { connectedAccountId, runId: state.runId };
  const planning = await getLinkedinHistoryImportPlanning(run);

  if (!isDefined(planning.chatIds)) {
    const error = await getPlanningError({
      run,
      planning,
      startedAt: state.startedAt,
    });
    const listingState = {
      ...state,
      resumeAt: getFutureDate(planning.resumeAt),
    };

    return isDefined(error)
      ? finishIfStillImporting({
          connectedAccountId,
          state: {
            ...listingState,
            status: 'FAILED',
            finishedAt: new Date().toISOString(),
            error,
          },
        })
      : listingState;
  }

  const progresses = await getChatProgresses({
    run,
    chatIds: planning.chatIds,
  });
  const importingProgresses = progresses.filter(
    (progress) => progress.status === 'IMPORTING',
  );
  const pendingCount = progresses.filter(
    (progress) => progress.status === 'PENDING',
  ).length;

  if (
    pendingCount > 0 &&
    !importingProgresses.some((progress) => progress.job?.kind === 'CONTACTS')
  ) {
    await scheduleNextLinkedinHistoryImportContacts(run);
  }

  const importedConversationCount = progresses.filter(
    (progress) => progress.status === 'IMPORTED',
  ).length;
  const currentState: LinkedinHistoryImportState = {
    ...state,
    importedConversationCount,
    processedConversationCount:
      progresses.length - importingProgresses.length - pendingCount,
    totalConversationCount: progresses.length,
    resumeAt: getEarliestResumeAt(importingProgresses),
  };

  if (importingProgresses.length > 0 || pendingCount > 0) {
    return currentState;
  }

  const chatError = progresses.find((progress) =>
    isDefined(progress.error),
  )?.error;
  const failedConversationCount = progresses.filter(
    (progress) => progress.status === 'FAILED',
  ).length;
  const finishedAt = new Date().toISOString();

  if (importedConversationCount === 0 && isDefined(chatError)) {
    return finishIfStillImporting({
      connectedAccountId,
      state: {
        ...currentState,
        status: 'FAILED',
        finishedAt,
        error: chatError,
      },
    });
  }

  if (failedConversationCount > 0) {
    return finishIfStillImporting({
      connectedAccountId,
      state: {
        ...currentState,
        status: 'PARTIALLY_FAILED',
        finishedAt,
        failedConversationCount,
        error: chatError,
      },
    });
  }

  return finishIfStillImporting({
    connectedAccountId,
    state: { ...currentState, status: 'COMPLETED', finishedAt },
  });
};
