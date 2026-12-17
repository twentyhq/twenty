import { getJobs, type JobStatusResult } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { MESSENGER_HISTORY_IMPORT_PLANNER_QUEUEING_GRACE_MILLISECONDS } from 'src/constants/messenger-history-import.constant';
import { type MessengerHistoryImportChatProgress } from 'src/logic-functions/types/messenger-history-import-chat-progress.type';
import { type MessengerHistoryImportPlanning } from 'src/logic-functions/types/messenger-history-import-planning.type';
import {
  getMessengerHistoryImportChatJobId,
  getMessengerPlanHistoryImportJobId,
} from 'src/logic-functions/utils/get-messenger-history-import-job-id.util';
import { getMessengerHistoryImportState } from 'src/logic-functions/utils/get-messenger-history-import-state.util';
import {
  deleteMessengerHistoryImportData,
  deleteMessengerHistoryImportFinishedChatProgresses,
  getMessengerHistoryImportChatProgress,
  getMessengerHistoryImportFinishedChatProgresses,
  getMessengerHistoryImportPlanning,
  saveMessengerHistoryImportChatProgress,
  saveMessengerHistoryImportFinishedChatProgresses,
} from 'src/logic-functions/utils/messenger-history-import-kv.util';
import { saveMessengerHistoryImportState } from 'src/logic-functions/utils/save-messenger-history-import-state.util';
import { scheduleMessengerHistoryImportChatJob } from 'src/logic-functions/utils/schedule-messenger-history-import-chat-job.util';
import { scheduleNextMessengerHistoryImportContacts } from 'src/logic-functions/utils/schedule-next-messenger-history-import-contacts.util';
import { type MessengerHistoryImportState } from 'src/types/messenger-history-import-state.type';

const MESSENGER_HISTORY_IMPORT_MAX_RECOVERIES = 3;

const JOB_FAILURE_HANDLER_JOB_ID_SUFFIX = '.on-failure';

const STALLED_ERROR = {
  code: 'STALLED' as const,
  message: 'The import stopped making progress.',
};

type MessengerHistoryImportRun = { connectedAccountId: string; runId: string };

export const finishMessengerHistoryImport = async ({
  connectedAccountId,
  state,
}: {
  connectedAccountId: string;
  state: MessengerHistoryImportState;
}): Promise<MessengerHistoryImportState> => {
  await saveMessengerHistoryImportState({ connectedAccountId, state });
  await deleteMessengerHistoryImportData({
    connectedAccountId,
    runId: state.runId,
  });

  console.log(
    `[messenger] history run ${state.runId}: ${state.status}, ${state.importedConversationCount} of ${state.totalConversationCount ?? '-'} conversations imported, ${state.processedConversationCount} processed${isDefined(state.error) ? ` (${state.error.code}: ${state.error.message})` : ''}`,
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
  run: MessengerHistoryImportRun;
  planning: MessengerHistoryImportPlanning;
  startedAt: string;
}): Promise<MessengerHistoryImportState['error']> => {
  if (isDefined(planning.error)) {
    return planning.error;
  }

  const planJobId =
    planning.planJobId ?? getMessengerPlanHistoryImportJobId(run);
  const [planJob] = await getJobs([planJobId]);

  // A run is saved before its planner is queued
  if (
    !isDefined(planJob) &&
    Date.now() - Date.parse(startedAt) <
      MESSENGER_HISTORY_IMPORT_PLANNER_QUEUEING_GRACE_MILLISECONDS
  ) {
    return undefined;
  }

  // A finished planner always lists its conversations
  if (!isDefined(planJob) || planJob.state === 'COMPLETED') {
    // The planner may have paused or listed the conversations after its planning was read
    const latestPlanning = await getMessengerHistoryImportPlanning(run);

    if (
      isDefined(latestPlanning.chatIds) ||
      latestPlanning.planJobId !== planning.planJobId
    ) {
      return undefined;
    }

    console.log(
      `[messenger] history run ${run.runId}: stalled, planning job ${planJobId} is ${planJob?.state ?? 'missing'} and listed no conversation`,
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
  run: MessengerHistoryImportRun;
  chatId: string;
  error: NonNullable<MessengerHistoryImportChatProgress['error']>;
}): Promise<MessengerHistoryImportChatProgress> => {
  const progress: MessengerHistoryImportChatProgress = {
    status: 'FAILED',
    error,
  };

  console.log(
    `[messenger] history run ${run.runId} conversation ${chatId}: marked FAILED by the refresh (${error.code}: ${error.message})`,
  );

  await saveMessengerHistoryImportChatProgress({ ...run, chatId, progress });

  return progress;
};

const checkImportingChat = async ({
  run,
  chatId,
  progress,
  jobStatusById,
}: {
  run: MessengerHistoryImportRun;
  chatId: string;
  progress: MessengerHistoryImportChatProgress;
  jobStatusById: Map<string, JobStatusResult>;
}): Promise<MessengerHistoryImportChatProgress> => {
  if (!isDefined(progress.job)) {
    return failChat({ run, chatId, error: STALLED_ERROR });
  }

  const jobId = getMessengerHistoryImportChatJobId(progress.job);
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
  const latestProgress = await getMessengerHistoryImportChatProgress({
    ...run,
    chatId,
  });

  if (
    latestProgress?.status !== 'IMPORTING' ||
    !isDefined(latestProgress.job) ||
    getMessengerHistoryImportChatJobId(latestProgress.job) !== jobId
  ) {
    return latestProgress ?? progress;
  }

  const recoveryCount = (progress.recoveryCount ?? 0) + 1;

  if (recoveryCount > MESSENGER_HISTORY_IMPORT_MAX_RECOVERIES) {
    return failChat({ run, chatId, error: STALLED_ERROR });
  }

  const attempt = (progress.job.payload.attempt ?? 0) + 1;

  console.log(
    `[messenger] history run ${run.runId} conversation ${chatId}: job ${jobId} is ${job?.state ?? 'missing'} without finishing it, queued again (recovery ${recoveryCount} of ${MESSENGER_HISTORY_IMPORT_MAX_RECOVERIES})`,
  );

  await scheduleMessengerHistoryImportChatJob({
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
}: Pick<MessengerHistoryImportChatProgress, 'status'>) =>
  status === 'IMPORTED' || status === 'SKIPPED' || status === 'FAILED';

const getUnfinishedChatProgresses = async ({
  run,
  chatIds,
}: {
  run: MessengerHistoryImportRun;
  chatIds: string[];
}): Promise<MessengerHistoryImportChatProgress[]> => {
  const progresses = await Promise.all(
    chatIds.map((chatId) =>
      getMessengerHistoryImportChatProgress({ ...run, chatId }),
    ),
  );
  const importingJobIds = progresses.flatMap((progress) =>
    progress?.status === 'IMPORTING' && isDefined(progress.job)
      ? [getMessengerHistoryImportChatJobId(progress.job)]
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
}: MessengerHistoryImportRun): Promise<boolean> => {
  const latestState = await getMessengerHistoryImportState(connectedAccountId);

  return latestState?.runId === runId && latestState.status === 'IMPORTING';
};

const getChatProgresses = async ({
  run,
  chatIds,
}: {
  run: MessengerHistoryImportRun;
  chatIds: string[];
}): Promise<MessengerHistoryImportChatProgress[]> => {
  const finishedChatProgresses =
    await getMessengerHistoryImportFinishedChatProgresses(run);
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
    await saveMessengerHistoryImportFinishedChatProgresses({
      ...run,
      finishedChatProgresses: {
        ...finishedChatProgresses,
        ...newlyFinishedChatProgresses,
      },
    });

    // The run can be cancelled and cleaned up while this poll waits on its jobs
    if (!(await isImportingRun(run))) {
      await deleteMessengerHistoryImportFinishedChatProgresses(run);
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
  importingProgresses: MessengerHistoryImportChatProgress[],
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
  state: MessengerHistoryImportState;
}): Promise<MessengerHistoryImportState | null> => {
  const latestState = await getMessengerHistoryImportState(connectedAccountId);

  if (
    latestState?.runId !== state.runId ||
    latestState.status !== 'IMPORTING'
  ) {
    return latestState;
  }

  return finishMessengerHistoryImport({ connectedAccountId, state });
};

export const refreshMessengerHistoryImportState = async (
  connectedAccountId: string,
): Promise<MessengerHistoryImportState | null> => {
  const state = await getMessengerHistoryImportState(connectedAccountId);

  if (!isDefined(state) || state.status !== 'IMPORTING') {
    return state;
  }

  const run = { connectedAccountId, runId: state.runId };
  const planning = await getMessengerHistoryImportPlanning(run);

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
    await scheduleNextMessengerHistoryImportContacts(run);
  }

  const importedConversationCount = progresses.filter(
    (progress) => progress.status === 'IMPORTED',
  ).length;
  const currentState: MessengerHistoryImportState = {
    ...state,
    listingStartedAt: planning.listingStartedAt,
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
