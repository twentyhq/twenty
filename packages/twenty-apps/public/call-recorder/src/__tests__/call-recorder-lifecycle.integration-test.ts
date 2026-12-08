import { randomUUID } from 'crypto';

import { isNull, isUndefined } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { enqueueJobs, getJobs } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {
  APPLICATION_UNIVERSAL_IDENTIFIER,
  CANCEL_SCHEDULED_RECALL_BOTS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  IMPORT_CALL_RECORDING_ARTIFACTS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  CHECK_CREDITS_BEFORE_RECALL_BOT_JOIN_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  FOLLOW_UP_CALL_RECORDING_REQUEST_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  PENDING_CALL_RECORDING_REQUESTS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  STALE_BOT_STATE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  SWEEP_UPCOMING_CALENDAR_EVENTS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { CallRecorderPreference } from 'src/constants/call-recorder-preference';
import { followUpCallRecordingRequestHandler } from 'src/logic-functions/follow-up-call-recording-request';
import { processPendingCallRecordingRequestsHandler } from 'src/logic-functions/process-pending-call-recording-requests';
import { reconcileStaleBotStateHandler } from 'src/logic-functions/reconcile-stale-bot-state';
import { startPostInstallBackfillsHandler } from 'src/logic-functions/start-post-install-backfills';
import { CALL_RECORDER_CALENDAR_BOT_SCHEDULING_ENABLED_ENV_VAR_NAME } from 'src/logic-functions/constants/call-recorder-calendar-bot-scheduling-enabled-env-var-name';
import { CALL_RECORDER_JOIN_EARLY_MINUTES_ENV_VAR_NAME } from 'src/logic-functions/constants/call-recorder-join-early-minutes-env-var-name';
import { CALL_RECORDER_RECORDING_NOTICE_ENABLED_ENV_VAR_NAME } from 'src/logic-functions/constants/call-recorder-recording-notice-enabled-env-var-name';
import { CALENDAR_EVENT_UPDATE_BATCH_SIZE } from 'src/logic-functions/constants/calendar-event-update-batch-size';
import { CALL_RECORDING_REQUEST_FOLLOW_UP_DELAY_MS } from 'src/logic-functions/constants/call-recording-request-follow-up-delay-ms';
import { ENQUEUED_JOB_RETRY_LIMIT } from 'src/logic-functions/constants/enqueued-job-retry-limit';
import { MILLISECONDS_PER_MINUTE } from 'src/logic-functions/constants/milliseconds-per-minute';
import { updatePendingCallRecording } from 'src/logic-functions/data/update-pending-call-recording.util';
import { getBatches } from 'src/logic-functions/utils/get-batches.util';
import { markCalendarEventsRecordingOn } from 'src/logic-functions/data/mark-calendar-events-recording-on.util';
import { cancelCallRecordingRequest } from 'src/logic-functions/flows/cancel-call-recording-request.util';
import { enqueueCallRecordingArtifactsImport } from 'src/logic-functions/data/enqueue-call-recording-artifacts-import.util';
import { saveCallRecordingImportProgress } from 'src/logic-functions/data/save-call-recording-import-progress.util';
import { convergeDivergedCallRecordings } from 'src/logic-functions/flows/converge-diverged-call-recordings.util';
import { handleCallRecordingArtifactsImportJob } from 'src/logic-functions/flows/handle-call-recording-artifacts-import-job.util';
import { handlePreJoinCreditCheckJob } from 'src/logic-functions/flows/handle-pre-join-credit-check-job.util';
import { enqueuePreJoinCreditCheck } from 'src/logic-functions/data/enqueue-pre-join-credit-check.util';
import { PRE_JOIN_CREDIT_CHECK_LEAD_MINUTES } from 'src/logic-functions/constants/pre-join-credit-check-lead-minutes';
import { reconcileCallRecorderForCalendarEventIds } from 'src/logic-functions/flows/reconcile-call-recorder.util';
import { processRecallWebhookHandler } from 'src/logic-functions/process-recall-webhook';
import { cancelScheduledRecallBotsHandler } from 'src/logic-functions/cancel-scheduled-recall-bots';
import { type ScheduledRecallBotCancellation } from 'src/logic-functions/types/scheduled-recall-bot-cancellation.type';
import { SCHEDULED_RECALL_BOT_CANCELLATION_JOB_LIMITER } from 'src/logic-functions/constants/scheduled-recall-bot-cancellation-job-limiter';
import { syncCalendarBotSchedulingHandler } from 'src/logic-functions/sync-calendar-bot-scheduling';
import reconcileCalendarEventLogicFunction from 'src/logic-functions/reconcile-call-recorder-calendar-event';

// Lifecycle tests use the real Twenty API/database with simulated Recall responses
// and trigger delivery. runArmedFollowUps advances time and invokes handlers directly;
// it does not prove queue timing or deduplication. The real-worker cases remove
// fetch interception and exercise the installed app's queue and worker.
// Test-server API limits are raised for fixture throughput; throttling behavior
// is verified separately with synthetic responses in fetch-with-rate-limit-retry.test.ts.

const WORKSPACE_API_KEY_ENV = 'TWENTY_API_KEY';
const RECALL_BASE_URL = 'https://us-west-2.recall.ai/api/v1';
const RESTRICTED_TITLE_PLACEHOLDER =
  'FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED';

const readWorkspaceApiKey = (): string => {
  const workspaceApiKey = process.env[WORKSPACE_API_KEY_ENV];

  if (!isDefined(workspaceApiKey)) {
    throw new Error(`${WORKSPACE_API_KEY_ENV} must be set`);
  }

  return workspaceApiKey;
};

// Fixture discovery needs fields outside the app's generated client.
const twentyGraphql = async <TData>({
  endpointPath,
  query,
  variables = {},
  accessToken,
}: {
  endpointPath: '/graphql' | '/metadata';
  query: string;
  variables?: Record<string, unknown>;
  accessToken: string;
}): Promise<TData> => {
  const response = await fetch(`${process.env.TWENTY_API_URL}${endpointPath}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query, variables }),
  });
  const payload = (await response.json()) as {
    data: TData;
    errors?: unknown[];
  };

  if (isDefined(payload.errors)) {
    throw new Error(
      `GraphQL request to ${endpointPath} failed: ${JSON.stringify(payload.errors)}`,
    );
  }

  return payload.data;
};

const fetchApplicationAccessToken = async (): Promise<string> => {
  const {
    findApplicationRegistrationByUniversalIdentifier: applicationRegistration,
  } = await twentyGraphql<{
    findApplicationRegistrationByUniversalIdentifier: {
      id: string;
      oAuthClientId: string;
    } | null;
  }>({
    endpointPath: '/metadata',
    query: `query FindApplicationRegistration($universalIdentifier: String!) {
      findApplicationRegistrationByUniversalIdentifier(
        universalIdentifier: $universalIdentifier
      ) {
        id
        oAuthClientId
      }
    }`,
    variables: { universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER },
    accessToken: readWorkspaceApiKey(),
  });

  if (isNull(applicationRegistration)) {
    throw new Error('Call recorder is not registered');
  }

  const {
    rotateApplicationRegistrationClientSecret: { clientSecret },
  } = await twentyGraphql<{
    rotateApplicationRegistrationClientSecret: { clientSecret: string };
  }>({
    endpointPath: '/metadata',
    query: `mutation RotateApplicationRegistrationClientSecret($id: String!) {
      rotateApplicationRegistrationClientSecret(id: $id) {
        clientSecret
      }
    }`,
    variables: { id: applicationRegistration.id },
    accessToken: readWorkspaceApiKey(),
  });
  const response = await fetch(`${process.env.TWENTY_API_URL}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'client_credentials',
      client_id: applicationRegistration.oAuthClientId,
      client_secret: clientSecret,
    }),
  });
  const tokenResponse = (await response.json()) as {
    access_token?: string;
    error_description?: string;
  };

  if (!response.ok || isUndefined(tokenResponse.access_token)) {
    throw new Error(
      `Client credentials exchange failed: ${tokenResponse.error_description ?? response.statusText}`,
    );
  }

  return tokenResponse.access_token;
};

// A permission flag the app role just gained takes a few seconds to apply after install.
const waitForCalendarChannelsAccess = async (applicationAccessToken: string) =>
  vi.waitFor(
    () =>
      new MetadataApiClient({
        headers: { Authorization: `Bearer ${applicationAccessToken}` },
      }).query({ calendarChannels: { id: true } }),
    { timeout: 60_000, interval: 1_000 },
  );

type CalendarEventFixture = {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  iCalUid: string;
  isCanceled: boolean;
  isFullDay: boolean;
  callRecorderPreference: CallRecorderPreference | null;
  conferenceLink: {
    primaryLinkLabel: string;
    primaryLinkUrl: string;
    secondaryLinks: Array<{ label: string; url: string }> | null;
  };
};

type CalendarEventFixturesPage = {
  calendarEvents: {
    edges: Array<{ node: CalendarEventFixture }>;
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
};

// Handlers reconcile as the application, so a fixture must be fully visible to it.
const discoverVisibleCalendarEventFixtures = async (
  applicationAccessToken: string,
): Promise<CalendarEventFixture[]> => {
  const fixtures: CalendarEventFixture[] = [];
  let after: string | null = null;

  do {
    const eventsData: CalendarEventFixturesPage = await twentyGraphql({
      endpointPath: '/graphql',
      query: `query ($after: String) {
        calendarEvents(first: 200, after: $after) {
          edges {
            node {
              id
              title
              startsAt
              endsAt
              iCalUid
              isCanceled
              isFullDay
              callRecorderPreference
              conferenceLink {
                primaryLinkLabel
                primaryLinkUrl
                secondaryLinks { label url }
              }
            }
          }
          pageInfo { hasNextPage endCursor }
        }
      }`,
      variables: { after },
      accessToken: applicationAccessToken,
    });
    const connection = eventsData.calendarEvents;

    fixtures.push(
      ...connection.edges
        .map((edge) => edge.node)
        .filter(
          (node: CalendarEventFixture) =>
            node.title !== RESTRICTED_TITLE_PLACEHOLDER &&
            /^event\d+@calendar\.twentycrm\.com$/.test(node.iCalUid),
        ),
    );

    after = connection.pageInfo.hasNextPage
      ? connection.pageInfo.endCursor
      : null;
  } while (after !== null);

  if (fixtures.length === 0) {
    throw new Error(
      'No fully visible seeded calendar events found; run the dev seeds before the integration tests',
    );
  }

  return fixtures;
};

const inOneHour = () => new Date(Date.now() + 60 * 60 * 1000).toISOString();
const inTwoHours = () =>
  new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
const hoursAgo = (hours: number) =>
  new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
const daysAgo = (days: number) => hoursAgo(days * 24);

// Recall API fake, installed as a fetch interceptor. Twenty API traffic falls
// through to the real fetch, except the metadata enqueueJobs mutation, which is
// captured here so fanned-out jobs do not run inside the test.

type FakeRecallBotStatusChange = {
  code: string;
  sub_code?: string;
  created_at: string;
};

type FakeRecallBot = {
  id: string;
  metadata: Record<string, string>;
  statusCode?: string;
  statusChanges?: FakeRecallBotStatusChange[];
  recordings?: Array<{ id: string; started_at: string; completed_at: string }>;
};

type ArmedFollowUp = {
  jobId: string;
  payload: { callRecordingId: string; attempt: number };
  delayMs: number;
  dueAt: number;
};

type QueuedScheduledRecallBotCancellation = {
  payload: Partial<ScheduledRecallBotCancellation> & {
    scheduledRecallBotCancellations?: ScheduledRecallBotCancellation[];
  };
  delayMs?: number;
  limiter?: { max: number; durationMs: number };
};

type FakeRecallTranscript = {
  id: string;
  statusCode: string;
  content: unknown;
};

const FAKE_RECALL_DOWNLOAD_BASE_URL = `${RECALL_BASE_URL}/fake-downloads`;

const MP4_FILE_HEADER_BYTES = Uint8Array.from([
  0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0x00,
  0x00, 0x02, 0x00, 0x69, 0x73, 0x6f, 0x6d, 0x69, 0x73, 0x6f, 0x32,
]);
const MP3_FRAME_HEADER_BYTES = Uint8Array.from([
  0xff,
  0xfb,
  0x90,
  0x64,
  ...new Array(412).fill(0),
]);

const RECALL_METADATA_FILTER_PREFIX = 'metadata__';

const matchesRecallBotListFilters = ({
  bot,
  listFilters,
}: {
  bot: Pick<FakeRecallBot, 'metadata' | 'statusCode'>;
  listFilters: URLSearchParams;
}): boolean => {
  const statusFilters = listFilters.getAll('status');

  if (
    statusFilters.length > 0 &&
    (isUndefined(bot.statusCode) || !statusFilters.includes(bot.statusCode))
  ) {
    return false;
  }

  return [...listFilters.entries()]
    .filter(([filterKey]) =>
      filterKey.startsWith(RECALL_METADATA_FILTER_PREFIX),
    )
    .every(
      ([filterKey, filterValue]) =>
        bot.metadata[filterKey.slice(RECALL_METADATA_FILTER_PREFIX.length)] ===
        filterValue,
    );
};

class FakeRecallApi {
  bots = new Map<string, FakeRecallBot>();
  botIdByIdempotencyKey = new Map<string, string>();
  transcripts = new Map<string, FakeRecallTranscript>();
  transcriptRequestFailureStatus: number | undefined = undefined;
  failVideoDownload = false;
  mediaContentLengthBytes: number | undefined = undefined;
  deletedBotIds: string[] = [];
  botUpdateRequests: { botId: string; body: Record<string, unknown> }[] = [];
  listRequestCount = 0;
  artifactImportRequests: object[] = [];
  activeArtifactJobIds = new Set<string>();
  recoveryRequests: object[] = [];
  stuckRequestSweepRequests: object[] = [];
  calendarEventSweepRequests: object[] = [];
  followUps: ArmedFollowUp[] = [];
  cancellationCleanupRequests: QueuedScheduledRecallBotCancellation[] = [];
  creditCheckRequests: object[] = [];
  // Undefined lets the credit verdict fall through to the real server.
  creditAvailability:
    | { hasAvailableCredits: true }
    | { hasAvailableCredits: false; reason: string }
    | undefined = undefined;
  hasExpiredMedia = false;
  failBotCreation = false;
  failNextDelete = false;
  failFollowUpEnqueue = false;
  failCancellationCleanupEnqueue = false;
  failCalendarEventUpdates = false;
  failCallRecordingReads = false;
  failRecallRemovals = false;
  failBotUpdates = false;
  failingRecallRemovalBotIds = new Set<string>();

  seedBot(bot: FakeRecallBot): void {
    this.bots.set(bot.id, bot);
  }

  completeTranscripts(content: unknown): void {
    for (const transcript of this.transcripts.values()) {
      transcript.statusCode = 'done';
      transcript.content = content;
    }
  }

  // Mirrors Recall after retention: the bot history ends with media_expired,
  // the recording disappears from the bot, and its transcripts read as deleted.
  expireBotMedia({
    botId,
    recordingStartedAt,
    recordingEndedAt,
  }: {
    botId: string;
    recordingStartedAt: string;
    recordingEndedAt: string;
  }): void {
    const bot = this.finishBotRecording({
      botId,
      recordingStartedAt,
      recordingEndedAt,
    });

    this.hasExpiredMedia = true;
    bot.statusCode = 'media_expired';
    bot.statusChanges = [
      ...(bot.statusChanges ?? []),
      { code: 'media_expired', created_at: new Date().toISOString() },
    ];
    bot.recordings = [];

    for (const transcript of this.transcripts.values()) {
      transcript.statusCode = 'deleted';
    }
  }

  // Mirrors Recall after a call the app never heard the end of: the bot
  // history and its recording are complete, but no webhook reached the app.
  finishBotRecording({
    botId,
    recordingStartedAt,
    recordingEndedAt,
  }: {
    botId: string;
    recordingStartedAt: string;
    recordingEndedAt: string;
  }): FakeRecallBot {
    const bot = this.bots.get(botId);

    if (bot === undefined) {
      throw new Error(`Unknown fake Recall bot ${botId}`);
    }

    bot.statusCode = 'done';
    bot.statusChanges = [
      { code: 'in_call_recording', created_at: recordingStartedAt },
      {
        code: 'call_ended',
        sub_code: 'timeout_exceeded_everyone_left',
        created_at: recordingEndedAt,
      },
      { code: 'done', created_at: recordingEndedAt },
    ];
    bot.recordings = [
      {
        id: 'recall-recording-1',
        started_at: recordingStartedAt,
        completed_at: recordingEndedAt,
      },
    ];

    return bot;
  }

  botForCallRecording(callRecordingId: string): FakeRecallBot | undefined {
    return [...this.bots.values()].find(
      (bot) => bot.metadata.twentyCallRecordingId === callRecordingId,
    );
  }

  handle(requestUrl: string, requestInit?: any): Response | undefined {
    const method: string = requestInit?.method ?? 'GET';

    if (
      requestUrl === `${process.env.TWENTY_API_URL}/app/billing/credits` &&
      this.creditAvailability !== undefined
    ) {
      return jsonResponse(200, this.creditAvailability);
    }

    if (
      requestUrl === `${process.env.TWENTY_API_URL}/metadata` &&
      String(requestInit?.body ?? '').includes('getJobs')
    ) {
      const sentBody: { variables?: Record<string, string[]> } = JSON.parse(
        requestInit?.body ?? '{}',
      );
      const requestedJobIds = Object.values(sentBody.variables ?? {}).flat();

      return jsonResponse(200, {
        data: {
          getJobs: [...this.activeArtifactJobIds]
            .filter((jobId) => requestedJobIds.includes(jobId))
            .map((jobId) => ({ jobId, state: 'ACTIVE' })),
        },
      });
    }

    // Capture the artifact-import enqueue instead of letting the job run.
    if (
      requestUrl === `${process.env.TWENTY_API_URL}/metadata` &&
      String(requestInit?.body ?? '').includes('enqueueJobs')
    ) {
      const sentBody = JSON.parse(requestInit?.body ?? '{}');
      const [input] = Object.values(sentBody.variables ?? {}) as {
        logicFunctionUniversalIdentifier: string;
        payloads: object[];
        jobs?: { jobId: string; payload: object }[];
        delayMs?: number;
        limiter?: { max: number; durationMs: number };
      }[];
      const payloads =
        input?.jobs?.map(({ payload }) => payload) ?? input?.payloads ?? [];

      switch (input?.logicFunctionUniversalIdentifier) {
        case STALE_BOT_STATE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER:
          this.recoveryRequests.push(...payloads);
          break;
        case PENDING_CALL_RECORDING_REQUESTS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER:
          this.stuckRequestSweepRequests.push(...payloads);
          break;
        case SWEEP_UPCOMING_CALENDAR_EVENTS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER:
          this.calendarEventSweepRequests.push(...payloads);
          break;
        case FOLLOW_UP_CALL_RECORDING_REQUEST_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER: {
          if (this.failFollowUpEnqueue) {
            return jsonResponse(503, {});
          }

          const delayMs = input.delayMs ?? 0;
          this.followUps.push(
            ...(input.jobs ?? []).map(({ jobId, payload }) => ({
              jobId,
              payload: payload as ArmedFollowUp['payload'],
              delayMs,
              dueAt: Date.now() + delayMs,
            })),
          );
          break;
        }
        case CHECK_CREDITS_BEFORE_RECALL_BOT_JOIN_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER:
          this.creditCheckRequests.push(...payloads);
          break;
        case CANCEL_SCHEDULED_RECALL_BOTS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER:
          if (this.failCancellationCleanupEnqueue) {
            return jsonResponse(503, {});
          }
          this.cancellationCleanupRequests.push(
            ...payloads.map((payload) => ({
              payload,
              delayMs: input.delayMs,
              limiter: input.limiter,
            })),
          );
          break;
        case IMPORT_CALL_RECORDING_ARTIFACTS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER:
          this.artifactImportRequests.push(...payloads);
          break;
        default:
          throw new Error(
            `Unexpected queued logic function: ${input?.logicFunctionUniversalIdentifier}`,
          );
      }

      return jsonResponse(200, {
        data: {
          enqueueJobs: {
            enqueued: true,
            logicFunctionUniversalIdentifier:
              input?.logicFunctionUniversalIdentifier ?? '',
            enqueuedJobsCount: payloads.length,
            jobIds: input?.jobs?.map(({ jobId }) => jobId) ?? [],
          },
        },
      });
    }

    if (
      this.failCalendarEventUpdates &&
      requestUrl === `${process.env.TWENTY_API_URL}/graphql` &&
      String(requestInit?.body ?? '').includes('updateCalendarEvents')
    ) {
      return jsonResponse(500, { errors: [{ message: 'Internal error' }] });
    }

    if (
      this.failCallRecordingReads &&
      requestUrl === `${process.env.TWENTY_API_URL}/graphql` &&
      String(requestInit?.body ?? '').includes('callRecordings')
    ) {
      return jsonResponse(500, { errors: [{ message: 'Internal error' }] });
    }

    if (!requestUrl.startsWith(RECALL_BASE_URL)) {
      return undefined;
    }

    if (method === 'POST' && requestUrl === `${RECALL_BASE_URL}/bot/`) {
      return this.createBot(requestInit);
    }

    if (method === 'GET' && requestUrl.startsWith(`${RECALL_BASE_URL}/bot/?`)) {
      this.listRequestCount += 1;

      const listFilters = new URL(requestUrl).searchParams;

      return jsonResponse(200, {
        next: null,
        results: [...this.bots.values()]
          .filter((bot) => matchesRecallBotListFilters({ bot, listFilters }))
          .map((bot) => ({
            id: bot.id,
            metadata: bot.metadata,
            status: { code: bot.statusCode },
            status_changes: bot.statusChanges ?? [],
            recordings: bot.recordings ?? [],
          })),
      });
    }

    const botIdMatch = requestUrl.match(/\/bot\/([^/]+)\/$/);

    if (method === 'GET' && botIdMatch !== null) {
      const bot = this.bots.get(botIdMatch[1]);

      if (bot === undefined) {
        return jsonResponse(404, {});
      }

      return jsonResponse(200, {
        id: bot.id,
        metadata: bot.metadata,
        status: { code: bot.statusCode },
        status_changes: bot.statusChanges ?? [],
        recordings: bot.recordings ?? [],
      });
    }

    const ejectedBotIdMatch = requestUrl.match(/\/bot\/([^/]+)\/leave_call\/$/);

    if (method === 'POST' && ejectedBotIdMatch !== null) {
      if (
        this.failRecallRemovals ||
        this.failingRecallRemovalBotIds.has(ejectedBotIdMatch[1])
      ) {
        return jsonResponse(400, {});
      }

      this.bots.delete(ejectedBotIdMatch[1]);
      this.deletedBotIds.push(ejectedBotIdMatch[1]);

      return new Response(null, { status: 204 });
    }

    if (method === 'DELETE' && botIdMatch !== null) {
      if (
        this.failNextDelete ||
        this.failRecallRemovals ||
        this.failingRecallRemovalBotIds.has(botIdMatch[1])
      ) {
        this.failNextDelete = false;

        return jsonResponse(400, {});
      }

      this.bots.delete(botIdMatch[1]);
      this.deletedBotIds.push(botIdMatch[1]);

      return new Response(null, { status: 204 });
    }

    if (method === 'PATCH' && botIdMatch !== null) {
      const bot = this.bots.get(botIdMatch[1]);

      if (bot === undefined) {
        return jsonResponse(404, {});
      }

      if (this.failBotUpdates) {
        return jsonResponse(400, {});
      }

      this.botUpdateRequests.push({
        botId: bot.id,
        body: JSON.parse(requestInit?.body ?? '{}'),
      });

      return jsonResponse(200, { id: bot.id });
    }

    if (
      method === 'POST' &&
      /\/recording\/[^/]+\/create_transcript\/$/.test(requestUrl)
    ) {
      if (this.hasExpiredMedia) return jsonResponse(404, {});

      if (this.transcriptRequestFailureStatus !== undefined) {
        return jsonResponse(this.transcriptRequestFailureStatus, {});
      }

      const transcript: FakeRecallTranscript = {
        id: `recall-transcript-${this.transcripts.size + 1}`,
        statusCode: 'processing',
        content: undefined,
      };

      this.transcripts.set(transcript.id, transcript);

      return jsonResponse(200, { id: transcript.id });
    }

    if (
      method === 'GET' &&
      requestUrl.startsWith(`${RECALL_BASE_URL}/transcript/?`)
    ) {
      return jsonResponse(200, {
        next: null,
        results: [...this.transcripts.values()].map((transcript) => ({
          id: transcript.id,
          status: { code: transcript.statusCode },
        })),
      });
    }

    const transcriptIdMatch = requestUrl.match(/\/transcript\/([^/?]+)\/$/);

    if (method === 'GET' && transcriptIdMatch !== null) {
      const transcript = this.transcripts.get(transcriptIdMatch[1]);

      if (transcript === undefined) {
        return jsonResponse(404, {});
      }

      return jsonResponse(200, {
        id: transcript.id,
        status: { code: transcript.statusCode },
        data: {
          download_url:
            transcript.statusCode === 'done'
              ? `${FAKE_RECALL_DOWNLOAD_BASE_URL}/transcripts/${transcript.id}.json`
              : null,
        },
      });
    }

    const transcriptDownloadMatch = requestUrl.match(
      /\/fake-downloads\/transcripts\/([^/]+)\.json$/,
    );

    if (method === 'GET' && transcriptDownloadMatch !== null) {
      const transcript = this.transcripts.get(transcriptDownloadMatch[1]);

      return new Response(JSON.stringify(transcript?.content ?? null), {
        status: 200,
      });
    }

    if (method === 'GET' && /\/recording\/[^/]+\/$/.test(requestUrl)) {
      if (this.hasExpiredMedia) return jsonResponse(404, {});
      return jsonResponse(200, {
        media_shortcuts: {
          video_mixed: {
            download_url: `${FAKE_RECALL_DOWNLOAD_BASE_URL}/media/video.mp4`,
          },
          audio_mixed: {
            download_url: `${FAKE_RECALL_DOWNLOAD_BASE_URL}/media/audio.mp3`,
          },
        },
      });
    }

    if (
      method === 'GET' &&
      requestUrl.startsWith(`${FAKE_RECALL_DOWNLOAD_BASE_URL}/media/`)
    ) {
      if (this.failVideoDownload && requestUrl.endsWith('.mp4')) {
        return jsonResponse(500, {});
      }

      // Twenty checks uploads by magic bytes, so the fake media needs real headers.
      const mediaBytes = requestUrl.endsWith('.mp4')
        ? MP4_FILE_HEADER_BYTES
        : MP3_FRAME_HEADER_BYTES;

      return new Response(mediaBytes, {
        status: 200,
        headers: {
          'content-length': String(
            this.mediaContentLengthBytes ?? mediaBytes.byteLength,
          ),
        },
      });
    }

    throw new Error(`Unhandled Recall API request: ${method} ${requestUrl}`);
  }

  private createBot(requestInit: any): Response {
    if (this.failBotCreation) {
      return jsonResponse(503, {});
    }

    const idempotencyKey: string | undefined =
      requestInit?.headers?.['Idempotency-Key'];
    const alreadyCreatedBotId =
      idempotencyKey === undefined
        ? undefined
        : this.botIdByIdempotencyKey.get(idempotencyKey);

    if (alreadyCreatedBotId !== undefined) {
      return jsonResponse(200, { id: alreadyCreatedBotId });
    }

    const body = JSON.parse(requestInit?.body ?? '{}');
    const bot: FakeRecallBot = {
      id: `recall-bot-${randomUUID()}`,
      metadata: body.metadata ?? {},
    };

    this.bots.set(bot.id, bot);

    if (idempotencyKey !== undefined) {
      this.botIdByIdempotencyKey.set(idempotencyKey, bot.id);
    }

    return jsonResponse(201, { id: bot.id });
  }
}

const jsonResponse = (status: number, body: object): Response =>
  new Response(JSON.stringify(body), { status });

const buildBotMetadata = (callRecordingId: string, workspaceId: string) => ({
  twentyWorkspaceId: workspaceId,
  twentyCallRecordingId: callRecordingId,
});

const buildBotStatusChangeWebhook = ({
  botId,
  metadata,
  statusCode,
  statusSubCode,
  statusTimestamp,
}: {
  botId: string;
  metadata: Record<string, string>;
  statusCode: string;
  statusSubCode?: string;
  statusTimestamp?: string;
}) => ({
  event: 'bot.status_change',
  data: {
    bot_id: botId,
    status: {
      code: statusCode,
      ...(statusSubCode === undefined ? {} : { sub_code: statusSubCode }),
      created_at: statusTimestamp ?? new Date().toISOString(),
    },
    bot: { id: botId, metadata },
  },
});

const buildRecordingDoneWebhook = ({
  botId,
  metadata,
  startedAt,
  completedAt,
}: {
  botId: string;
  metadata: Record<string, string>;
  startedAt: string;
  completedAt: string;
}) => ({
  event: 'recording.done',
  data: {
    bot: { id: botId, metadata },
    recording: {
      id: 'recall-recording-1',
      started_at: startedAt,
      completed_at: completedAt,
    },
  },
});

const buildRecordingDeletedWebhook = ({
  botId,
  metadata,
}: {
  botId: string;
  metadata: Record<string, string>;
}) => ({
  event: 'recording.deleted',
  data: {
    bot: { id: botId, metadata },
    recording: { id: 'recall-recording-1' },
  },
});

const buildTranscriptDoneWebhook = ({
  botId,
  metadata,
}: {
  botId: string;
  metadata: Record<string, string>;
}) => ({
  event: 'transcript.done',
  data: {
    bot: { id: botId, metadata },
    transcript: { id: 'recall-transcript-1' },
  },
});

const TRIGGER_RUN_DRAIN_TIMEOUT_MS = 150_000;
const REAL_QUEUE_TIMEOUT_MS = TRIGGER_RUN_DRAIN_TIMEOUT_MS + 60_000;

// Earlier tests leave database-event runs queued ahead of app-enqueued jobs. Importing a
// missing recording is a no-op app job that only starts once none of them is waiting,
// so its completion means they have drained.
const waitForQueuedTriggerRunsToDrain = async () => {
  const callRecordingId = randomUUID();
  const jobId = `call-recorder-${callRecordingId}-transcript`;

  await enqueueCallRecordingArtifactsImport({
    callRecordingIds: [callRecordingId],
    scopes: ['transcript'],
  });

  await vi.waitFor(
    async () => {
      expect(await getJobs([jobId])).toMatchObject([
        { jobId, state: 'COMPLETED' },
      ]);
    },
    { timeout: TRIGGER_RUN_DRAIN_TIMEOUT_MS, interval: 1_000 },
  );
};

describe('call recorder app lifecycle (integration)', () => {
  // Built before the fetch interceptor is installed so the shared client's
  // Twenty API traffic always uses the real fetch.
  let client: CoreApiClient;
  let workspaceApiKeyClient: CoreApiClient;
  let applicationAccessToken: string;
  let workspaceId: string;
  let availableCalendarEventFixtures: CalendarEventFixture[];
  let nextCalendarEventFixtureIndex = 0;
  let recall: FakeRecallApi;
  const borrowedCalendarEventFixtures: CalendarEventFixture[] = [];
  const createdCallRecordingIds: string[] = [];

  const readWorkspaceIdFromApiKey = (): string => {
    const apiKey = process.env[WORKSPACE_API_KEY_ENV] ?? '';
    const payload = JSON.parse(
      Buffer.from(apiKey.split('.')[1] ?? '', 'base64url').toString('utf8'),
    );

    return payload.workspaceId;
  };

  beforeAll(async () => {
    workspaceId = readWorkspaceIdFromApiKey();
    applicationAccessToken = await fetchApplicationAccessToken();
    await waitForCalendarChannelsAccess(applicationAccessToken);
    client = new CoreApiClient({
      headers: { Authorization: `Bearer ${applicationAccessToken}` },
    });
    workspaceApiKeyClient = new CoreApiClient({
      headers: { Authorization: `Bearer ${readWorkspaceApiKey()}` },
    });
    availableCalendarEventFixtures = await discoverVisibleCalendarEventFixtures(
      applicationAccessToken,
    );
  });

  beforeEach(() => {
    recall = new FakeRecallApi();
    nextCalendarEventFixtureIndex = 0;
    nextArtifactImportRequestIndex = 0;
    nextFollowUpIndex = 0;

    const realFetch = globalThis.fetch;

    vi.stubGlobal(
      'fetch',
      (requestUrl: any, requestInit?: any): Promise<Response> => {
        const intercepted =
          typeof requestUrl === 'string'
            ? recall.handle(requestUrl, requestInit)
            : undefined;

        return intercepted !== undefined
          ? Promise.resolve(intercepted)
          : realFetch(requestUrl, requestInit);
      },
    );
    vi.stubEnv('RECALL_API_KEY', 'recall-api-key');
    vi.stubEnv('RECALL_REGION', 'us-west-2');
    vi.stubEnv('CALL_RECORDER_STYLE', 'NONE');
    // The workspace key can no longer write meetings or their recordings.
    vi.stubEnv('TWENTY_APP_ACCESS_TOKEN', applicationAccessToken);
    vi.stubEnv('TWENTY_APP_APPLICATION_ACCESS_TOKEN', applicationAccessToken);
  });

  afterEach(async () => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.useRealTimers();

    await destroyCreatedRows();
  });

  afterAll(async () => {
    if (nextCalendarEventFixtureIndex === 0) {
      return;
    }

    vi.stubEnv('TWENTY_APP_ACCESS_TOKEN', applicationAccessToken);

    try {
      await waitForQueuedTriggerRunsToDrain();
    } finally {
      vi.unstubAllEnvs();

      const leftoverCallRecordings = await findCallRecordings({
        calendarEventId: {
          in: availableCalendarEventFixtures
            .slice(0, nextCalendarEventFixtureIndex)
            .map(({ id }) => id),
        },
      });

      await destroyCallRecordings(leftoverCallRecordings.map(({ id }) => id));
    }
  }, REAL_QUEUE_TIMEOUT_MS);

  const warnCleanupFailure =
    ({ step, callRecordingId }: { step: string; callRecordingId: string }) =>
    (error: unknown) =>
      console.warn(
        `[test cleanup] ${step} failed for call recording ${callRecordingId}: ${error instanceof Error ? error.message : String(error)}`,
      );

  // The workspace key can only destroy detached recordings; ending them first keeps a failed destroy inert.
  const destroyCallRecordings = async (
    callRecordingIds: string[],
  ): Promise<void> => {
    for (const callRecordingId of callRecordingIds) {
      await client
        .mutation({
          updateCallRecording: {
            __args: {
              id: callRecordingId,
              data: {
                calendarEventId: null,
                status: 'NOT_RECORDED',
                recordingRequestStatus: 'CANCELED',
              },
            },
            id: true,
          },
        })
        .catch(warnCleanupFailure({ step: 'detach', callRecordingId }));
      await workspaceApiKeyClient
        .mutation({
          destroyCallRecording: { __args: { id: callRecordingId }, id: true },
        })
        .catch(warnCleanupFailure({ step: 'destroy', callRecordingId }));
    }
  };

  const destroyCreatedRows = async (): Promise<void> => {
    const calendarEventRestoreErrors: Error[] = [];
    const borrowedCalendarEventIds = borrowedCalendarEventFixtures.map(
      ({ id }) => id,
    );
    const callRecordingsForCreatedCalendarEvents =
      borrowedCalendarEventIds.length === 0
        ? []
        : await findCallRecordings({
            calendarEventId: { in: borrowedCalendarEventIds },
          });
    const callRecordingIds = [
      ...new Set([
        ...createdCallRecordingIds,
        ...callRecordingsForCreatedCalendarEvents.map(({ id }) => id),
      ]),
    ];

    await destroyCallRecordings(callRecordingIds);

    for (const fixture of borrowedCalendarEventFixtures) {
      try {
        await client.mutation({
          updateCalendarEvent: {
            __args: {
              id: fixture.id,
              data: {
                title: fixture.title,
                startsAt: fixture.startsAt,
                endsAt: fixture.endsAt,
                iCalUid: fixture.iCalUid,
                isCanceled: fixture.isCanceled,
                isFullDay: fixture.isFullDay,
                callRecorderPreference: fixture.callRecorderPreference,
                conferenceLink: fixture.conferenceLink,
              },
            },
            id: true,
          },
        });
      } catch (error) {
        calendarEventRestoreErrors.push(
          error instanceof Error ? error : new Error(String(error)),
        );
      }
    }

    borrowedCalendarEventFixtures.length = 0;
    createdCallRecordingIds.length = 0;

    if (calendarEventRestoreErrors.length > 0) {
      throw new Error(
        `Failed to restore borrowed calendar event fixtures: ${calendarEventRestoreErrors
          .map(({ message }) => message)
          .join('; ')}`,
      );
    }
  };

  const createCalendarEvent = async (
    overrides: Record<string, unknown> = {},
  ): Promise<string> => {
    const fixture =
      availableCalendarEventFixtures[nextCalendarEventFixtureIndex];

    if (fixture === undefined) {
      throw new Error('No visible seeded calendar event fixture available');
    }

    nextCalendarEventFixtureIndex += 1;
    borrowedCalendarEventFixtures.push(fixture);

    await client.mutation({
      updateCalendarEvent: {
        __args: {
          id: fixture.id,
          data: {
            title: 'Customer Sync (call recorder integration test)',
            startsAt: inOneHour(),
            endsAt: inTwoHours(),
            iCalUid: `call-recorder-test-${fixture.id}`,
            isCanceled: false,
            isFullDay: false,
            conferenceLink: {
              primaryLinkUrl: `https://meet.google.com/${fixture.id}`,
            },
            callRecorderPreference: 'ON',
            ...overrides,
          },
        },
        id: true,
      },
    });

    return fixture.id;
  };

  const createPendingCallRecording = async ({
    calendarEventId,
    ...overrides
  }: Record<string, unknown> & {
    calendarEventId?: string;
  }): Promise<string> => {
    const callRecordingId = randomUUID();

    await client.mutation({
      createCallRecording: {
        __args: {
          data: {
            id: callRecordingId,
            title: 'Customer Sync (call recorder integration test)',
            status: 'SCHEDULED',
            recordingRequestStatus: 'REQUESTED',
            calendarEventId,
            ...overrides,
          },
        },
        id: true,
      },
    });
    createdCallRecordingIds.push(callRecordingId);

    return callRecordingId;
  };

  const findCallRecordings = async (
    filter: Record<string, unknown>,
  ): Promise<Array<Record<string, any>>> => {
    const result = await client.query({
      callRecordings: {
        __args: { filter, first: 50 },
        edges: {
          node: {
            id: true,
            title: true,
            status: true,
            recordingRequestStatus: true,
            calendarEventId: true,
            externalBotId: true,
            externalRecordingId: true,
            botScheduleAttemptedAt: true,
            botScheduleIdempotencyKey: true,
            callRecorderFailureReason: true,
            startedAt: true,
            endedAt: true,
            transcript: true,
            audio: { fileId: true },
            video: { fileId: true },
          },
        },
      },
    });

    return (result.callRecordings?.edges ?? []).map((edge: any) => edge.node);
  };

  const fetchCallRecorderPreference = async (
    calendarEventId: string,
  ): Promise<string | null> => {
    const result = await client.query({
      calendarEvents: {
        __args: { filter: { id: { eq: calendarEventId } }, first: 1 },
        edges: { node: { id: true, callRecorderPreference: true } },
      },
    });
    const calendarEvent = result.calendarEvents?.edges?.[0]?.node;

    if (calendarEvent === undefined) {
      throw new Error(`Calendar event ${calendarEventId} not found`);
    }

    return calendarEvent.callRecorderPreference ?? null;
  };

  const fetchCallRecording = async (
    callRecordingId: string,
  ): Promise<Record<string, any>> => {
    const callRecording = (
      await findCallRecordings({ id: { eq: callRecordingId } })
    )[0];

    expect(callRecording).toBeDefined();

    return callRecording;
  };

  // Mocked database-event trigger: runs the reconciliation the
  // calendarEvent.* trigger dispatches, then returns the recording it wrote
  // to the DB together with its live Recall bot.
  const scheduleRecordingThroughCalendarReconciliation = async (
    reconciliationClient: CoreApiClient = client,
  ): Promise<{
    calendarEventId: string;
    callRecordingId: string;
    botId: string;
    metadata: Record<string, string>;
  }> => {
    const calendarEventId = await createCalendarEvent();

    const [reconciliation] = await reconcileCallRecorderForCalendarEventIds({
      client: reconciliationClient,
      calendarEventIds: [calendarEventId],
    });

    if (reconciliation.action === 'FAILED' || !reconciliation.callRecordingId) {
      throw new Error(
        `Recording fixture failed: ${JSON.stringify(reconciliation)}`,
      );
    }

    const callRecording = await fetchCallRecording(
      reconciliation.callRecordingId,
    );
    expect(callRecording.externalBotId).toBeTruthy();

    return {
      calendarEventId,
      callRecordingId: callRecording.id,
      botId: callRecording.externalBotId,
      metadata: buildBotMetadata(callRecording.id, workspaceId),
    };
  };

  // The recovery cron only reconciles a bot once its meeting has started.
  const moveMeetingIntoPast = (calendarEventId: string) =>
    client.mutation({
      updateCalendarEvent: {
        __args: {
          id: calendarEventId,
          data: { startsAt: daysAgo(9), endsAt: daysAgo(8) },
        },
        id: true,
      },
    });

  const deliverCalendarEventUpdates = (
    ...calendarEventUpdates: {
      calendarEventId: string;
      updatedFields: string[];
      before: Record<string, unknown>;
      after: Record<string, unknown>;
    }[]
  ) =>
    (
      reconcileCalendarEventLogicFunction.config.handler as (
        batch: unknown,
      ) => Promise<object | undefined>
    )({
      name: 'calendarEvent.updated',
      events: calendarEventUpdates.map(
        ({ calendarEventId, updatedFields, before, after }) => ({
          recordId: calendarEventId,
          properties: {
            updatedFields,
            before: { id: calendarEventId, ...before },
            after: { id: calendarEventId, ...after },
          },
        }),
      ),
    });

  const deliverCalendarEventDestroyed = (
    destroyedCalendarEvent: Record<string, unknown> & { id: string },
  ) =>
    (
      reconcileCalendarEventLogicFunction.config.handler as (
        batch: unknown,
      ) => Promise<object | undefined>
    )({
      name: 'calendarEvent.destroyed',
      events: [
        {
          recordId: destroyedCalendarEvent.id,
          properties: { before: destroyedCalendarEvent },
        },
      ],
    });

  const updateCalendarEventForDelivery = async (
    calendarEventId: string,
    data: Partial<CalendarEventFixture>,
  ) => {
    const result = await client.query({
      calendarEvents: {
        __args: { filter: { id: { eq: calendarEventId } }, first: 1 },
        edges: {
          node: {
            id: true,
            title: true,
            startsAt: true,
            endsAt: true,
            iCalUid: true,
            callRecorderPreference: true,
            conferenceLink: { primaryLinkUrl: true },
          },
        },
      },
    });
    const before = result.calendarEvents?.edges?.[0]?.node;

    if (isUndefined(before)) {
      throw new Error(`Calendar event ${calendarEventId} not found`);
    }

    await client.mutation({
      updateCalendarEvent: {
        __args: { id: calendarEventId, data },
        id: true,
      },
    });

    return {
      calendarEventId,
      updatedFields: Object.keys(data),
      before,
      after: { ...before, ...data },
    };
  };

  const simulateCalendarEventDestroy = async ({
    calendarEventId,
    callRecordingId,
  }: {
    calendarEventId: string;
    callRecordingId: string;
  }) => {
    const { before } = await updateCalendarEventForDelivery(calendarEventId, {
      startsAt: daysAgo(9),
      endsAt: daysAgo(8),
    });

    await client.mutation({
      updateCallRecording: {
        __args: { id: callRecordingId, data: { calendarEventId: null } },
        id: true,
      },
    });
    createdCallRecordingIds.push(callRecordingId);

    return before;
  };

  const interceptCoreApiRequests = (
    intercept: (
      request: { query: string; variables: Record<string, unknown> },
      sendRequest: () => Promise<Response>,
    ) => Promise<Response>,
  ) => {
    const interceptedFetch = globalThis.fetch;

    vi.stubGlobal(
      'fetch',
      (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
        const sendRequest = () => interceptedFetch(input, init);

        return String(input) === `${process.env.TWENTY_API_URL}/graphql`
          ? intercept(JSON.parse(String(init?.body)), sendRequest)
          : sendRequest();
      },
    );
  };

  // Mocked webhook trigger: invokes the webhook logic function handler with
  // the payload Recall would have delivered.
  const deliverRecallWebhook = (body: object) =>
    processRecallWebhookHandler(body);

  // Mocked job queue: runs the artifact imports the webhooks enqueued since
  // the last call, in order.
  let nextArtifactImportRequestIndex = 0;

  const runQueuedArtifactImports = async (): Promise<void> => {
    while (
      nextArtifactImportRequestIndex < recall.artifactImportRequests.length
    ) {
      const artifactImportRequest =
        recall.artifactImportRequests[nextArtifactImportRequestIndex];

      nextArtifactImportRequestIndex += 1;

      await handleCallRecordingArtifactsImportJob(artifactImportRequest);
    }
  };

  // Mocked job queue: runs the follow-ups armed since the last call, each with
  // the clock moved to when the queue would have released it. Follow-ups they
  // re-arm wait for the next call.
  let nextFollowUpIndex = 0;

  const runArmedFollowUps = async () => {
    const armedFollowUps = recall.followUps.slice(nextFollowUpIndex);
    const results = [];

    nextFollowUpIndex = recall.followUps.length;

    for (const { payload, dueAt } of armedFollowUps) {
      if (dueAt > Date.now()) {
        vi.setSystemTime(dueAt);
      }

      results.push(await followUpCallRecordingRequestHandler(payload));
    }

    return results;
  };

  const followUpsArmedFor = (callRecordingId: string) =>
    recall.followUps.filter(
      ({ payload }) => payload.callRecordingId === callRecordingId,
    );

  const runStaleStateCron = async () => {
    const result = await convergeDivergedCallRecordings({
      client,
      now: new Date(),
    });

    while (recall.recoveryRequests.length > 0) {
      await reconcileStaleBotStateHandler(recall.recoveryRequests.shift());
    }

    await runQueuedArtifactImports();
    return result;
  };

  describe('batched calendar reconciliation', () => {
    it('saves later preference batches when the middle batch fails', async () => {
      const fixtureCount = 2 * CALENDAR_EVENT_UPDATE_BATCH_SIZE + 1;
      const fixtures = availableCalendarEventFixtures.slice(
        nextCalendarEventFixtureIndex,
        nextCalendarEventFixtureIndex + fixtureCount,
      );
      nextCalendarEventFixtureIndex += fixtureCount;
      expect(fixtures).toHaveLength(fixtureCount);
      expect(
        fixtures.every(({ callRecorderPreference }) =>
          isNull(callRecorderPreference),
        ),
      ).toBe(true);

      const calendarEventIds = fixtures.map(({ id }) => id);
      let preferenceBatchCount = 0;

      interceptCoreApiRequests(async ({ query }, sendRequest) => {
        if (query.includes('updateCalendarEvents(')) {
          preferenceBatchCount += 1;

          if (preferenceBatchCount === 2) {
            return new Response('Preference update failed', { status: 500 });
          }
        }

        return sendRequest();
      });

      try {
        await expect(
          markCalendarEventsRecordingOn(new CoreApiClient(), calendarEventIds),
        ).rejects.toThrow('1 of 3 calendar event preference batches failed');

        const results = await Promise.all(
          getBatches(calendarEventIds, CALENDAR_EVENT_UPDATE_BATCH_SIZE).map(
            (calendarEventIdBatch) =>
              client.query({
                calendarEvents: {
                  __args: {
                    filter: { id: { in: calendarEventIdBatch } },
                    first: calendarEventIdBatch.length,
                  },
                  edges: { node: { id: true, callRecorderPreference: true } },
                },
              }),
          ),
        );
        const failedCalendarEventIds = new Set(
          [...calendarEventIds]
            .sort()
            .slice(
              CALENDAR_EVENT_UPDATE_BATCH_SIZE,
              2 * CALENDAR_EVENT_UPDATE_BATCH_SIZE,
            ),
        );
        const calendarEvents = results.flatMap(
          (result) => result.calendarEvents?.edges ?? [],
        );

        expect(preferenceBatchCount).toBe(3);
        expect(calendarEvents).toHaveLength(fixtureCount);

        for (const { node } of calendarEvents) {
          expect(node.callRecorderPreference).toBe(
            failedCalendarEventIds.has(node.id) ? null : 'AUTO',
          );
        }
      } finally {
        for (const calendarEventIdBatch of getBatches(
          calendarEventIds,
          CALENDAR_EVENT_UPDATE_BATCH_SIZE,
        )) {
          await client.mutation({
            updateCalendarEvents: {
              __args: {
                filter: { id: { in: calendarEventIdBatch } },
                data: { callRecorderPreference: null },
              },
              id: true,
            },
          });
        }
      }
    });

    it.each(['calendarEventId', 'id'])(
      'leaves existing recordings intact without redelivery when the %s lookup fails',
      async (filterField) => {
        const { calendarEventId, callRecordingId, botId } =
          await scheduleRecordingThroughCalendarReconciliation();
        const update = await updateCalendarEventForDelivery(calendarEventId, {
          startsAt: hoursAgo(-12),
          endsAt: hoursAgo(-12 - 1),
        });
        let lookupFailed = false;
        let mutationCount = 0;

        interceptCoreApiRequests(async ({ query, variables }, sendRequest) => {
          if (query.startsWith('mutation')) {
            mutationCount += 1;
          }

          if (
            query.includes('callRecordings(') &&
            JSON.stringify(variables).includes(`"${filterField}":{"in":`)
          ) {
            lookupFailed = true;
            return new Response('Recording lookup failed', { status: 500 });
          }

          return sendRequest();
        });

        await expect(
          deliverCalendarEventUpdates(update),
        ).rejects.not.toMatchObject({
          name: 'RetryableLogicFunctionError',
        });

        expect(lookupFailed).toBe(true);
        expect(mutationCount).toBe(0);
        expect(
          await findCallRecordings({
            calendarEventId: { eq: calendarEventId },
          }),
        ).toHaveLength(1);
        expect(await fetchCallRecording(callRecordingId)).toEqual(
          expect.objectContaining({
            recordingRequestStatus: 'REQUESTED',
            externalBotId: botId,
          }),
        );
        expect(recall.deletedBotIds).toEqual([]);
        expect([...recall.bots.keys()]).toEqual([botId]);
      },
    );

    it('leaves recording blank when its recording is deleted during reconciliation', async () => {
      const { calendarEventId, callRecordingId } =
        await scheduleRecordingThroughCalendarReconciliation();
      const update = await updateCalendarEventForDelivery(calendarEventId, {
        title: 'Renamed before deletion',
        callRecorderPreference: null,
      });
      let recordingDeleted = false;

      interceptCoreApiRequests(async ({ query, variables }, sendRequest) => {
        const response = await sendRequest();

        if (
          !recordingDeleted &&
          query.includes('callRecordings(') &&
          JSON.stringify(variables).includes('"id":{"in":')
        ) {
          recordingDeleted = true;
          await destroyCallRecordings([callRecordingId]);
        }

        return response;
      });

      await deliverCalendarEventUpdates(update);

      expect(recordingDeleted).toBe(true);
      expect(
        await findCallRecordings({ calendarEventId: { eq: calendarEventId } }),
      ).toEqual([]);
      expect(await fetchCallRecorderPreference(calendarEventId)).toBeNull();
    });

    it('keeps a replacement bot when an outdated reschedule receives a Recall 404', async () => {
      const { calendarEventId, callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();
      const update = await updateCalendarEventForDelivery(calendarEventId, {
        endsAt: hoursAgo(-3),
      });
      const replacementBotId = randomUUID();
      let botReplaced = false;

      interceptCoreApiRequests(async ({ query, variables }, sendRequest) => {
        const response = await sendRequest();

        if (
          !botReplaced &&
          query.includes('callRecordings(') &&
          JSON.stringify(variables).includes('"id":{"in":')
        ) {
          botReplaced = true;
          recall.bots.delete(botId);
          recall.seedBot({
            id: replacementBotId,
            metadata,
            statusCode: 'scheduled',
          });
          await client.mutation({
            updateCallRecording: {
              __args: {
                id: callRecordingId,
                data: { externalBotId: replacementBotId },
              },
              id: true,
            },
          });
        }

        return response;
      });

      await deliverCalendarEventUpdates(update);

      expect(botReplaced).toBe(true);
      expect((await fetchCallRecording(callRecordingId)).externalBotId).toBe(
        replacementBotId,
      );
      expect([...recall.bots.keys()]).toEqual([replacementBotId]);
    });

    it('keeps a webhook status change while applying a calendar title change', async () => {
      const { calendarEventId, callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();
      const update = await updateCalendarEventForDelivery(calendarEventId, {
        title: 'Renamed while joining',
      });
      let webhookDelivered = false;

      interceptCoreApiRequests(async ({ query, variables }, sendRequest) => {
        const response = await sendRequest();

        if (
          !webhookDelivered &&
          query.includes('callRecordings(') &&
          JSON.stringify(variables).includes('"id":{"in":')
        ) {
          webhookDelivered = true;
          await deliverRecallWebhook(
            buildBotStatusChangeWebhook({
              botId,
              metadata,
              statusCode: 'joining_call',
            }),
          );
        }

        return response;
      });

      await deliverCalendarEventUpdates(update);

      expect(webhookDelivered).toBe(true);
      expect(await fetchCallRecording(callRecordingId)).toEqual(
        expect.objectContaining({
          title: 'Renamed while joining',
          status: 'JOINING',
        }),
      );
    });

    it('cancels the old recorder once when a meeting moves three weeks into the future', async () => {
      const { calendarEventId, callRecordingId, botId } =
        await scheduleRecordingThroughCalendarReconciliation();
      const update = await updateCalendarEventForDelivery(calendarEventId, {
        startsAt: hoursAgo(-21 * 24),
        endsAt: hoursAgo(-21 * 24 - 1),
      });

      await deliverCalendarEventUpdates(update);

      const recordings = await findCallRecordings({
        calendarEventId: { eq: calendarEventId },
      });
      expect(recordings).toHaveLength(1);
      expect(recordings[0].id).toBe(callRecordingId);
      expect(recordings[0].recordingRequestStatus).toBe('CANCELED');
      expect(recordings[0].externalBotId).toBeFalsy();
      expect(recall.deletedBotIds).toEqual([botId]);
      expect(recall.bots.size).toBe(0);
      expect(await fetchCallRecorderPreference(calendarEventId)).toBe('ON');
    });

    it('cancels the bot of a meeting whose calendar event was destroyed', async () => {
      const { calendarEventId, callRecordingId, botId } =
        await scheduleRecordingThroughCalendarReconciliation();
      const destroyedCalendarEvent = await simulateCalendarEventDestroy({
        calendarEventId,
        callRecordingId,
      });

      await deliverCalendarEventDestroyed(destroyedCalendarEvent);

      const callRecording = await fetchCallRecording(callRecordingId);
      expect(callRecording.recordingRequestStatus).toBe('CANCELED');
      expect(callRecording.externalBotId).toBeFalsy();
      expect(recall.deletedBotIds).toEqual([botId]);
      expect(recall.bots.size).toBe(0);
    });

    it('keeps the replacement recorder when the same reschedule is delivered twice', async () => {
      const { calendarEventId, callRecordingId, botId } =
        await scheduleRecordingThroughCalendarReconciliation();
      const update = await updateCalendarEventForDelivery(calendarEventId, {
        startsAt: hoursAgo(-12),
        endsAt: hoursAgo(-12 - 1),
      });

      await deliverCalendarEventUpdates(update);
      const recordings = await findCallRecordings({
        calendarEventId: { eq: calendarEventId },
      });
      const replacement = recordings.find(({ id }) => id !== callRecordingId);
      if (isUndefined(replacement)) {
        throw new Error('The rescheduled meeting has no replacement recording');
      }

      await deliverCalendarEventUpdates(update);

      expect(
        await findCallRecordings({ calendarEventId: { eq: calendarEventId } }),
      ).toHaveLength(2);
      expect(
        (await fetchCallRecording(callRecordingId)).recordingRequestStatus,
      ).toBe('CANCELED');
      expect(await fetchCallRecording(replacement.id)).toEqual(
        expect.objectContaining({
          recordingRequestStatus: 'REQUESTED',
          externalBotId: replacement.externalBotId,
        }),
      );
      expect(recall.deletedBotIds).toEqual([botId]);
      expect([...recall.bots.keys()]).toEqual([replacement.externalBotId]);
      expect(await fetchCallRecorderPreference(calendarEventId)).toBe('ON');
    });

    it('creates, updates and cancels recordings for different meetings in one batch', async () => {
      const createdCalendarEventId = await createCalendarEvent({
        callRecorderPreference: null,
      });
      const updated = await scheduleRecordingThroughCalendarReconciliation();
      const canceled = await scheduleRecordingThroughCalendarReconciliation();
      const updatedEvent = await updateCalendarEventForDelivery(
        updated.calendarEventId,
        { title: 'Renamed customer sync', callRecorderPreference: null },
      );
      const canceledEvent = await updateCalendarEventForDelivery(
        canceled.calendarEventId,
        { callRecorderPreference: CallRecorderPreference.OFF },
      );

      const createdEvent = await updateCalendarEventForDelivery(
        createdCalendarEventId,
        { title: 'New customer sync' },
      );

      await deliverCalendarEventUpdates(
        createdEvent,
        updatedEvent,
        canceledEvent,
      );

      const createdRecordings = await findCallRecordings({
        calendarEventId: { eq: createdCalendarEventId },
      });
      expect(createdRecordings).toHaveLength(1);
      expect(createdRecordings[0].recordingRequestStatus).toBe('REQUESTED');
      expect(recall.bots.has(createdRecordings[0].externalBotId)).toBe(true);
      expect(await fetchCallRecording(updated.callRecordingId)).toEqual(
        expect.objectContaining({
          title: 'Renamed customer sync',
          recordingRequestStatus: 'REQUESTED',
          externalBotId: updated.botId,
        }),
      );
      const canceledRecording = await fetchCallRecording(
        canceled.callRecordingId,
      );
      expect(canceledRecording.recordingRequestStatus).toBe('CANCELED');
      expect(canceledRecording.externalBotId).toBeFalsy();
      expect(recall.deletedBotIds).toEqual([canceled.botId]);
      expect(await fetchCallRecorderPreference(createdCalendarEventId)).toBe(
        'AUTO',
      );
      expect(await fetchCallRecorderPreference(updated.calendarEventId)).toBe(
        'AUTO',
      );
      expect(await fetchCallRecorderPreference(canceled.calendarEventId)).toBe(
        'OFF',
      );
    });

    it.each([1, 2])(
      'cancels each recorder once when cancellation write %i fails during a move beyond the scheduling horizon',
      async (failedCancellationIndex) => {
        const calendarEventId = await createCalendarEvent();
        const callRecordingIds: string[] = [];
        const botIds = [randomUUID(), randomUUID()];

        for (const botId of botIds) {
          const callRecordingId = await createPendingCallRecording({
            calendarEventId,
            externalBotId: botId,
          });

          callRecordingIds.push(callRecordingId);
          recall.seedBot({
            id: botId,
            metadata: buildBotMetadata(callRecordingId, workspaceId),
            statusCode: 'scheduled',
          });
        }

        const update = await updateCalendarEventForDelivery(calendarEventId, {
          startsAt: hoursAgo(-21 * 24),
          endsAt: hoursAgo(-21 * 24 - 1),
        });
        let cancellationWriteCount = 0;

        interceptCoreApiRequests(async ({ query, variables }, sendRequest) => {
          if (
            query.includes('updateCallRecording(') &&
            JSON.stringify(variables).includes(
              '"recordingRequestStatus":"CANCELED"',
            )
          ) {
            cancellationWriteCount += 1;

            if (cancellationWriteCount === failedCancellationIndex) {
              return new Response('Cancellation write failed', { status: 500 });
            }
          }

          return sendRequest();
        });

        const result = await deliverCalendarEventUpdates(update);

        expect(result).toEqual(
          expect.objectContaining({
            reconciliationResults: [
              expect.objectContaining({ action: 'FAILED' }),
              expect.objectContaining({ action: 'CANCELED' }),
            ],
          }),
        );
        expect(cancellationWriteCount).toBe(3);
        expect(recall.deletedBotIds.sort()).toEqual([...botIds].sort());

        for (const callRecordingId of callRecordingIds) {
          const callRecording = await fetchCallRecording(callRecordingId);

          expect(callRecording.recordingRequestStatus).toBe('CANCELED');
          expect(callRecording.externalBotId).toBeFalsy();
        }
      },
    );
  });

  describe('scheduling from calendar changes', () => {
    it('creates a recording and schedules a Recall bot for a meeting with recording enabled', async () => {
      const { callRecordingId, botId } =
        await scheduleRecordingThroughCalendarReconciliation();

      const callRecording = await fetchCallRecording(callRecordingId);

      expect(callRecording.status).toBe('SCHEDULED');
      expect(callRecording.recordingRequestStatus).toBe('REQUESTED');
      expect(callRecording.botScheduleAttemptedAt).toBeTruthy();
      expect(callRecording.botScheduleIdempotencyKey).toBeTruthy();
      expect(recall.bots.get(botId)?.metadata).toEqual(
        buildBotMetadata(callRecordingId, workspaceId),
      );
      expect(recall.creditCheckRequests).toEqual([
        { callRecordingId, bookedJoinAt: expect.any(String) },
      ]);
    });

    it('creates nothing for a meeting without a conference link', async () => {
      const calendarEventId = await createCalendarEvent({
        conferenceLink: { primaryLinkUrl: '' },
      });

      await reconcileCallRecorderForCalendarEventIds({
        client,
        calendarEventIds: [calendarEventId],
      });

      expect(
        await findCallRecordings({
          calendarEventId: { in: [calendarEventId] },
        }),
      ).toEqual([]);
    });

    it('does not ask the queue to redeliver a batch when the recording On echo lookup fails', async () => {
      const calendarEventId = await createCalendarEvent();

      recall.failCallRecordingReads = true;

      await expect(
        deliverCalendarEventUpdates({
          calendarEventId,
          updatedFields: ['callRecorderPreference'],
          before: { callRecorderPreference: null },
          after: { callRecorderPreference: 'ON' },
        }),
      ).rejects.not.toMatchObject({ name: 'RetryableLogicFunctionError' });
      expect(
        await findCallRecordings({
          calendarEventId: { in: [calendarEventId] },
        }),
      ).toEqual([]);
    });

    it('retries a Core API read that failed with a 503 and finishes the batch', async () => {
      const calendarEventId = await createCalendarEvent();
      const unavailableResponses: Response[] = [];
      const fetchBeforeOutage = globalThis.fetch;

      vi.stubGlobal(
        'fetch',
        (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
          if (
            unavailableResponses.length === 0 &&
            String(input) === `${process.env.TWENTY_API_URL}/graphql` &&
            String(init?.body ?? '').includes('callRecordings(')
          ) {
            const unavailableResponse = new Response('Service Unavailable', {
              status: 503,
            });

            unavailableResponses.push(unavailableResponse);

            return Promise.resolve(unavailableResponse);
          }

          return fetchBeforeOutage(input, init);
        },
      );

      await deliverCalendarEventUpdates({
        calendarEventId,
        updatedFields: ['title'],
        before: { title: 'Customer Sync' },
        after: { title: 'Customer Sync (renamed)' },
      });

      const [callRecording] = await findCallRecordings({
        calendarEventId: { eq: calendarEventId },
      });

      expect(unavailableResponses).toHaveLength(1);
      expect(callRecording.recordingRequestStatus).toBe('REQUESTED');
      expect(recall.bots.has(callRecording.externalBotId)).toBe(true);
    });

    it('sends a Core API write once when it fails with a 503', async () => {
      const { calendarEventId } =
        await scheduleRecordingThroughCalendarReconciliation();
      const unavailableWriteBodies: string[] = [];
      const fetchBeforeOutage = globalThis.fetch;

      await client.mutation({
        updateCalendarEvent: {
          __args: {
            id: calendarEventId,
            data: { title: 'Customer Sync (renamed)' },
          },
          id: true,
        },
      });

      vi.stubGlobal(
        'fetch',
        (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
          const body = String(init?.body ?? '');

          if (
            String(input) === `${process.env.TWENTY_API_URL}/graphql` &&
            body.includes('updateCallRecording(')
          ) {
            unavailableWriteBodies.push(body);

            return Promise.resolve(
              new Response('Service Unavailable', { status: 503 }),
            );
          }

          return fetchBeforeOutage(input, init);
        },
      );

      const result = await deliverCalendarEventUpdates({
        calendarEventId,
        updatedFields: ['title'],
        before: { title: 'Customer Sync' },
        after: { title: 'Customer Sync (renamed)' },
      });

      expect(unavailableWriteBodies).toHaveLength(1);
      expect(result).toEqual(
        expect.objectContaining({
          reconciliationResults: [
            expect.objectContaining({ action: 'FAILED' }),
          ],
        }),
      );
    });
  });

  describe('credit gate', { timeout: REAL_QUEUE_TIMEOUT_MS }, () => {
    it('cancels the scheduled bot before it joins when the workspace cannot spend credits', async () => {
      const { callRecordingId, botId } =
        await scheduleRecordingThroughCalendarReconciliation();
      recall.creditAvailability = {
        hasAvailableCredits: false,
        reason: 'no-credits',
      };

      const result = await handlePreJoinCreditCheckJob(
        recall.creditCheckRequests[0],
      );
      const callRecording = await fetchCallRecording(callRecordingId);

      expect(result).toEqual({
        status: 'blocked',
        failureReason: 'workspace_out_of_credits',
      });
      expect(recall.deletedBotIds).toEqual([botId]);
      expect(callRecording.status).toBe('NOT_RECORDED');
      expect(callRecording.callRecorderFailureReason).toBe(
        'workspace_out_of_credits',
      );
      expect(callRecording.externalBotId).toBeFalsy();
      expect(callRecording.botScheduleIdempotencyKey).toBeFalsy();
    });

    it('keeps the bot and sends it only the current settings when the workspace can spend credits', async () => {
      const { callRecordingId, botId } =
        await scheduleRecordingThroughCalendarReconciliation();
      recall.creditAvailability = { hasAvailableCredits: true };

      const result = await handlePreJoinCreditCheckJob(
        recall.creditCheckRequests[0],
      );
      const callRecording = await fetchCallRecording(callRecordingId);

      expect(result).toEqual({ status: 'allowed' });
      expect(recall.deletedBotIds).toEqual([]);
      expect(callRecording.status).toBe('SCHEDULED');
      expect(callRecording.externalBotId).toBe(botId);
      expect(recall.botUpdateRequests).toHaveLength(1);
      const [{ botId: updatedBotId, body }] = recall.botUpdateRequests;
      expect(updatedBotId).toBe(botId);
      expect(Object.keys(body).sort()).toEqual([
        'automatic_leave',
        'automatic_video_output',
        'bot_name',
        'chat',
        'recording_config',
      ]);
      expect(body.chat).toEqual({
        on_bot_join: { send_to: 'everyone', message: expect.any(String) },
      });
      expect(body.automatic_video_output).toBeNull();
    });

    it('clears the recording notice on the bot once the notice is turned off', async () => {
      await scheduleRecordingThroughCalendarReconciliation();
      recall.creditAvailability = { hasAvailableCredits: true };
      vi.stubEnv(CALL_RECORDER_RECORDING_NOTICE_ENABLED_ENV_VAR_NAME, 'false');

      const result = await handlePreJoinCreditCheckJob(
        recall.creditCheckRequests[0],
      );

      expect(result).toEqual({ status: 'allowed' });
      expect(recall.botUpdateRequests).toHaveLength(1);
      expect(recall.botUpdateRequests[0].body.chat).toBeNull();
    });

    it('sends no settings update once the join early setting changed after the bot was booked', async () => {
      const { callRecordingId, botId } =
        await scheduleRecordingThroughCalendarReconciliation();
      recall.creditAvailability = { hasAvailableCredits: true };
      vi.stubEnv(CALL_RECORDER_JOIN_EARLY_MINUTES_ENV_VAR_NAME, '5');

      const result = await handlePreJoinCreditCheckJob(
        recall.creditCheckRequests[0],
      );
      const callRecording = await fetchCallRecording(callRecordingId);

      expect(result).toEqual({ status: 'allowed' });
      expect(recall.botUpdateRequests).toEqual([]);
      expect(recall.deletedBotIds).toEqual([]);
      expect(callRecording.status).toBe('SCHEDULED');
      expect(callRecording.externalBotId).toBe(botId);
    });

    it('still allows the recording and keeps the bot when the settings update fails', async () => {
      const { callRecordingId, botId } =
        await scheduleRecordingThroughCalendarReconciliation();
      recall.creditAvailability = { hasAvailableCredits: true };
      recall.failBotUpdates = true;

      const result = await handlePreJoinCreditCheckJob(
        recall.creditCheckRequests[0],
      );
      const callRecording = await fetchCallRecording(callRecordingId);

      expect(result).toEqual({ status: 'allowed' });
      expect(recall.deletedBotIds).toEqual([]);
      expect(recall.bots.has(botId)).toBe(true);
      expect(callRecording.status).toBe('SCHEDULED');
      expect(callRecording.externalBotId).toBe(botId);
    });

    it('runs the queued check through the real worker and leaves a funded bot alone', async ({
      skip,
    }) => {
      const { findManyLogicFunctions } = await new MetadataApiClient().query({
        findManyLogicFunctions: { name: true },
      });

      if (
        !findManyLogicFunctions.some(
          ({ name }) => name === 'check-credits-before-recall-bot-join',
        )
      ) {
        skip('the installed call recorder predates the credit check');
      }

      const { callRecordingId, botId } =
        await scheduleRecordingThroughCalendarReconciliation();

      // The worker runs this job, so the enqueue and the job reads must reach the real server.
      vi.unstubAllGlobals();
      vi.stubEnv('TWENTY_APP_ACCESS_TOKEN', applicationAccessToken);
      await waitForQueuedTriggerRunsToDrain();

      const joinAt = new Date(
        Date.now() + PRE_JOIN_CREDIT_CHECK_LEAD_MINUTES * 60 * 1000,
      ).toISOString();
      const jobId = `credit-check.${callRecordingId}.${botId}.${new Date(joinAt).getTime()}.${new Date(joinAt).getTime() - PRE_JOIN_CREDIT_CHECK_LEAD_MINUTES * 60 * 1000}`;

      await enqueuePreJoinCreditCheck({
        callRecordingId,
        externalBotId: botId,
        joinAt,
        bookedJoinAt: undefined,
      });

      await expect
        .poll(() => getJobs([jobId]), { timeout: 30_000, interval: 500 })
        .toMatchObject([{ jobId, state: 'COMPLETED' }]);

      const callRecording = await fetchCallRecording(callRecordingId);

      expect(callRecording.status).toBe('SCHEDULED');
      expect(callRecording.externalBotId).toBe(botId);
    });

    it('creates no bot for a meeting about to start when the workspace cannot spend credits', async () => {
      recall.creditAvailability = {
        hasAvailableCredits: false,
        reason: 'no-subscription',
      };
      const calendarEventId = await createCalendarEvent({
        startsAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
      });

      const [reconciliation] = await reconcileCallRecorderForCalendarEventIds({
        client,
        calendarEventIds: [calendarEventId],
      });
      const [callRecording] = await findCallRecordings({
        calendarEventId: { in: [calendarEventId] },
      });

      expect(reconciliation.action).toBe('CREATED');
      expect(callRecording.status).toBe('NOT_RECORDED');
      expect(callRecording.callRecorderFailureReason).toBe(
        'workspace_without_subscription',
      );
      expect(callRecording.externalBotId).toBeFalsy();
      expect(recall.bots.size).toBe(0);
      expect(recall.creditCheckRequests).toEqual([]);
    });

    it('reconciles a user On change on a meeting whose bot the credit gate blocked', async () => {
      recall.creditAvailability = {
        hasAvailableCredits: false,
        reason: 'no-subscription',
      };
      const calendarEventId = await createCalendarEvent({
        startsAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
      });

      await reconcileCallRecorderForCalendarEventIds({
        client,
        calendarEventIds: [calendarEventId],
      });

      recall.creditAvailability = { hasAvailableCredits: true };

      const result = await deliverCalendarEventUpdates({
        calendarEventId,
        updatedFields: ['callRecorderPreference', 'updatedBy'],
        before: { callRecorderPreference: null },
        after: { callRecorderPreference: 'ON' },
      });
      const [callRecording] = await findCallRecordings({
        calendarEventId: { in: [calendarEventId] },
      });

      expect(result).toEqual(expect.objectContaining({ reconciled: true }));
      expect(callRecording.status).toBe('SCHEDULED');
      expect(callRecording.callRecorderFailureReason).toBeFalsy();
    });
  });

  describe('Recall webhook lifecycle', () => {
    it('moves the recording through joining, recording, and processing', async () => {
      const { callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();

      await deliverRecallWebhook(
        buildBotStatusChangeWebhook({
          botId,
          metadata,
          statusCode: 'joining_call',
        }),
      );
      expect((await fetchCallRecording(callRecordingId)).status).toBe(
        'JOINING',
      );

      const recordingStartedAt = new Date().toISOString();

      await deliverRecallWebhook(
        buildBotStatusChangeWebhook({
          botId,
          metadata,
          statusCode: 'in_call_recording',
          statusTimestamp: recordingStartedAt,
        }),
      );
      const recordingCallRecording = await fetchCallRecording(callRecordingId);

      expect(recordingCallRecording.status).toBe('RECORDING');
      expect(recordingCallRecording.startedAt).toBeTruthy();

      const recordingEndedAt = new Date().toISOString();

      await deliverRecallWebhook(
        buildRecordingDoneWebhook({
          botId,
          metadata,
          startedAt: recordingStartedAt,
          completedAt: recordingEndedAt,
        }),
      );
      const processedCallRecording = await fetchCallRecording(callRecordingId);

      expect(processedCallRecording.status).toBe('PROCESSING');
      expect(processedCallRecording.externalRecordingId).toBe(
        'recall-recording-1',
      );
      expect(processedCallRecording.endedAt).toBeTruthy();
      expect(recall.artifactImportRequests).toHaveLength(3);
    });

    it('queues another artifact import when the transcript finishes later', async () => {
      const { callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();

      await deliverRecallWebhook(
        buildRecordingDoneWebhook({
          botId,
          metadata,
          startedAt: new Date().toISOString(),
          completedAt: new Date().toISOString(),
        }),
      );
      await deliverRecallWebhook(
        buildTranscriptDoneWebhook({ botId, metadata }),
      );

      expect(recall.artifactImportRequests).toHaveLength(4);
      expect(recall.artifactImportRequests[3]).toMatchObject({
        callRecordingId,
      });
    });

    it('completes a recording whose transcript came back empty', async () => {
      const { callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();

      await deliverRecallWebhook(
        buildRecordingDoneWebhook({
          botId,
          metadata,
          startedAt: hoursAgo(1),
          completedAt: new Date().toISOString(),
        }),
      );
      await runQueuedArtifactImports();

      expect((await fetchCallRecording(callRecordingId)).status).toBe(
        'PROCESSING',
      );

      recall.completeTranscripts([]);

      await deliverRecallWebhook(
        buildTranscriptDoneWebhook({ botId, metadata }),
      );
      await runQueuedArtifactImports();

      const callRecording = await fetchCallRecording(callRecordingId);

      expect(callRecording.status).toBe('COMPLETED');
      expect(callRecording.transcript).toEqual({
        recallTranscriptId: 'recall-transcript-1',
        status: 'EMPTY',
      });
    });

    it('completes a recording without a transcript when Recall rejects the transcript request', async () => {
      const { callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();

      recall.transcriptRequestFailureStatus = 400;

      await deliverRecallWebhook(
        buildRecordingDoneWebhook({
          botId,
          metadata,
          startedAt: hoursAgo(1),
          completedAt: new Date().toISOString(),
        }),
      );
      await runQueuedArtifactImports();

      const callRecording = await fetchCallRecording(callRecordingId);

      expect(callRecording.status).toBe('COMPLETED');
      expect(callRecording.transcript).toEqual({
        recallTranscriptId: null,
        status: 'EMPTY',
        subCode: 'transcript_request_rejected:400',
      });
    });

    it('keeps a recording processing when the Recall account rejects the transcript request', async () => {
      const { callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();

      recall.transcriptRequestFailureStatus = 402;

      await deliverRecallWebhook(
        buildRecordingDoneWebhook({
          botId,
          metadata,
          startedAt: hoursAgo(1),
          completedAt: new Date().toISOString(),
        }),
      );
      await runQueuedArtifactImports();

      const callRecording = await fetchCallRecording(callRecordingId);

      expect(callRecording.status).toBe('PROCESSING');
      expect(callRecording.transcript).toBeNull();
    });

    it('keeps a recording processing while the transcript request fails temporarily', async () => {
      const { callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();

      recall.transcriptRequestFailureStatus = 503;

      await deliverRecallWebhook(
        buildRecordingDoneWebhook({
          botId,
          metadata,
          startedAt: hoursAgo(1),
          completedAt: new Date().toISOString(),
        }),
      );

      await expect(runQueuedArtifactImports()).rejects.toMatchObject({
        name: 'RetryableLogicFunctionError',
      });

      const callRecording = await fetchCallRecording(callRecordingId);

      expect(callRecording.status).toBe('PROCESSING');
      expect(callRecording.transcript).toBeNull();
    });

    it('never moves the status backwards on late webhook deliveries', async () => {
      const { callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();

      await deliverRecallWebhook(
        buildRecordingDoneWebhook({
          botId,
          metadata,
          startedAt: new Date().toISOString(),
          completedAt: new Date().toISOString(),
        }),
      );

      const lateJoiningResult = await deliverRecallWebhook(
        buildBotStatusChangeWebhook({
          botId,
          metadata,
          statusCode: 'joining_call',
        }),
      );

      expect(lateJoiningResult.status).toBe('skipped');
      expect((await fetchCallRecording(callRecordingId)).status).toBe(
        'PROCESSING',
      );
    });

    it('marks the recording failed when the bot dies fatally', async () => {
      const { callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();

      await deliverRecallWebhook(
        buildBotStatusChangeWebhook({ botId, metadata, statusCode: 'fatal' }),
      );

      const callRecording = await fetchCallRecording(callRecordingId);

      expect(callRecording.status).toBe('FAILED');
      expect(callRecording.callRecorderFailureReason).toBe('fatal');
    });

    it('marks the recording NOT_RECORDED when nobody joined the meeting', async () => {
      const { callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();

      await deliverRecallWebhook(
        buildBotStatusChangeWebhook({
          botId,
          metadata,
          statusCode: 'call_ended',
          statusSubCode: 'timeout_exceeded_noone_joined',
        }),
      );

      const callRecording = await fetchCallRecording(callRecordingId);

      expect(callRecording.status).toBe('NOT_RECORDED');
      expect(callRecording.callRecorderFailureReason).toBe(
        'timeout_exceeded_noone_joined',
      );

      const lateDoneResult = await deliverRecallWebhook(
        buildBotStatusChangeWebhook({
          botId,
          metadata,
          statusCode: 'done',
        }),
      );

      expect(lateDoneResult.status).toBe('skipped');
      expect((await fetchCallRecording(callRecordingId)).status).toBe(
        'NOT_RECORDED',
      );
    });

    it('ignores webhooks that match no known recording', async () => {
      const { callRecordingId } =
        await scheduleRecordingThroughCalendarReconciliation();

      const result = await deliverRecallWebhook(
        buildBotStatusChangeWebhook({
          botId: 'recall-bot-from-another-app',
          metadata: buildBotMetadata(randomUUID(), workspaceId),
          statusCode: 'joining_call',
        }),
      );

      expect(result.status).toBe('skipped');
      expect((await fetchCallRecording(callRecordingId)).status).toBe(
        'SCHEDULED',
      );
    });
  });

  describe('cancellation', () => {
    const cancelThroughCalendar = async (calendarEventId: string) => {
      await client.mutation({
        updateCalendarEvent: {
          __args: { id: calendarEventId, data: { isCanceled: true } },
          id: true,
        },
      });
      return reconcileCallRecorderForCalendarEventIds({
        client,
        calendarEventIds: [calendarEventId],
      });
    };

    it('cancels the request and deletes the Recall bot', async () => {
      const { callRecordingId, botId } =
        await scheduleRecordingThroughCalendarReconciliation();

      await cancelCallRecordingRequest({
        client,
        callRecording: { id: callRecordingId, externalBotId: botId },
      });

      const callRecording = await fetchCallRecording(callRecordingId);

      expect(callRecording.recordingRequestStatus).toBe('CANCELED');
      // The API stores a cleared TEXT field as an empty string.
      expect(callRecording.externalBotId).toBeFalsy();
      expect(recall.deletedBotIds).toEqual([botId]);
    });

    it('persists cancellation and deletes the bot even when follow-up enqueueing fails', async () => {
      const { calendarEventId, callRecordingId, botId } =
        await scheduleRecordingThroughCalendarReconciliation();
      recall.failFollowUpEnqueue = true;

      await expect(cancelThroughCalendar(calendarEventId)).rejects.toThrow();

      const callRecording = await fetchCallRecording(callRecordingId);
      expect(callRecording.recordingRequestStatus).toBe('CANCELED');
      expect(callRecording.externalBotId).toBeFalsy();
      expect(recall.deletedBotIds).toContain(botId);
      expect(await fetchCallRecorderPreference(calendarEventId)).toBe('ON');
    });

    it('cancels a meeting in a mixed batch before active follow-up enqueueing fails', async () => {
      const { calendarEventId, callRecordingId, botId } =
        await scheduleRecordingThroughCalendarReconciliation();
      await client.mutation({
        updateCalendarEvent: {
          __args: { id: calendarEventId, data: { isCanceled: true } },
          id: true,
        },
      });
      const activeCalendarEventId = await createCalendarEvent({
        conferenceLink: {
          primaryLinkUrl: 'https://meet.google.com/another-meeting',
        },
      });
      recall.failFollowUpEnqueue = true;

      await expect(
        reconcileCallRecorderForCalendarEventIds({
          client,
          calendarEventIds: [calendarEventId, activeCalendarEventId],
        }),
      ).rejects.toThrow();

      expect(
        (await fetchCallRecording(callRecordingId)).recordingRequestStatus,
      ).toBe('CANCELED');
      expect(recall.deletedBotIds).toContain(botId);
    });

    it('cancels the bot in the follow-up when the inline Recall cancellation failed', async () => {
      const { calendarEventId, callRecordingId, botId } =
        await scheduleRecordingThroughCalendarReconciliation();

      recall.failNextDelete = true;
      await cancelThroughCalendar(calendarEventId);

      expect((await fetchCallRecording(callRecordingId)).externalBotId).toBe(
        botId,
      );

      await runArmedFollowUps();

      expect(
        (await fetchCallRecording(callRecordingId)).externalBotId,
      ).toBeFalsy();
      expect(recall.deletedBotIds).toContain(botId);
    });

    it('cancels a bot whose booking reached Recall without its id being saved', async () => {
      const calendarEventId = await createCalendarEvent();
      const callRecordingId = await createPendingCallRecording({
        calendarEventId,
        botScheduleAttemptedAt: new Date().toISOString(),
      });

      recall.seedBot({
        id: 'recall-bot-booked-during-cancellation',
        metadata: buildBotMetadata(callRecordingId, workspaceId),
      });

      await cancelThroughCalendar(calendarEventId);
      await runArmedFollowUps();

      expect(recall.deletedBotIds).toEqual([
        'recall-bot-booked-during-cancellation',
      ]);
      expect(
        (await fetchCallRecording(callRecordingId)).externalBotId,
      ).toBeFalsy();
    });
  });

  describe('artifact import queue', () => {
    beforeEach(async () => {
      vi.unstubAllGlobals();
      vi.stubEnv('TWENTY_APP_ACCESS_TOKEN', applicationAccessToken);
      await waitForQueuedTriggerRunsToDrain();
    }, REAL_QUEUE_TIMEOUT_MS);

    const waitForCompletedJob = async (jobId: string) => {
      await expect
        .poll(() => getJobs([jobId]), { timeout: 30_000, interval: 500 })
        .toMatchObject([{ jobId, state: 'COMPLETED' }]);

      return getJobs([jobId]);
    };

    it.each([
      { scope: 'transcript', trigger: 'transcript-ready', suffix: 'ready' },
      { scope: 'video', trigger: 'recovery', suffix: 'recovery-2026-06-10' },
      { scope: 'audio', trigger: 'expired', suffix: 'expired' },
    ] as const)(
      'deduplicates $scope imports and allows a later $trigger job',
      async ({ scope, trigger, suffix }) => {
        // A missing recording lets the real worker finish without contacting Recall.
        const callRecordingId = randomUUID();
        const request = {
          callRecordingIds: [callRecordingId],
          scopes: [scope],
          requestedAt: '2026-06-10T03:30:00.000Z',
        };
        const jobId = `call-recorder-${callRecordingId}-${scope}`;

        await enqueueCallRecordingArtifactsImport(request);
        const originalJob = await waitForCompletedJob(jobId);
        await enqueueCallRecordingArtifactsImport(request);
        expect(await getJobs([jobId])).toEqual(originalJob);

        await enqueueCallRecordingArtifactsImport({ ...request, trigger });
        const laterJobId = `${jobId}-${suffix}`;
        const laterJob = await waitForCompletedJob(laterJobId);
        await enqueueCallRecordingArtifactsImport({ ...request, trigger });
        expect(await getJobs([laterJobId])).toEqual(laterJob);
      },
    );

    it.each([
      { scope: 'video', attemptsMade: 1 },
      { scope: 'audio', attemptsMade: 3 },
    ] as const)(
      'stops failed $scope executions after $attemptsMade attempts',
      async ({ scope, attemptsMade }) => {
        // Invalid UUID input makes the real database read fail before any Recall request.
        const callRecordingId = `invalid-${randomUUID()}`;
        const jobId = `call-recorder-${callRecordingId}-${scope}`;

        await enqueueCallRecordingArtifactsImport({
          callRecordingIds: [callRecordingId],
          scopes: [scope],
        });

        // The worker completes the job when the application's retry budget is exhausted.
        await expect
          .poll(() => getJobs([jobId]), { timeout: 30_000, interval: 500 })
          .toMatchObject([{ jobId, state: 'COMPLETED', attemptsMade }]);
      },
    );
  });

  describe('settling recordings whose Recall media expired', () => {
    const recordingStartedAt = () => hoursAgo(1);

    const deliverRecordingDone = async ({
      botId,
      metadata,
    }: {
      botId: string;
      metadata: Record<string, string>;
    }): Promise<{ startedAt: string; completedAt: string }> => {
      const startedAt = recordingStartedAt();
      const completedAt = new Date().toISOString();

      await deliverRecallWebhook(
        buildRecordingDoneWebhook({ botId, metadata, startedAt, completedAt }),
      );

      return { startedAt, completedAt };
    };

    const expireMediaAndAgeMeeting = async ({
      calendarEventId,
      botId,
      startedAt,
      completedAt,
    }: {
      calendarEventId: string;
      botId: string;
      startedAt: string;
      completedAt: string;
    }) => {
      recall.expireBotMedia({
        botId,
        recordingStartedAt: startedAt,
        recordingEndedAt: completedAt,
      });
      await moveMeetingIntoPast(calendarEventId);
    };

    const expectFailedWithExpiredArtifacts = (
      callRecording: Awaited<ReturnType<typeof fetchCallRecording>>,
    ) => {
      expect(callRecording.status).toBe('FAILED');
      expect(callRecording.callRecorderFailureReason.split(',').sort()).toEqual(
        ['audio_import_expired', 'video_import_expired'],
      );
      expect(callRecording.transcript).toEqual({
        recallTranscriptId: null,
        status: 'EMPTY',
        subCode: 'transcript_expired',
      });
    };

    it('preserves independent failure outcomes when audio and video save concurrently', async () => {
      const { callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();
      await deliverRecordingDone({ botId, metadata });

      await Promise.all(
        ['audio_file_too_large', 'video_import_failed'].map(
          (callRecorderFailureReason) =>
            saveCallRecordingImportProgress(client, {
              callRecordingId,
              externalBotId: botId,
              data: { callRecorderFailureReason },
            }),
        ),
      );

      await saveCallRecordingImportProgress(client, {
        callRecordingId,
        externalBotId: botId,
        data: { video: [{ fileId: randomUUID(), label: 'late-video.mp4' }] },
      });

      expect(
        (await fetchCallRecording(callRecordingId)).callRecorderFailureReason
          .split(',')
          .sort(),
      ).toEqual(['audio_file_too_large', 'video_import_failed']);
      expect((await fetchCallRecording(callRecordingId)).video ?? []).toEqual(
        [],
      );
    });

    it('replaces a pending transcript and ignores late pending or failed results', async () => {
      const { callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();
      await deliverRecordingDone({ botId, metadata });
      const pending = { status: 'PENDING', recallTranscriptId: 'transcript-1' };
      const transcript = { utterances: [{ text: 'Ready transcript' }] };
      for (const data of [
        { transcript: pending },
        { transcript },
        { transcript: pending },
        {
          transcript: { status: 'FAILED' },
          callRecorderFailureReason: 'transcript_failed',
        },
      ]) {
        await saveCallRecordingImportProgress(client, {
          callRecordingId,
          externalBotId: botId,
          data,
        });
      }

      const callRecording = await fetchCallRecording(callRecordingId);
      expect(callRecording.transcript).toEqual(transcript);
      expect(callRecording.callRecorderFailureReason).toBeFalsy();
    });

    it.each([
      { status: 'COMPLETED' },
      { externalBotId: 'replacement-bot' },
    ] as const)(
      'ignores late import progress after the recording changes: %j',
      async (data) => {
        const { callRecordingId, botId, metadata } =
          await scheduleRecordingThroughCalendarReconciliation();
        await deliverRecordingDone({ botId, metadata });
        await client.mutation({
          updateCallRecording: {
            __args: { id: callRecordingId, data },
            id: true,
          },
        });

        await saveCallRecordingImportProgress(client, {
          callRecordingId,
          externalBotId: botId,
          data: { transcript: { status: 'FAILED' } },
        });

        expect(
          (await fetchCallRecording(callRecordingId)).transcript,
        ).toBeNull();
      },
    );

    it('fails a processing recording whose media expired before any artifact was imported', async () => {
      const { calendarEventId, callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();
      const { startedAt, completedAt } = await deliverRecordingDone({
        botId,
        metadata,
      });

      await expireMediaAndAgeMeeting({
        calendarEventId,
        botId,
        startedAt,
        completedAt,
      });

      const cronResult = await runStaleStateCron();

      expect(cronResult.enqueuedCallRecordingIds).toEqual([callRecordingId]);

      const callRecording = await fetchCallRecording(callRecordingId);

      expectFailedWithExpiredArtifacts(callRecording);
    });

    it.each(
      (['audio', 'video'] as const).flatMap((scope) =>
        (['recovery', 'expired'] as const).flatMap((trigger) =>
          ['', '-expired', '-recovery-2026-06-10', '-recovery-2026-06-09'].map(
            (suffix) => ({ scope, trigger, suffix }),
          ),
        ),
      ),
    )(
      'leaves the active $scope$suffix import to the queue on $trigger while settling the other expired artifacts',
      async ({ scope, trigger, suffix }) => {
        const { calendarEventId, callRecordingId, botId, metadata } =
          await scheduleRecordingThroughCalendarReconciliation();
        const { startedAt, completedAt } = await deliverRecordingDone({
          botId,
          metadata,
        });

        await expireMediaAndAgeMeeting({
          calendarEventId,
          botId,
          startedAt,
          completedAt,
        });
        recall.artifactImportRequests = [];
        recall.activeArtifactJobIds.add(
          `call-recorder-${callRecordingId}-${scope}${suffix}`,
        );

        await enqueueCallRecordingArtifactsImport({
          callRecordingIds: [callRecordingId],
          scopes: ['transcript', 'audio', 'video'],
          trigger,
          requestedAt: '2026-06-10T00:05:00.000Z',
        });
        await runQueuedArtifactImports();

        const callRecording = await fetchCallRecording(callRecordingId);

        expect(callRecording.status).toBe('PROCESSING');
        expect(callRecording.callRecorderFailureReason).toBe(
          `${scope === 'audio' ? 'video' : 'audio'}_import_expired`,
        );
        expect(callRecording.transcript).toMatchObject({ status: 'EMPTY' });
      },
    );

    it('completes a processing recording with imported media once Recall expires the rest', async () => {
      const { calendarEventId, callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();
      const { startedAt, completedAt } = await deliverRecordingDone({
        botId,
        metadata,
      });

      await runQueuedArtifactImports();
      const imported = await fetchCallRecording(callRecordingId);
      await saveCallRecordingImportProgress(client, {
        callRecordingId,
        externalBotId: botId,
        data: {
          video: [{ fileId: randomUUID(), label: 'late-video.mp4' }],
          callRecorderFailureReason: 'video_import_failed',
        },
      });
      await expireMediaAndAgeMeeting({
        calendarEventId,
        botId,
        startedAt,
        completedAt,
      });

      const cronResult = await runStaleStateCron();

      expect(cronResult.enqueuedCallRecordingIds).toEqual([callRecordingId]);

      const callRecording = await fetchCallRecording(callRecordingId);

      expect(callRecording.status).toBe('COMPLETED');
      expect(callRecording.video).toMatchObject([
        { fileId: imported.video[0].fileId },
      ]);
      expect(callRecording.callRecorderFailureReason).toBeFalsy();
      expect(callRecording.transcript).toEqual({
        recallTranscriptId: 'recall-transcript-1',
        status: 'EMPTY',
        subCode: 'transcript_expired',
      });
    });

    it('keeps audio and never retries a saved video failure, including during repair', async () => {
      const { calendarEventId, callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();

      recall.failVideoDownload = true;

      const { startedAt, completedAt } = await deliverRecordingDone({
        botId,
        metadata,
      });

      await runQueuedArtifactImports();
      recall.failVideoDownload = false;
      await runStaleStateCron();

      const repaired = await fetchCallRecording(callRecordingId);
      expect(repaired.audio).toHaveLength(1);
      expect(repaired.video ?? []).toHaveLength(0);
      expect(repaired.callRecorderFailureReason).toBe('video_import_failed');

      await expireMediaAndAgeMeeting({
        calendarEventId,
        botId,
        startedAt,
        completedAt,
      });

      await runStaleStateCron();

      const callRecording = await fetchCallRecording(callRecordingId);

      expect(callRecording.status).toBe('COMPLETED');
      expect(callRecording.callRecorderFailureReason).toBe(
        'video_import_failed',
      );
      expect(callRecording.transcript).toMatchObject({ status: 'EMPTY' });
    });

    it('saves and settles a video timeout even after its work signal has aborted', async () => {
      const { callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();
      await deliverRecordingDone({ botId, metadata });
      await saveCallRecordingImportProgress(client, {
        callRecordingId,
        externalBotId: botId,
        data: { transcript: { status: 'EMPTY', recallTranscriptId: null } },
      });

      const controller = new AbortController();
      const originalTimeout = AbortSignal.timeout.bind(AbortSignal);
      const timeout = vi
        .spyOn(AbortSignal, 'timeout')
        .mockImplementation((milliseconds) =>
          milliseconds === 14 * 60 * 1000
            ? controller.signal
            : originalTimeout(milliseconds),
        );
      const originalFetch = globalThis.fetch;
      vi.stubGlobal(
        'fetch',
        (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
          if (String(input).endsWith('/media/video.mp4')) {
            controller.abort(
              new DOMException('Video deadline elapsed', 'TimeoutError'),
            );
            return Promise.reject(controller.signal.reason);
          }

          return originalFetch(input, init);
        },
      );

      try {
        await runQueuedArtifactImports();
      } finally {
        timeout.mockRestore();
      }

      const callRecording = await fetchCallRecording(callRecordingId);
      expect(callRecording.status).toBe('COMPLETED');
      expect(callRecording.audio).toHaveLength(1);
      expect(callRecording.callRecorderFailureReason).toBe(
        'video_import_failed',
      );
    });

    it('fails a recording whose media was too large to store and whose transcript never arrived', async () => {
      const { calendarEventId, callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();

      recall.mediaContentLengthBytes = 600 * 1024 * 1024;

      const { startedAt, completedAt } = await deliverRecordingDone({
        botId,
        metadata,
      });

      await runQueuedArtifactImports();

      expect(
        (await fetchCallRecording(callRecordingId)).callRecorderFailureReason,
      ).toBe('audio_file_too_large,video_file_too_large');

      await expireMediaAndAgeMeeting({
        calendarEventId,
        botId,
        startedAt,
        completedAt,
      });

      await runStaleStateCron();

      const callRecording = await fetchCallRecording(callRecordingId);

      expect(callRecording.status).toBe('FAILED');
      expect(callRecording.callRecorderFailureReason).toBe(
        'audio_file_too_large,video_file_too_large',
      );
      expect(callRecording.transcript).toMatchObject({ status: 'EMPTY' });
    });

    it('settles a processing recording when Recall reports its media expired by webhook', async () => {
      const { callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();

      const { startedAt, completedAt } = await deliverRecordingDone({
        botId,
        metadata,
      });
      recall.expireBotMedia({
        botId,
        recordingStartedAt: startedAt,
        recordingEndedAt: completedAt,
      });
      await deliverRecallWebhook(
        buildBotStatusChangeWebhook({
          botId,
          metadata,
          statusCode: 'media_expired',
        }),
      );

      expect(recall.artifactImportRequests).toHaveLength(6);

      await runQueuedArtifactImports();

      const callRecording = await fetchCallRecording(callRecordingId);

      expectFailedWithExpiredArtifacts(callRecording);
    });

    it('settles a processing recording when Recall announces retention expiry by recording.deleted', async () => {
      const { callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();

      const { startedAt, completedAt } = await deliverRecordingDone({
        botId,
        metadata,
      });
      recall.expireBotMedia({
        botId,
        recordingStartedAt: startedAt,
        recordingEndedAt: completedAt,
      });
      await deliverRecallWebhook(
        buildRecordingDeletedWebhook({ botId, metadata }),
      );

      expect(recall.artifactImportRequests).toHaveLength(6);

      await runQueuedArtifactImports();

      const callRecording = await fetchCallRecording(callRecordingId);

      expectFailedWithExpiredArtifacts(callRecording);
    });

    it('drops a recording.deleted webhook for a recording that already completed', async () => {
      const { callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();

      await deliverRecordingDone({ botId, metadata });
      await runQueuedArtifactImports();
      recall.completeTranscripts([]);
      await deliverRecallWebhook(
        buildTranscriptDoneWebhook({ botId, metadata }),
      );
      await runQueuedArtifactImports();

      expect((await fetchCallRecording(callRecordingId)).status).toBe(
        'COMPLETED',
      );

      const importRequestCountBeforeDeletion =
        recall.artifactImportRequests.length;

      await deliverRecallWebhook(
        buildRecordingDeletedWebhook({ botId, metadata }),
      );

      expect(recall.artifactImportRequests).toHaveLength(
        importRequestCountBeforeDeletion,
      );

      const callRecording = await fetchCallRecording(callRecordingId);

      expect(callRecording.status).toBe('COMPLETED');
      expect(callRecording.callRecorderFailureReason).toBeFalsy();
      expect(callRecording.audio).toHaveLength(1);
      expect(callRecording.video).toHaveLength(1);
    });

    it('fails a processing recording whose recording.done was lost once the bot reports its media expired', async () => {
      const { callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();
      const startedAt = recordingStartedAt();
      const endedAt = new Date().toISOString();

      await deliverRecallWebhook(
        buildBotStatusChangeWebhook({
          botId,
          metadata,
          statusCode: 'call_ended',
          statusTimestamp: endedAt,
        }),
      );

      const processingCallRecording = await fetchCallRecording(callRecordingId);

      expect(processingCallRecording.status).toBe('PROCESSING');
      expect(processingCallRecording.externalRecordingId).toBeFalsy();
      expect(processingCallRecording.startedAt).toBeFalsy();

      recall.expireBotMedia({
        botId,
        recordingStartedAt: startedAt,
        recordingEndedAt: endedAt,
      });

      await runStaleStateCron();

      const callRecording = await fetchCallRecording(callRecordingId);

      expectFailedWithExpiredArtifacts(callRecording);
      expect(callRecording.startedAt).toBeTruthy();
    });

    it('keeps converging a processing recording whose media is still available', async () => {
      const { calendarEventId, callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();

      await deliverRecordingDone({ botId, metadata });
      await client.mutation({
        updateCalendarEvent: {
          __args: {
            id: calendarEventId,
            data: { startsAt: daysAgo(2), endsAt: daysAgo(1) },
          },
          id: true,
        },
      });

      await runStaleStateCron();

      const callRecording = await fetchCallRecording(callRecordingId);

      expect(callRecording.status).toBe('PROCESSING');
      expect(callRecording.callRecorderFailureReason).toBeFalsy();
    });
  });

  describe('recovering recordings whose Recall webhooks were lost', () => {
    it('imports the media of a processing recording whose recording.done was lost', async () => {
      const { callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();
      const startedAt = hoursAgo(1);
      const endedAt = new Date().toISOString();

      await deliverRecallWebhook(
        buildBotStatusChangeWebhook({
          botId,
          metadata,
          statusCode: 'call_ended',
          statusTimestamp: endedAt,
        }),
      );
      recall.finishBotRecording({
        botId,
        recordingStartedAt: startedAt,
        recordingEndedAt: endedAt,
      });

      const cronResult = await runStaleStateCron();

      expect(cronResult.enqueuedCallRecordingIds).toEqual([callRecordingId]);

      const callRecording = await fetchCallRecording(callRecordingId);

      expect(callRecording.status).toBe('PROCESSING');
      expect(callRecording.externalRecordingId).toBe('recall-recording-1');
      expect(callRecording.startedAt).toBeTruthy();
      expect(callRecording.audio).toHaveLength(1);
      expect(callRecording.video).toHaveLength(1);
      expect(callRecording.transcript).toMatchObject({ status: 'PENDING' });
    });

    it('moves a recording still marked recording to processing once Recall shows the bot finished', async () => {
      const { calendarEventId, callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();
      const startedAt = hoursAgo(1);
      const endedAt = new Date().toISOString();

      await deliverRecallWebhook(
        buildBotStatusChangeWebhook({
          botId,
          metadata,
          statusCode: 'in_call_recording',
          statusTimestamp: startedAt,
        }),
      );
      recall.finishBotRecording({
        botId,
        recordingStartedAt: startedAt,
        recordingEndedAt: endedAt,
      });
      await moveMeetingIntoPast(calendarEventId);

      const cronResult = await runStaleStateCron();

      expect(cronResult.enqueuedCallRecordingIds).toEqual([callRecordingId]);

      const callRecording = await fetchCallRecording(callRecordingId);

      expect(callRecording.status).toBe('PROCESSING');
      expect(callRecording.externalRecordingId).toBe('recall-recording-1');
      expect(callRecording.endedAt).toBeTruthy();
      expect(callRecording.audio).toHaveLength(1);
      expect(callRecording.video).toHaveLength(1);
    });

    it('fails a recording still marked recording whose bot vanished from Recall', async () => {
      const { calendarEventId, callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();

      await deliverRecallWebhook(
        buildBotStatusChangeWebhook({
          botId,
          metadata,
          statusCode: 'in_call_recording',
        }),
      );
      recall.bots.delete(botId);
      await moveMeetingIntoPast(calendarEventId);

      await runStaleStateCron();

      const callRecording = await fetchCallRecording(callRecordingId);

      expect(callRecording.status).toBe('FAILED');
      expect(callRecording.callRecorderFailureReason).toBe(
        'recall_bot_not_found',
      );
    });

    it('leaves an upcoming meeting alone', async () => {
      const { callRecordingId, botId, metadata } =
        await scheduleRecordingThroughCalendarReconciliation();

      await deliverRecallWebhook(
        buildBotStatusChangeWebhook({
          botId,
          metadata,
          statusCode: 'joining_call',
        }),
      );
      recall.bots.delete(botId);

      const cronResult = await runStaleStateCron();

      expect(cronResult.enqueuedCallRecordingIds).toEqual([]);
      expect((await fetchCallRecording(callRecordingId)).status).toBe(
        'JOINING',
      );
    });
  });

  describe('request follow-up', () => {
    it('books the bot half an hour after the first try failed', async () => {
      const calendarEventId = await createCalendarEvent();

      recall.failBotCreation = true;
      await reconcileCallRecorderForCalendarEventIds({
        client,
        calendarEventIds: [calendarEventId],
      });

      const [callRecording] = await findCallRecordings({
        calendarEventId: { eq: calendarEventId },
      });

      expect(callRecording.externalBotId).toBeFalsy();
      expect(followUpsArmedFor(callRecording.id)).toMatchObject([
        { delayMs: CALL_RECORDING_REQUEST_FOLLOW_UP_DELAY_MS },
      ]);

      recall.failBotCreation = false;
      await runArmedFollowUps();

      const externalBotId = (await fetchCallRecording(callRecording.id))
        .externalBotId;

      expect(externalBotId).toBeTruthy();
      expect(recall.botForCallRecording(callRecording.id)?.id).toBe(
        externalBotId,
      );
      expect(recall.listRequestCount).toBe(0);
    });

    it('keeps the follow-up armed when the run dies before writing the recording', async () => {
      const calendarEventId = await createCalendarEvent();

      interceptCoreApiRequests(async ({ query }, sendRequest) =>
        query.includes('createCallRecording(')
          ? new Response('Recording creation failed', { status: 500 })
          : sendRequest(),
      );

      const [reconciliation] = await reconcileCallRecorderForCalendarEventIds({
        client: new CoreApiClient(),
        calendarEventIds: [calendarEventId],
      });

      expect(reconciliation).toMatchObject({ action: 'FAILED' });
      expect(recall.followUps).toMatchObject([
        { delayMs: CALL_RECORDING_REQUEST_FOLLOW_UP_DELAY_MS },
      ]);
    });

    it('waits instead of racing a booking attempt that is still recent', async () => {
      const calendarEventId = await createCalendarEvent();
      const callRecordingId = await createPendingCallRecording({
        calendarEventId,
        botScheduleAttemptedAt: new Date().toISOString(),
      });

      expect(
        await followUpCallRecordingRequestHandler({ callRecordingId }),
      ).toMatchObject({
        status: 'follow-up-again',
        reason: 'a bot booking may still be running',
      });
      expect(recall.bots.size).toBe(0);
      expect(recall.listRequestCount).toBe(0);

      await runArmedFollowUps();

      expect(
        (await fetchCallRecording(callRecordingId)).externalBotId,
      ).toBeTruthy();
    });

    it('books a bot for a request that never reached Recall, with zero Recall list reads', async () => {
      const calendarEventId = await createCalendarEvent();
      const callRecordingId = await createPendingCallRecording({
        calendarEventId,
      });

      await followUpCallRecordingRequestHandler({ callRecordingId });

      const externalBotId = (await fetchCallRecording(callRecordingId))
        .externalBotId;

      expect(externalBotId).toBeTruthy();
      expect(recall.botForCallRecording(callRecordingId)?.id).toBe(
        externalBotId,
      );
      expect(recall.listRequestCount).toBe(0);
    });

    it('re-sends the creation after a lost write-back and lands on the same bot', async () => {
      const calendarEventId = await createCalendarEvent();
      const callRecordingId = await createPendingCallRecording({
        calendarEventId,
      });

      await followUpCallRecordingRequestHandler({ callRecordingId });

      const firstBotId = (await fetchCallRecording(callRecordingId))
        .externalBotId;

      await client.mutation({
        updateCallRecording: {
          __args: { id: callRecordingId, data: { externalBotId: null } },
          id: true,
        },
      });

      vi.setSystemTime(Date.now() + CALL_RECORDING_REQUEST_FOLLOW_UP_DELAY_MS);
      await followUpCallRecordingRequestHandler({ callRecordingId });

      expect((await fetchCallRecording(callRecordingId)).externalBotId).toBe(
        firstBotId,
      );
      expect(recall.listRequestCount).toBe(0);
    });

    it('attaches an existing bot found by lookup when the recorded attempt drifted', async () => {
      const calendarEventId = await createCalendarEvent();
      const callRecordingId = await createPendingCallRecording({
        calendarEventId,
        botScheduleAttemptedAt: hoursAgo(0.5),
        botScheduleIdempotencyKey: 'key-from-before-the-meeting-moved',
      });

      recall.seedBot({
        id: 'recall-bot-from-crashed-run',
        metadata: buildBotMetadata(callRecordingId, workspaceId),
        statusCode: 'ready',
      });

      await followUpCallRecordingRequestHandler({ callRecordingId });

      expect((await fetchCallRecording(callRecordingId)).externalBotId).toBe(
        'recall-bot-from-crashed-run',
      );
      expect(
        [...recall.bots.values()].filter(
          (bot) => bot.metadata.twentyCallRecordingId === callRecordingId,
        ),
      ).toHaveLength(1);
    });

    it('attaches a scheduled bot that has no status yet instead of creating a twin', async () => {
      const calendarEventId = await createCalendarEvent();
      const callRecordingId = await createPendingCallRecording({
        calendarEventId,
        botScheduleAttemptedAt: hoursAgo(24),
      });

      recall.seedBot({
        id: 'recall-bot-scheduled-before-lost-write-back',
        metadata: buildBotMetadata(callRecordingId, workspaceId),
      });

      await followUpCallRecordingRequestHandler({ callRecordingId });

      expect((await fetchCallRecording(callRecordingId)).externalBotId).toBe(
        'recall-bot-scheduled-before-lost-write-back',
      );
      expect(recall.bots.size).toBe(1);
    });

    it('only writes to a request that still awaits its bot', async () => {
      const calendarEventId = await createCalendarEvent();
      const callRecordingId = await createPendingCallRecording({
        calendarEventId,
      });
      const externalBotId = randomUUID();

      expect(
        await updatePendingCallRecording({
          client,
          id: callRecordingId,
          data: { externalBotId },
        }),
      ).toBe(true);
      expect(
        await updatePendingCallRecording({
          client,
          id: callRecordingId,
          data: { externalBotId: randomUUID() },
        }),
      ).toBe(false);
      expect((await fetchCallRecording(callRecordingId)).externalBotId).toBe(
        externalBotId,
      );

      await client.mutation({
        updateCallRecording: {
          __args: {
            id: callRecordingId,
            data: { recordingRequestStatus: 'CANCELED', externalBotId: null },
          },
          id: true,
        },
      });

      expect(
        await updatePendingCallRecording({
          client,
          id: callRecordingId,
          data: { externalBotId: randomUUID() },
        }),
      ).toBe(false);
      expect(
        (await fetchCallRecording(callRecordingId)).externalBotId,
      ).toBeFalsy();
    });

    it('settles without a bot for a meeting without a link', async () => {
      const calendarEventId = await createCalendarEvent({
        conferenceLink: { primaryLinkUrl: '' },
      });
      const callRecordingId = await createPendingCallRecording({
        calendarEventId,
      });

      expect(
        await followUpCallRecordingRequestHandler({ callRecordingId }),
      ).toMatchObject({ status: 'settled' });

      const callRecording = await fetchCallRecording(callRecordingId);

      expect(callRecording.status).toBe('SCHEDULED');
      expect(callRecording.externalBotId).toBeFalsy();
      expect(recall.followUps).toEqual([]);
    });

    it('settles a request that already has its bot without calling Recall', async () => {
      const calendarEventId = await createCalendarEvent();
      const callRecordingId = await createPendingCallRecording({
        calendarEventId,
        externalBotId: 'recall-bot-already-attached',
      });

      expect(
        await followUpCallRecordingRequestHandler({ callRecordingId }),
      ).toMatchObject({ status: 'settled' });
      expect((await fetchCallRecording(callRecordingId)).externalBotId).toBe(
        'recall-bot-already-attached',
      );
      expect(recall.bots.size).toBe(0);
      expect(recall.listRequestCount).toBe(0);
    });

    it('leaves a pending recording without a calendar event untouched', async () => {
      const callRecordingId = await createPendingCallRecording({});

      expect(
        await followUpCallRecordingRequestHandler({ callRecordingId }),
      ).toMatchObject({ status: 'settled' });
      expect((await fetchCallRecording(callRecordingId)).status).toBe(
        'SCHEDULED',
      );
      expect(recall.followUps).toEqual([]);
    });

    it('fails a recording whose meeting ended before any bot creation was attempted', async () => {
      const calendarEventId = await createCalendarEvent({
        startsAt: hoursAgo(3),
        endsAt: hoursAgo(2),
      });
      const callRecordingId = await createPendingCallRecording({
        calendarEventId,
      });

      await followUpCallRecordingRequestHandler({ callRecordingId });

      expect(await fetchCallRecording(callRecordingId)).toMatchObject({
        status: 'FAILED',
        callRecorderFailureReason: 'bot_never_scheduled',
      });
      expect(recall.botForCallRecording(callRecordingId)).toBeUndefined();
    });

    it('checks an ended recording again a week after its meeting while webhooks can still settle its attempt', async () => {
      const meetingEndsAt = hoursAgo(2);
      const calendarEventId = await createCalendarEvent({
        startsAt: hoursAgo(3),
        endsAt: meetingEndsAt,
      });
      const callRecordingId = await createPendingCallRecording({
        calendarEventId,
        botScheduleAttemptedAt: hoursAgo(4),
      });

      expect(
        await followUpCallRecordingRequestHandler({ callRecordingId }),
      ).toMatchObject({ status: 'follow-up-again' });
      expect((await fetchCallRecording(callRecordingId)).status).toBe(
        'SCHEDULED',
      );

      const weekAfterMeeting =
        new Date(meetingEndsAt).getTime() +
        7 * 24 * 60 * MILLISECONDS_PER_MINUTE;
      const [armedFollowUp] = followUpsArmedFor(callRecordingId);

      expect(armedFollowUp.dueAt).toBeGreaterThanOrEqual(weekAfterMeeting);
      expect(armedFollowUp.dueAt).toBeLessThan(
        weekAfterMeeting + MILLISECONDS_PER_MINUTE,
      );
    });

    it('fails an unresolved attempt after the convergence lookback', async () => {
      const calendarEventId = await createCalendarEvent({
        startsAt: daysAgo(9),
        endsAt: daysAgo(8),
      });
      const callRecordingId = await createPendingCallRecording({
        calendarEventId,
        botScheduleAttemptedAt: daysAgo(9),
      });

      await followUpCallRecordingRequestHandler({ callRecordingId });

      expect(await fetchCallRecording(callRecordingId)).toMatchObject({
        status: 'FAILED',
        callRecorderFailureReason: 'bot_schedule_outcome_unknown',
      });
    });

    it('follows up on requests left stuck by an earlier version after an upgrade', async () => {
      const pendingCallRecordingId = await createPendingCallRecording({
        calendarEventId: await createCalendarEvent(),
      });
      const canceledCallRecordingId = await createPendingCallRecording({
        calendarEventId: await createCalendarEvent(),
        recordingRequestStatus: 'CANCELED',
        externalBotId: 'recall-bot-left-behind',
      });

      recall.seedBot({
        id: 'recall-bot-left-behind',
        metadata: buildBotMetadata(canceledCallRecordingId, workspaceId),
      });

      await startPostInstallBackfillsHandler({
        previousVersion: '1.15.0',
        newVersion: '1.16.0',
      });

      expect(recall.stuckRequestSweepRequests).toHaveLength(1);
      expect(recall.calendarEventSweepRequests).toHaveLength(0);

      await processPendingCallRecordingRequestsHandler();

      for (const callRecordingId of [
        pendingCallRecordingId,
        canceledCallRecordingId,
      ]) {
        expect(followUpsArmedFor(callRecordingId)).toHaveLength(1);
        await followUpCallRecordingRequestHandler({ callRecordingId });
      }

      expect(
        (await fetchCallRecording(pendingCallRecordingId)).externalBotId,
      ).toBeTruthy();
      expect(recall.deletedBotIds).toEqual(['recall-bot-left-behind']);
    });

    it('starts the upcoming meetings sweep on a fresh install', async () => {
      expect(
        await startPostInstallBackfillsHandler({ newVersion: '1.16.0' }),
      ).toEqual({ calendarEventSweepOutcome: 'sweep-enqueued' });
      expect(recall.calendarEventSweepRequests).toHaveLength(1);
      expect(recall.stuckRequestSweepRequests).toHaveLength(0);
    });

    describe('with real queue transport', () => {
      beforeEach(async () => {
        vi.unstubAllGlobals();
        vi.stubEnv('TWENTY_APP_ACCESS_TOKEN', applicationAccessToken);
        await waitForQueuedTriggerRunsToDrain();
      }, REAL_QUEUE_TIMEOUT_MS);

      it('leaves a request canceled while its follow-up waited alone', async () => {
        const calendarEventId = await createCalendarEvent();
        const callRecordingId = await createPendingCallRecording({
          calendarEventId,
        });
        const jobId = `follow-up-test-${callRecordingId}`;

        await enqueueJobs({
          logicFunctionUniversalIdentifier:
            FOLLOW_UP_CALL_RECORDING_REQUEST_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
          jobs: [{ jobId, payload: { callRecordingId, attempt: 0 } }],
          retryLimit: ENQUEUED_JOB_RETRY_LIMIT,
          delayMs: 5_000,
        });

        expect(await getJobs([jobId])).toMatchObject([{ state: 'DELAYED' }]);

        await client.mutation({
          updateCallRecording: {
            __args: {
              id: callRecordingId,
              data: { recordingRequestStatus: 'CANCELED' },
            },
            id: true,
          },
        });

        await expect
          .poll(() => getJobs([jobId]), { timeout: 30_000, interval: 500 })
          .toMatchObject([{ jobId, state: 'COMPLETED', attemptsMade: 1 }]);

        const callRecording = await fetchCallRecording(callRecordingId);

        expect(callRecording.recordingRequestStatus).toBe('CANCELED');
        expect(callRecording.externalBotId).toBeFalsy();
        expect(callRecording.botScheduleAttemptedAt).toBeFalsy();
      });

      it('redelivers a follow-up the Core API rejects until its retry budget is exhausted', async () => {
        const callRecordingId = `invalid-${randomUUID()}`;
        const jobId = `follow-up-test-${callRecordingId}`;

        await enqueueJobs({
          logicFunctionUniversalIdentifier:
            FOLLOW_UP_CALL_RECORDING_REQUEST_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
          jobs: [{ jobId, payload: { callRecordingId, attempt: 0 } }],
          retryLimit: ENQUEUED_JOB_RETRY_LIMIT,
        });

        await expect
          .poll(() => getJobs([jobId]), { timeout: 30_000, interval: 500 })
          .toMatchObject([
            {
              jobId,
              state: 'COMPLETED',
              attemptsMade: ENQUEUED_JOB_RETRY_LIMIT + 1,
            },
          ]);
      });

      it('reports a failed upgrade sweep enqueue as retryable', async () => {
        await createPendingCallRecording({
          calendarEventId: await createCalendarEvent(),
        });

        // A workspace token can read recordings, but enqueueing requires an application token.
        vi.stubEnv(
          'TWENTY_APP_ACCESS_TOKEN',
          process.env[WORKSPACE_API_KEY_ENV] ?? '',
        );

        await expect(
          processPendingCallRecordingRequestsHandler(),
        ).rejects.toMatchObject({
          name: 'RetryableLogicFunctionError',
          message: expect.stringContaining(
            'stuck call recording request follow-up enqueueing failed',
          ),
        });
      });
    });
  });

  describe('Recording Bot preference', () => {
    let applicationClient: CoreApiClient;

    beforeEach(() => {
      vi.stubEnv('TWENTY_APP_ACCESS_TOKEN', applicationAccessToken);
      applicationClient = new CoreApiClient();
    });

    it('marks a blank preference Auto when it schedules a bot', async () => {
      const calendarEventId = await createCalendarEvent({
        callRecorderPreference: null,
      });

      await reconcileCallRecorderForCalendarEventIds({
        client: applicationClient,
        calendarEventIds: [calendarEventId],
      });

      expect(await fetchCallRecorderPreference(calendarEventId)).toBe('AUTO');

      const callRecording = (
        await findCallRecordings({ calendarEventId: { in: [calendarEventId] } })
      )[0];

      expect(callRecording).toBeDefined();
      expect(callRecording.externalBotId).toBeTruthy();
    });

    it('leaves a blank preference blank on a meeting that already ended', async () => {
      const calendarEventId = await createCalendarEvent({
        startsAt: hoursAgo(3),
        endsAt: hoursAgo(2),
        callRecorderPreference: null,
      });

      await reconcileCallRecorderForCalendarEventIds({
        client: applicationClient,
        calendarEventIds: [calendarEventId],
      });

      expect(await fetchCallRecorderPreference(calendarEventId)).toBeNull();
      expect(
        await findCallRecordings({
          calendarEventId: { in: [calendarEventId] },
        }),
      ).toEqual([]);
    });

    it('leaves an explicit Off alone and schedules nothing', async () => {
      const calendarEventId = await createCalendarEvent({
        callRecorderPreference: 'OFF',
      });

      await reconcileCallRecorderForCalendarEventIds({
        client: applicationClient,
        calendarEventIds: [calendarEventId],
      });

      expect(await fetchCallRecorderPreference(calendarEventId)).toBe('OFF');
      expect(
        await findCallRecordings({
          calendarEventId: { in: [calendarEventId] },
        }),
      ).toEqual([]);
    });

    it('marks every blank copy of the same meeting Auto, past the update batch size in one go', async () => {
      const requiredCalendarEventFixtureCount =
        CALENDAR_EVENT_UPDATE_BATCH_SIZE + 1;
      const availableCalendarEventFixtureCount =
        availableCalendarEventFixtures.length - nextCalendarEventFixtureIndex;

      if (
        availableCalendarEventFixtureCount < requiredCalendarEventFixtureCount
      ) {
        throw new Error(
          `Batch boundary test requires ${requiredCalendarEventFixtureCount} fully visible seeded calendar events, but only ${availableCalendarEventFixtureCount} remain`,
        );
      }

      const startsAt = inOneHour();
      const endsAt = inTwoHours();
      const conferenceLink = {
        primaryLinkUrl: `https://meet.google.com/${randomUUID()}`,
      };
      const calendarEventIds: string[] = [];

      for (
        let copyIndex = 0;
        copyIndex < requiredCalendarEventFixtureCount;
        copyIndex += 1
      ) {
        calendarEventIds.push(
          await createCalendarEvent({
            startsAt,
            endsAt,
            conferenceLink,
            callRecorderPreference: null,
          }),
        );
      }

      await reconcileCallRecorderForCalendarEventIds({
        client: applicationClient,
        calendarEventIds: [calendarEventIds[0]],
      });

      const preferences = await Promise.all(
        calendarEventIds.map((calendarEventId) =>
          fetchCallRecorderPreference(calendarEventId),
        ),
      );

      expect(preferences.every((preference) => preference === 'AUTO')).toBe(
        true,
      );
      expect(
        await findCallRecordings({ calendarEventId: { in: calendarEventIds } }),
      ).toHaveLength(1);
    });

    it('marks a blank preference Auto again when it updates an existing scheduled recording', async () => {
      const { calendarEventId } =
        await scheduleRecordingThroughCalendarReconciliation(applicationClient);

      await client.mutation({
        updateCalendarEvent: {
          __args: {
            id: calendarEventId,
            data: { callRecorderPreference: null },
          },
          id: true,
        },
      });
      await reconcileCallRecorderForCalendarEventIds({
        client: applicationClient,
        calendarEventIds: [calendarEventId],
      });

      expect(await fetchCallRecorderPreference(calendarEventId)).toBe('AUTO');
      expect(
        await findCallRecordings({
          calendarEventId: { in: [calendarEventId] },
        }),
      ).toHaveLength(1);
    });

    it('still schedules the bot when the On write is rejected', async () => {
      const calendarEventId = await createCalendarEvent({
        callRecorderPreference: null,
      });

      recall.failCalendarEventUpdates = true;

      const results = await reconcileCallRecorderForCalendarEventIds({
        client: applicationClient,
        calendarEventIds: [calendarEventId],
      });

      expect(results).toEqual([expect.objectContaining({ action: 'CREATED' })]);
      expect(await fetchCallRecorderPreference(calendarEventId)).toBeNull();

      const callRecording = (
        await findCallRecordings({ calendarEventId: { in: [calendarEventId] } })
      )[0];

      expect(callRecording).toBeDefined();
      expect(callRecording.externalBotId).toBeTruthy();
    });

    it('does not reconcile again on the echo of its own Auto write', async () => {
      const calendarEventId = await createCalendarEvent({
        callRecorderPreference: null,
      });

      await reconcileCallRecorderForCalendarEventIds({
        client: applicationClient,
        calendarEventIds: [calendarEventId],
      });

      const result = await deliverCalendarEventUpdates({
        calendarEventId,
        updatedFields: ['callRecorderPreference'],
        before: { callRecorderPreference: null },
        after: { callRecorderPreference: 'AUTO' },
      });

      expect(result).toEqual({
        skipped: true,
        reason: 'preference change on a meeting whose bot is already requested',
      });
    });

    it('reconciles every change of a batch except the echo of its own Auto write', async () => {
      const echoedCalendarEventId = await createCalendarEvent({
        callRecorderPreference: null,
      });

      await reconcileCallRecorderForCalendarEventIds({
        client: applicationClient,
        calendarEventIds: [echoedCalendarEventId],
      });

      const newlyOnCalendarEventId = await createCalendarEvent({
        callRecorderPreference: 'ON',
      });

      const result = await deliverCalendarEventUpdates(
        {
          calendarEventId: echoedCalendarEventId,
          updatedFields: ['callRecorderPreference', 'updatedBy'],
          before: { callRecorderPreference: null },
          after: { callRecorderPreference: 'AUTO' },
        },
        {
          calendarEventId: newlyOnCalendarEventId,
          updatedFields: ['callRecorderPreference', 'updatedBy'],
          before: { callRecorderPreference: null },
          after: { callRecorderPreference: 'ON' },
        },
      );

      expect(result).toEqual(
        expect.objectContaining({
          reconciled: true,
          calendarEventIds: [newlyOnCalendarEventId],
        }),
      );

      const callRecording = (
        await findCallRecordings({
          calendarEventId: { in: [newlyOnCalendarEventId] },
        })
      )[0];

      expect(callRecording).toBeDefined();
      expect(callRecording.recordingRequestStatus).toBe('REQUESTED');
      expect(callRecording.externalBotId).toBeTruthy();
    });

    it('uses four Core API reads and no writes for a batch of meetings that already have bots', async () => {
      const calendarEventIds = [
        await createCalendarEvent(),
        await createCalendarEvent(),
        await createCalendarEvent(),
      ];

      await reconcileCallRecorderForCalendarEventIds({
        client: applicationClient,
        calendarEventIds,
      });

      const interceptedFetch = globalThis.fetch;
      const twentyGraphqlRequestBodies: unknown[] = [];

      vi.stubGlobal(
        'fetch',
        (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
          if (String(input) === `${process.env.TWENTY_API_URL}/graphql`) {
            twentyGraphqlRequestBodies.push(init?.body);
          }

          return interceptedFetch(input, init);
        },
      );

      const result = await deliverCalendarEventUpdates(
        ...calendarEventIds.map((calendarEventId) => ({
          calendarEventId,
          updatedFields: ['endsAt'],
          before: { endsAt: inTwoHours() },
          after: { endsAt: inTwoHours() },
        })),
      );

      expect(result).toEqual(
        expect.objectContaining({
          reconciliationResults: [
            expect.objectContaining({ action: 'UPDATED' }),
            expect.objectContaining({ action: 'UPDATED' }),
            expect.objectContaining({ action: 'UPDATED' }),
          ],
        }),
      );
      expect(twentyGraphqlRequestBodies).toHaveLength(4);
      expect(
        twentyGraphqlRequestBodies.every((body) =>
          JSON.parse(String(body)).query.startsWith('query'),
        ),
      ).toBe(true);
    });

    it('schedules a bot when a user sets On on an eligible meeting that has none yet', async () => {
      const calendarEventId = await createCalendarEvent({
        callRecorderPreference: 'ON',
      });

      const result = await deliverCalendarEventUpdates({
        calendarEventId,
        updatedFields: ['callRecorderPreference'],
        before: { callRecorderPreference: null },
        after: { callRecorderPreference: 'ON' },
      });

      expect(result).toEqual(expect.objectContaining({ reconciled: true }));
      expect(await fetchCallRecorderPreference(calendarEventId)).toBe('ON');

      const callRecording = (
        await findCallRecordings({ calendarEventId: { in: [calendarEventId] } })
      )[0];

      expect(callRecording).toBeDefined();
      expect(callRecording.recordingRequestStatus).toBe('REQUESTED');
      expect(callRecording.externalBotId).toBeTruthy();
    });

    it('schedules a bot when the user who sets On cannot create the recording', async () => {
      const calendarEventId = await createCalendarEvent({
        callRecorderPreference: 'ON',
      });
      // A run a user starts defaults to their token; the workspace key cannot create meeting recordings.
      vi.stubEnv('TWENTY_APP_ACCESS_TOKEN', readWorkspaceApiKey());

      const result = await deliverCalendarEventUpdates({
        calendarEventId,
        updatedFields: ['callRecorderPreference'],
        before: { callRecorderPreference: null },
        after: { callRecorderPreference: 'ON' },
      });

      expect(result).toEqual(expect.objectContaining({ reconciled: true }));

      const callRecording = (
        await findCallRecordings({ calendarEventId: { in: [calendarEventId] } })
      )[0];

      expect(callRecording).toBeDefined();
      expect(callRecording.recordingRequestStatus).toBe('REQUESTED');
      expect(recall.bots.has(callRecording.externalBotId)).toBe(true);
    });

    it('keeps an On set by hand on a meeting that already ended', async () => {
      const calendarEventId = await createCalendarEvent({
        startsAt: hoursAgo(3),
        endsAt: hoursAgo(2),
        callRecorderPreference: 'ON',
      });

      const result = await deliverCalendarEventUpdates({
        calendarEventId,
        updatedFields: ['callRecorderPreference'],
        before: { callRecorderPreference: null },
        after: { callRecorderPreference: 'ON' },
      });

      expect(result).toEqual(expect.objectContaining({ reconciled: true }));
      expect(await fetchCallRecorderPreference(calendarEventId)).toBe('ON');
      expect(
        await findCallRecordings({
          calendarEventId: { in: [calendarEventId] },
        }),
      ).toEqual([]);
    });

    it('keeps an On set by hand while the workspace recording switch is off', async () => {
      vi.stubEnv(
        CALL_RECORDER_CALENDAR_BOT_SCHEDULING_ENABLED_ENV_VAR_NAME,
        'false',
      );

      const calendarEventId = await createCalendarEvent({
        callRecorderPreference: 'ON',
      });

      const result = await deliverCalendarEventUpdates({
        calendarEventId,
        updatedFields: ['callRecorderPreference'],
        before: { callRecorderPreference: null },
        after: { callRecorderPreference: 'ON' },
      });

      expect(result).toEqual(expect.objectContaining({ reconciled: true }));
      expect(await fetchCallRecorderPreference(calendarEventId)).toBe('ON');
      expect(
        await findCallRecordings({
          calendarEventId: { in: [calendarEventId] },
        }),
      ).toEqual([]);
    });

    it('schedules a bot and marks the event Auto when a user clears an Off', async () => {
      const calendarEventId = await createCalendarEvent({
        callRecorderPreference: 'OFF',
      });

      await client.mutation({
        updateCalendarEvent: {
          __args: {
            id: calendarEventId,
            data: { callRecorderPreference: null },
          },
          id: true,
        },
      });

      const result = await deliverCalendarEventUpdates({
        calendarEventId,
        updatedFields: ['callRecorderPreference'],
        before: { callRecorderPreference: 'OFF' },
        after: { callRecorderPreference: null },
      });

      expect(result).toEqual(expect.objectContaining({ reconciled: true }));
      expect(await fetchCallRecorderPreference(calendarEventId)).toBe('AUTO');

      const callRecording = (
        await findCallRecordings({ calendarEventId: { in: [calendarEventId] } })
      )[0];

      expect(callRecording).toBeDefined();
      expect(callRecording.recordingRequestStatus).toBe('REQUESTED');
      expect(callRecording.externalBotId).toBeTruthy();
    });

    it('clears an Auto the meeting no longer earns', async () => {
      const calendarEventId = await createCalendarEvent({
        callRecorderPreference: null,
      });

      await reconcileCallRecorderForCalendarEventIds({
        client: applicationClient,
        calendarEventIds: [calendarEventId],
      });

      const [{ id: callRecordingId }] = await findCallRecordings({
        calendarEventId: { in: [calendarEventId] },
      });

      expect(await fetchCallRecorderPreference(calendarEventId)).toBe('AUTO');

      await client.mutation({
        updateCalendarEvent: {
          __args: { id: calendarEventId, data: { isCanceled: true } },
          id: true,
        },
      });

      await reconcileCallRecorderForCalendarEventIds({
        client: applicationClient,
        calendarEventIds: [calendarEventId],
      });

      expect(await fetchCallRecorderPreference(calendarEventId)).toBeNull();
      expect(
        (await fetchCallRecording(callRecordingId)).recordingRequestStatus,
      ).toBe('CANCELED');
    });

    it('keeps the On of a meeting that was actually recorded', async () => {
      const calendarEventId = await createCalendarEvent({
        startsAt: hoursAgo(3),
        endsAt: hoursAgo(2),
      });

      await createPendingCallRecording({
        calendarEventId,
        status: 'COMPLETED',
      });

      await reconcileCallRecorderForCalendarEventIds({
        client: applicationClient,
        calendarEventIds: [calendarEventId],
      });

      expect(await fetchCallRecorderPreference(calendarEventId)).toBe('ON');
    });
  });

  describe('workspace recording switch', () => {
    const turnRecordingOff = () =>
      vi.stubEnv(
        CALL_RECORDER_CALENDAR_BOT_SCHEDULING_ENABLED_ENV_VAR_NAME,
        'false',
      );

    const runQueuedScheduledRecallBotCancellations = async () => {
      for (const { payload } of recall.cancellationCleanupRequests) {
        if (isDefined(payload.externalBotId)) {
          await cancelScheduledRecallBotsHandler(payload);
        }
      }
    };

    it('cancels the request inline and leaves the Recall bot to the enqueued job', async () => {
      const { callRecordingId, botId } =
        await scheduleRecordingThroughCalendarReconciliation();

      turnRecordingOff();

      const result = await syncCalendarBotSchedulingHandler();

      expect(result).toEqual(
        expect.objectContaining({ outcome: 'scheduled-bots-canceled' }),
      );
      expect(
        (await fetchCallRecording(callRecordingId)).recordingRequestStatus,
      ).toBe('CANCELED');
      expect(recall.deletedBotIds).not.toContain(botId);

      await cancelScheduledRecallBotsHandler({});
      await runQueuedScheduledRecallBotCancellations();

      const callRecording = await fetchCallRecording(callRecordingId);

      expect(callRecording.externalBotId).toBeFalsy();
      expect(recall.deletedBotIds).toContain(botId);
    });

    it.each(['known bot', 'uncertain booking'])(
      're-arms a canceled %s after workspace-disable enqueueing fails',
      async (booking) => {
        const callRecordingId = await createPendingCallRecording({
          ...(booking === 'known bot'
            ? { externalBotId: 'recall-bot-awaiting-cancellation' }
            : { botScheduleAttemptedAt: new Date().toISOString() }),
        });
        turnRecordingOff();
        recall.failFollowUpEnqueue = true;

        await expect(syncCalendarBotSchedulingHandler()).rejects.toThrow();
        expect(
          (await fetchCallRecording(callRecordingId)).recordingRequestStatus,
        ).toBe('CANCELED');
        expect(followUpsArmedFor(callRecordingId)).toHaveLength(0);
        expect(recall.cancellationCleanupRequests).toHaveLength(1);

        recall.failFollowUpEnqueue = false;
        await syncCalendarBotSchedulingHandler();
        expect(followUpsArmedFor(callRecordingId)).toHaveLength(1);
      },
    );

    it('persists cancellation and arms follow-up even when cleanup enqueueing fails', async () => {
      const { callRecordingId, botId } =
        await scheduleRecordingThroughCalendarReconciliation();
      turnRecordingOff();
      recall.followUps = [];
      recall.failCancellationCleanupEnqueue = true;

      await expect(syncCalendarBotSchedulingHandler()).rejects.toThrow();

      expect(await fetchCallRecording(callRecordingId)).toMatchObject({
        recordingRequestStatus: 'CANCELED',
        externalBotId: botId,
      });
      expect(followUpsArmedFor(callRecordingId)).toHaveLength(1);
    });

    it('plans one paced cancellation job per bot: meetings not over soonest first, then meetingless bots, then ended meetings', async () => {
      const laterCalendarEventId = await createCalendarEvent({
        startsAt: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
        endsAt: new Date(Date.now() + 49 * 60 * 60 * 1000).toISOString(),
      });
      const soonerCalendarEventId = await createCalendarEvent();
      const endedCalendarEventId = await createCalendarEvent({
        startsAt: hoursAgo(3),
        endsAt: hoursAgo(2),
      });
      const endedCallRecordingId = await createPendingCallRecording({
        calendarEventId: endedCalendarEventId,
        recordingRequestStatus: 'CANCELED',
        externalBotId: 'recall-bot-ended-meeting',
      });
      const laterCallRecordingId = await createPendingCallRecording({
        calendarEventId: laterCalendarEventId,
        recordingRequestStatus: 'CANCELED',
        externalBotId: 'recall-bot-later-meeting',
      });
      const soonerCallRecordingId = await createPendingCallRecording({
        calendarEventId: soonerCalendarEventId,
        recordingRequestStatus: 'CANCELED',
        externalBotId: 'recall-bot-sooner-meeting',
      });
      const meetinglessCallRecordingIds = await Promise.all(
        Array.from({ length: 29 }, (_, index) =>
          createPendingCallRecording({
            recordingRequestStatus: 'CANCELED',
            externalBotId: `recall-bot-without-meeting-${index}`,
          }),
        ),
      );
      const expectedPlannedCallRecordingIds = [
        soonerCallRecordingId,
        laterCallRecordingId,
        ...[...meetinglessCallRecordingIds].sort(),
        endedCallRecordingId,
      ];

      await cancelScheduledRecallBotsHandler({});

      expect(recall.cancellationCleanupRequests.length).toBeGreaterThanOrEqual(
        expectedPlannedCallRecordingIds.length,
      );
      recall.cancellationCleanupRequests.forEach(({ delayMs, limiter }) => {
        expect(delayMs).toBeUndefined();
        expect(limiter).toEqual(SCHEDULED_RECALL_BOT_CANCELLATION_JOB_LIMITER);
      });
      expect(
        recall.cancellationCleanupRequests
          .map(({ payload }) => payload.callRecordingId)
          .filter(
            (callRecordingId): callRecordingId is string =>
              isDefined(callRecordingId) &&
              expectedPlannedCallRecordingIds.includes(callRecordingId),
          ),
      ).toEqual(expectedPlannedCallRecordingIds);
      expect(recall.deletedBotIds).toEqual([]);
    });

    it('splits a batch queued before deploy into one job per bot, each failing on its own', async () => {
      const callRecordingId = await createPendingCallRecording({
        recordingRequestStatus: 'CANCELED',
        externalBotId: 'recall-bot-beside-a-rejected-recording',
      });

      const result = await cancelScheduledRecallBotsHandler({
        scheduledRecallBotCancellations: [
          {
            callRecordingId: 'not-a-call-recording-uuid',
            externalBotId: 'recall-bot-of-a-rejected-recording',
          },
          {
            callRecordingId,
            externalBotId: 'recall-bot-beside-a-rejected-recording',
          },
        ],
      });

      expect(result).toEqual({ requeuedCancellationCount: 2 });
      expect(recall.deletedBotIds).toEqual([]);

      const outcomes = [];

      for (const { payload, limiter } of recall.cancellationCleanupRequests) {
        expect(limiter).toEqual(SCHEDULED_RECALL_BOT_CANCELLATION_JOB_LIMITER);
        outcomes.push(await cancelScheduledRecallBotsHandler(payload));
      }

      expect(outcomes).toEqual([
        { callRecordingId: 'not-a-call-recording-uuid', outcome: 'failed' },
        { callRecordingId, outcome: 'canceled' },
      ]);
      expect(
        (await fetchCallRecording(callRecordingId)).externalBotId,
      ).toBeFalsy();
      expect(recall.deletedBotIds).toEqual([
        'recall-bot-beside-a-rejected-recording',
      ]);
    });

    it('leaves a bot Recall will not remove to its follow-up without blocking other cancellations', async () => {
      const { callRecordingId, botId } =
        await scheduleRecordingThroughCalendarReconciliation();
      const removableCallRecordingId = await createPendingCallRecording({
        recordingRequestStatus: 'CANCELED',
        externalBotId: 'recall-bot-removable',
      });

      turnRecordingOff();
      await syncCalendarBotSchedulingHandler();

      recall.failingRecallRemovalBotIds.add(botId);

      expect(
        await cancelScheduledRecallBotsHandler({
          callRecordingId,
          externalBotId: botId,
        }),
      ).toEqual({ callRecordingId, outcome: 'failed' });
      expect(
        await cancelScheduledRecallBotsHandler({
          callRecordingId: removableCallRecordingId,
          externalBotId: 'recall-bot-removable',
        }),
      ).toEqual({
        callRecordingId: removableCallRecordingId,
        outcome: 'canceled',
      });
      expect((await fetchCallRecording(callRecordingId)).externalBotId).toBe(
        botId,
      );
      expect(
        (await fetchCallRecording(removableCallRecordingId)).externalBotId,
      ).toBeFalsy();
      expect(recall.cancellationCleanupRequests).toHaveLength(1);

      recall.failingRecallRemovalBotIds.clear();
      await runArmedFollowUps();

      expect(
        (await fetchCallRecording(callRecordingId)).externalBotId,
      ).toBeFalsy();
      expect(recall.deletedBotIds).toContain(botId);
    });

    it('does not schedule a bot for a request the cancellation missed', async () => {
      const calendarEventId = await createCalendarEvent();
      const callRecordingId = await createPendingCallRecording({
        calendarEventId,
      });

      turnRecordingOff();

      await followUpCallRecordingRequestHandler({ callRecordingId });

      const callRecording = await fetchCallRecording(callRecordingId);

      expect(callRecording.externalBotId).toBeFalsy();
      expect(recall.botForCallRecording(callRecordingId)).toBeUndefined();
    });

    it('schedules nothing for an upcoming meeting while turned off', async () => {
      turnRecordingOff();

      const calendarEventId = await createCalendarEvent();

      await reconcileCallRecorderForCalendarEventIds({
        client,
        calendarEventIds: [calendarEventId],
      });

      expect(
        await findCallRecordings({
          calendarEventId: { in: [calendarEventId] },
        }),
      ).toEqual([]);
      expect(recall.bots.size).toBe(0);
    });

    it('clears the Auto of the meetings it paused', async () => {
      const calendarEventId = await createCalendarEvent({
        callRecorderPreference: null,
      });

      await reconcileCallRecorderForCalendarEventIds({
        client,
        calendarEventIds: [calendarEventId],
      });

      expect(await fetchCallRecorderPreference(calendarEventId)).toBe('AUTO');

      turnRecordingOff();
      await syncCalendarBotSchedulingHandler();
      await reconcileCallRecorderForCalendarEventIds({
        client,
        calendarEventIds: [calendarEventId],
      });

      expect(await fetchCallRecorderPreference(calendarEventId)).toBeNull();
    });

    it('restores the bot when a user sets On after a pause left a canceled request', async () => {
      const { calendarEventId, callRecordingId } =
        await scheduleRecordingThroughCalendarReconciliation();

      turnRecordingOff();
      await syncCalendarBotSchedulingHandler();
      await reconcileCallRecorderForCalendarEventIds({
        client,
        calendarEventIds: [calendarEventId],
      });

      expect(
        (await fetchCallRecording(callRecordingId)).recordingRequestStatus,
      ).toBe('CANCELED');

      vi.unstubAllEnvs();
      vi.stubEnv('TWENTY_APP_ACCESS_TOKEN', applicationAccessToken);
      vi.stubEnv('TWENTY_APP_APPLICATION_ACCESS_TOKEN', applicationAccessToken);

      await client.mutation({
        updateCalendarEvent: {
          __args: {
            id: calendarEventId,
            data: { callRecorderPreference: 'ON' },
          },
          id: true,
        },
      });

      await deliverCalendarEventUpdates({
        calendarEventId,
        updatedFields: ['callRecorderPreference'],
        before: { callRecorderPreference: null },
        after: { callRecorderPreference: 'ON' },
      });

      const callRecording = await fetchCallRecording(callRecordingId);

      expect(callRecording.recordingRequestStatus).toBe('REQUESTED');
      expect(callRecording.externalBotId).toBeTruthy();
      expect(await fetchCallRecorderPreference(calendarEventId)).toBe('ON');
    });

    it('enqueues the upcoming-events sweep when turned back on', async () => {
      vi.stubEnv(
        CALL_RECORDER_CALENDAR_BOT_SCHEDULING_ENABLED_ENV_VAR_NAME,
        'true',
      );

      await expect(syncCalendarBotSchedulingHandler()).resolves.toEqual({
        outcome: 'sweep-enqueued',
      });
    });
  });
});
