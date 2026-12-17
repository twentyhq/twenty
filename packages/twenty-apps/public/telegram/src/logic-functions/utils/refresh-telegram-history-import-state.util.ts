import { getJobs, type JobStatusResult } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_HISTORY_IMPORT_PLANNER_QUEUEING_GRACE_MILLISECONDS } from 'src/constants/telegram-history-import';
import { type TelegramHistoryImportChatProgress } from 'src/logic-functions/types/telegram-history-import-chat-progress.type';
import { type TelegramHistoryImportPlanning } from 'src/logic-functions/types/telegram-history-import-planning.type';
import {
  getTelegramHistoryImportChatJobId,
  getTelegramPlanHistoryImportJobId,
} from 'src/logic-functions/utils/get-telegram-history-import-job-id.util';
import { getTelegramHistoryImportState } from 'src/logic-functions/utils/get-telegram-history-import-state.util';
import {
  deleteTelegramHistoryImportData,
  deleteTelegramHistoryImportFinishedChatProgresses,
  getTelegramHistoryImportChatProgress,
  getTelegramHistoryImportFinishedChatProgresses,
  getTelegramHistoryImportPlanning,
  saveTelegramHistoryImportChatProgress,
  saveTelegramHistoryImportFinishedChatProgresses,
} from 'src/logic-functions/utils/telegram-history-import-kv.util';
import { saveTelegramHistoryImportState } from 'src/logic-functions/utils/save-telegram-history-import-state.util';
import { scheduleTelegramHistoryImportChatJob } from 'src/logic-functions/utils/schedule-telegram-history-import-chat-job.util';
import { scheduleNextTelegramHistoryImportContacts } from 'src/logic-functions/utils/schedule-next-telegram-history-import-contacts.util';
import { type TelegramHistoryImportState } from 'src/types/telegram-history-import-state.type';

const TELEGRAM_HISTORY_IMPORT_MAX_RECOVERIES = 3;

const JOB_FAILURE_HANDLER_JOB_ID_SUFFIX = '.on-failure';

const STALLED_ERROR = {
  code: 'STALLED' as const,
  message: 'The import stopped making progress.',
};

type TelegramHistoryImportRun = { connectedAccountId: string; runId: string };

export const finishTelegramHistoryImport = async ({
  connectedAccountId,
  state,
}: {
  connectedAccountId: string;
  state: TelegramHistoryImportState;
}): Promise<TelegramHistoryImportState> => {
  await saveTelegramHistoryImportState({ connectedAccountId, state });
  await deleteTelegramHistoryImportData({
    connectedAccountId,
    runId: state.runId,
  });

  console.log(
    `[telegram] history run ${state.runId}: ${state.status}, ${state.importedConversationCount} of ${state.totalConversationCount ?? '-'} conversations imported, ${state.processedConversationCount} processed${isDefined(state.error) ? ` (${state.error.code}: ${state.error.message})` : ''}`,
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
  run: TelegramHistoryImportRun;
  planning: TelegramHistoryImportPlanning;
  startedAt: string;
}): Promise<TelegramHistoryImportState['error']> => {
  if (isDefined(planning.error)) {
    return planning.error;
  }

  const planJobId =
    planning.planJobId ?? getTelegramPlanHistoryImportJobId(run);
  const [planJob] = await getJobs([planJobId]);

  // A run is saved before its planner is queued
  if (
    !isDefined(planJob) &&
    Date.now() - Date.parse(startedAt) <
      TELEGRAM_HISTORY_IMPORT_PLANNER_QUEUEING_GRACE_MILLISECONDS
  ) {
    return undefined;
  }

  // A finished planner always lists its conversations, unless it is one from before this format
  if (!isDefined(planJob) || planJob.state === 'COMPLETED') {
    // The planner may have paused or listed the conversations after its planning was read
    const latestPlanning = await getTelegramHistoryImportPlanning(run);

    if (
      isDefined(latestPlanning.chatIds) ||
      latestPlanning.planJobId !== planning.planJobId
    ) {
      return undefined;
    }

    console.log(
      `[telegram] history run ${run.runId}: stalled, planning job ${planJobId} is ${planJob?.state ?? 'missing'} and listed no conversation`,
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
  run: TelegramHistoryImportRun;
  chatId: string;
  error: NonNullable<TelegramHistoryImportChatProgress['error']>;
}): Promise<TelegramHistoryImportChatProgress> => {
  const progress: TelegramHistoryImportChatProgress = {
    status: 'FAILED',
    error,
  };

  console.log(
    `[telegram] history run ${run.runId} conversation ${chatId}: marked FAILED by the refresh (${error.code}: ${error.message})`,
  );

  await saveTelegramHistoryImportChatProgress({ ...run, chatId, progress });

  return progress;
};

const checkImportingChat = async ({
  run,
  chatId,
  progress,
  jobStatusById,
}: {
  run: TelegramHistoryImportRun;
  chatId: string;
  progress: TelegramHistoryImportChatProgress;
  jobStatusById: Map<string, JobStatusResult>;
}): Promise<TelegramHistoryImportChatProgress> => {
  if (!isDefined(progress.job)) {
    return failChat({ run, chatId, error: STALLED_ERROR });
  }

  const jobId = getTelegramHistoryImportChatJobId(progress.job);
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
  const latestProgress = await getTelegramHistoryImportChatProgress({
    ...run,
    chatId,
  });

  if (
    latestProgress?.status !== 'IMPORTING' ||
    !isDefined(latestProgress.job) ||
    getTelegramHistoryImportChatJobId(latestProgress.job) !== jobId
  ) {
    return latestProgress ?? progress;
  }

  const recoveryCount = (progress.recoveryCount ?? 0) + 1;

  if (recoveryCount > TELEGRAM_HISTORY_IMPORT_MAX_RECOVERIES) {
    return failChat({ run, chatId, error: STALLED_ERROR });
  }

  const attempt = (progress.job.payload.attempt ?? 0) + 1;

  console.log(
    `[telegram] history run ${run.runId} conversation ${chatId}: job ${jobId} is ${job?.state ?? 'missing'} without finishing it, queued again (recovery ${recoveryCount} of ${TELEGRAM_HISTORY_IMPORT_MAX_RECOVERIES})`,
  );

  await scheduleTelegramHistoryImportChatJob({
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
}: Pick<TelegramHistoryImportChatProgress, 'status'>) =>
  status === 'IMPORTED' || status === 'SKIPPED' || status === 'FAILED';

const getUnfinishedChatProgresses = async ({
  run,
  chatIds,
}: {
  run: TelegramHistoryImportRun;
  chatIds: string[];
}): Promise<TelegramHistoryImportChatProgress[]> => {
  const progresses = await Promise.all(
    chatIds.map((chatId) =>
      getTelegramHistoryImportChatProgress({ ...run, chatId }),
    ),
  );
  const importingJobIds = progresses.flatMap((progress) =>
    progress?.status === 'IMPORTING' && isDefined(progress.job)
      ? [getTelegramHistoryImportChatJobId(progress.job)]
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
}: TelegramHistoryImportRun): Promise<boolean> => {
  const latestState = await getTelegramHistoryImportState(connectedAccountId);

  return latestState?.runId === runId && latestState.status === 'IMPORTING';
};

const getChatProgresses = async ({
  run,
  chatIds,
}: {
  run: TelegramHistoryImportRun;
  chatIds: string[];
}): Promise<TelegramHistoryImportChatProgress[]> => {
  const finishedChatProgresses =
    await getTelegramHistoryImportFinishedChatProgresses(run);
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
    await saveTelegramHistoryImportFinishedChatProgresses({
      ...run,
      finishedChatProgresses: {
        ...finishedChatProgresses,
        ...newlyFinishedChatProgresses,
      },
    });

    // The run can be cancelled and cleaned up while this poll waits on its jobs
    if (!(await isImportingRun(run))) {
      await deleteTelegramHistoryImportFinishedChatProgresses(run);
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
  importingProgresses: TelegramHistoryImportChatProgress[],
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
  state: TelegramHistoryImportState;
}): Promise<TelegramHistoryImportState | null> => {
  const latestState = await getTelegramHistoryImportState(connectedAccountId);

  if (
    latestState?.runId !== state.runId ||
    latestState.status !== 'IMPORTING'
  ) {
    return latestState;
  }

  return finishTelegramHistoryImport({ connectedAccountId, state });
};

export const refreshTelegramHistoryImportState = async (
  connectedAccountId: string,
): Promise<TelegramHistoryImportState | null> => {
  const state = await getTelegramHistoryImportState(connectedAccountId);

  if (!isDefined(state) || state.status !== 'IMPORTING') {
    return state;
  }

  const run = { connectedAccountId, runId: state.runId };
  const planning = await getTelegramHistoryImportPlanning(run);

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
    await scheduleNextTelegramHistoryImportContacts(run);
  }

  const importedConversationCount = progresses.filter(
    (progress) => progress.status === 'IMPORTED',
  ).length;
  const currentState: TelegramHistoryImportState = {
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
