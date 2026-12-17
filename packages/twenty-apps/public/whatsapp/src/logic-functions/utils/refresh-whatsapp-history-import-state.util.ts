import { getJobs, type JobStatusResult } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { WHATSAPP_HISTORY_IMPORT_PLANNER_QUEUEING_GRACE_MILLISECONDS } from 'src/constants/whatsapp-history-import-planner-queueing-grace-milliseconds.constant';
import { type WhatsappHistoryImportChatProgress } from 'src/logic-functions/types/whatsapp-history-import-chat-progress.type';
import { type WhatsappHistoryImportPlanning } from 'src/logic-functions/types/whatsapp-history-import-planning.type';
import {
  getWhatsappHistoryImportChatJobId,
  getWhatsappPlanHistoryImportJobId,
} from 'src/logic-functions/utils/get-whatsapp-history-import-job-id.util';
import { getWhatsappHistoryImportState } from 'src/logic-functions/utils/get-whatsapp-history-import-state.util';
import {
  deleteWhatsappHistoryImportData,
  deleteWhatsappHistoryImportFinishedChatProgresses,
  getWhatsappHistoryImportChatProgress,
  getWhatsappHistoryImportFinishedChatProgresses,
  getWhatsappHistoryImportPlanning,
  saveWhatsappHistoryImportChatProgress,
  saveWhatsappHistoryImportFinishedChatProgresses,
} from 'src/logic-functions/utils/whatsapp-history-import-kv.util';
import { saveWhatsappHistoryImportState } from 'src/logic-functions/utils/save-whatsapp-history-import-state.util';
import { scheduleWhatsappHistoryImportChatJob } from 'src/logic-functions/utils/schedule-whatsapp-history-import-chat-job.util';
import { scheduleNextWhatsappHistoryImportContacts } from 'src/logic-functions/utils/schedule-next-whatsapp-history-import-contacts.util';
import { type WhatsappHistoryImportState } from 'src/types/whatsapp-history-import-state.type';

const WHATSAPP_HISTORY_IMPORT_MAX_RECOVERIES = 3;

const JOB_FAILURE_HANDLER_JOB_ID_SUFFIX = '.on-failure';

const STALLED_ERROR = {
  code: 'STALLED' as const,
  message: 'The import stopped making progress.',
};

type WhatsappHistoryImportRun = { connectedAccountId: string; runId: string };

export const finishWhatsappHistoryImport = async ({
  connectedAccountId,
  state,
}: {
  connectedAccountId: string;
  state: WhatsappHistoryImportState;
}): Promise<WhatsappHistoryImportState> => {
  await saveWhatsappHistoryImportState({ connectedAccountId, state });
  await deleteWhatsappHistoryImportData({
    connectedAccountId,
    runId: state.runId,
  });

  console.log(
    `[whatsapp] history run ${state.runId}: ${state.status}, ${state.importedConversationCount} of ${state.totalConversationCount ?? '-'} conversations imported, ${state.processedConversationCount} processed${isDefined(state.error) ? ` (${state.error.code}: ${state.error.message})` : ''}`,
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
  run: WhatsappHistoryImportRun;
  planning: WhatsappHistoryImportPlanning;
  startedAt: string;
}): Promise<WhatsappHistoryImportState['error']> => {
  if (isDefined(planning.error)) {
    return planning.error;
  }

  const planJobId =
    planning.planJobId ?? getWhatsappPlanHistoryImportJobId(run);
  const [planJob] = await getJobs([planJobId]);

  // A run is saved before its planner is queued
  if (
    !isDefined(planJob) &&
    Date.now() - Date.parse(startedAt) <
      WHATSAPP_HISTORY_IMPORT_PLANNER_QUEUEING_GRACE_MILLISECONDS
  ) {
    return undefined;
  }

  // A finished planner always lists its conversations, unless it is one from before this format
  if (!isDefined(planJob) || planJob.state === 'COMPLETED') {
    // The planner may have paused or listed the conversations after its planning was read
    const latestPlanning = await getWhatsappHistoryImportPlanning(run);

    if (
      isDefined(latestPlanning.chatIds) ||
      latestPlanning.planJobId !== planning.planJobId
    ) {
      return undefined;
    }

    console.log(
      `[whatsapp] history run ${run.runId}: stalled, planning job ${planJobId} is ${planJob?.state ?? 'missing'} and listed no conversation`,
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
  run: WhatsappHistoryImportRun;
  chatId: string;
  error: NonNullable<WhatsappHistoryImportChatProgress['error']>;
}): Promise<WhatsappHistoryImportChatProgress> => {
  const progress: WhatsappHistoryImportChatProgress = {
    status: 'FAILED',
    error,
  };

  console.log(
    `[whatsapp] history run ${run.runId} conversation ${chatId}: marked FAILED by the refresh (${error.code}: ${error.message})`,
  );

  await saveWhatsappHistoryImportChatProgress({ ...run, chatId, progress });

  return progress;
};

const checkImportingChat = async ({
  run,
  chatId,
  progress,
  jobStatusById,
}: {
  run: WhatsappHistoryImportRun;
  chatId: string;
  progress: WhatsappHistoryImportChatProgress;
  jobStatusById: Map<string, JobStatusResult>;
}): Promise<WhatsappHistoryImportChatProgress> => {
  if (!isDefined(progress.job)) {
    return failChat({ run, chatId, error: STALLED_ERROR });
  }

  const jobId = getWhatsappHistoryImportChatJobId(progress.job);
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
  const latestProgress = await getWhatsappHistoryImportChatProgress({
    ...run,
    chatId,
  });

  if (
    latestProgress?.status !== 'IMPORTING' ||
    !isDefined(latestProgress.job) ||
    getWhatsappHistoryImportChatJobId(latestProgress.job) !== jobId
  ) {
    return latestProgress ?? progress;
  }

  const recoveryCount = (progress.recoveryCount ?? 0) + 1;

  if (recoveryCount > WHATSAPP_HISTORY_IMPORT_MAX_RECOVERIES) {
    return failChat({ run, chatId, error: STALLED_ERROR });
  }

  const attempt = (progress.job.payload.attempt ?? 0) + 1;

  console.log(
    `[whatsapp] history run ${run.runId} conversation ${chatId}: job ${jobId} is ${job?.state ?? 'missing'} without finishing it, queued again (recovery ${recoveryCount} of ${WHATSAPP_HISTORY_IMPORT_MAX_RECOVERIES})`,
  );

  await scheduleWhatsappHistoryImportChatJob({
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
}: Pick<WhatsappHistoryImportChatProgress, 'status'>) =>
  status === 'IMPORTED' || status === 'SKIPPED' || status === 'FAILED';

const getUnfinishedChatProgresses = async ({
  run,
  chatIds,
}: {
  run: WhatsappHistoryImportRun;
  chatIds: string[];
}): Promise<WhatsappHistoryImportChatProgress[]> => {
  const progresses = await Promise.all(
    chatIds.map((chatId) =>
      getWhatsappHistoryImportChatProgress({ ...run, chatId }),
    ),
  );
  const importingJobIds = progresses.flatMap((progress) =>
    progress?.status === 'IMPORTING' && isDefined(progress.job)
      ? [getWhatsappHistoryImportChatJobId(progress.job)]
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
}: WhatsappHistoryImportRun): Promise<boolean> => {
  const latestState = await getWhatsappHistoryImportState(connectedAccountId);

  return latestState?.runId === runId && latestState.status === 'IMPORTING';
};

const getChatProgresses = async ({
  run,
  chatIds,
}: {
  run: WhatsappHistoryImportRun;
  chatIds: string[];
}): Promise<WhatsappHistoryImportChatProgress[]> => {
  const finishedChatProgresses =
    await getWhatsappHistoryImportFinishedChatProgresses(run);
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
    await saveWhatsappHistoryImportFinishedChatProgresses({
      ...run,
      finishedChatProgresses: {
        ...finishedChatProgresses,
        ...newlyFinishedChatProgresses,
      },
    });

    // The run can be cancelled and cleaned up while this poll waits on its jobs
    if (!(await isImportingRun(run))) {
      await deleteWhatsappHistoryImportFinishedChatProgresses(run);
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
  importingProgresses: WhatsappHistoryImportChatProgress[],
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
  state: WhatsappHistoryImportState;
}): Promise<WhatsappHistoryImportState | null> => {
  const latestState = await getWhatsappHistoryImportState(connectedAccountId);

  if (
    latestState?.runId !== state.runId ||
    latestState.status !== 'IMPORTING'
  ) {
    return latestState;
  }

  return finishWhatsappHistoryImport({ connectedAccountId, state });
};

export const refreshWhatsappHistoryImportState = async (
  connectedAccountId: string,
): Promise<WhatsappHistoryImportState | null> => {
  const state = await getWhatsappHistoryImportState(connectedAccountId);

  if (!isDefined(state) || state.status !== 'IMPORTING') {
    return state;
  }

  const run = { connectedAccountId, runId: state.runId };
  const planning = await getWhatsappHistoryImportPlanning(run);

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
    await scheduleNextWhatsappHistoryImportContacts(run);
  }

  const importedConversationCount = progresses.filter(
    (progress) => progress.status === 'IMPORTED',
  ).length;
  const currentState: WhatsappHistoryImportState = {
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
