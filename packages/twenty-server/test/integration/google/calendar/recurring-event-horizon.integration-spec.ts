import { randomUUID } from 'node:crypto';

import { type calendar_v3 } from 'googleapis';
import {
  CalendarChannelSyncStage,
  CalendarChannelSyncStatus,
  ConnectedAccountProvider,
} from 'twenty-shared/types';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';

import { googleCalendarEvent } from 'test/integration/google/mocks/google-calendar-event.util';
import { setupGoogleMock } from 'test/integration/google/mocks/setup-google-mock.util';
import { connectMessagingAccount } from 'test/integration/utils/connect-messaging-account.util';
import { expectEventually } from 'test/integration/utils/expect-eventually.util';
import { findImportedCalendarEventTitles } from 'test/integration/utils/find-imported-records.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { removePendingWakeUpJobs } from 'test/integration/utils/remove-pending-wake-up-jobs.util';
import { resetCalendarChannelSyncState } from 'test/integration/utils/reset-channel-sync-state.util';
import { runCalendarChannelEventsImport } from 'test/integration/utils/run-calendar-channel-events-import.util';
import { scheduleChannelStage } from 'test/integration/utils/schedule-channel-stage.util';
import {
  countRunningJobs,
  waitForAllJobsToFinish,
} from 'test/integration/utils/wait-for-all-jobs-to-finish.util';

import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { type MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { RESUME_PENDING_WAKE_UP_JOB_NAME } from 'src/engine/core-modules/pending-wake-up/constants/resume-pending-wake-up-job-name.constant';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { CALENDAR_RECURRING_EVENT_HORIZON_MS } from 'src/modules/calendar/calendar-event-import-manager/constants/calendar-recurring-event-horizon-ms.constant';
import { CALENDAR_RECURRING_EVENT_WAKE_UP_OWNER_TYPE } from 'src/modules/calendar/calendar-event-import-manager/constants/calendar-recurring-event-wake-up-owner-type.constant';
import { PAUSED_OR_FAILED_CALENDAR_CHANNEL_RECHECK_DELAY_MS } from 'src/modules/calendar/calendar-event-import-manager/constants/paused-or-failed-calendar-channel-recheck-delay-ms.constant';
import { getGoogleCalendarEventStartTime } from 'src/modules/calendar/calendar-event-import-manager/drivers/google-calendar/utils/get-google-calendar-event-start-time.util';
import { CalendarEventListFetchJob } from 'src/modules/calendar/calendar-event-import-manager/jobs/calendar-event-list-fetch.job';

const HANDLE = 'google-calendar-recurring-events@apple.dev';
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

type CalendarRecurringEventWakeUp = {
  id: string;
  ownerKey: string;
  resumeAt: Date;
};

const buildRecurringEventInstance = ({
  recurringEventId,
  daysFromNow,
  isAllDay = false,
}: {
  recurringEventId: string;
  daysFromNow: number;
  isAllDay?: boolean;
}): calendar_v3.Schema$Event => {
  const startTime = new Date(Date.now() + daysFromNow * DAY_MS);
  const endTime = new Date(startTime.getTime() + (isAllDay ? DAY_MS : HOUR_MS));

  return googleCalendarEvent({
    id: `${recurringEventId}_${daysFromNow}`,
    recurringEventId,
    summary: `${recurringEventId} in ${daysFromNow} days`,
    start: isAllDay
      ? { date: startTime.toISOString().slice(0, 10) }
      : { dateTime: startTime.toISOString() },
    end: isAllDay
      ? { date: endTime.toISOString().slice(0, 10) }
      : { dateTime: endTime.toISOString() },
  });
};

const getSortedEventTitles = (events: calendar_v3.Schema$Event[]) =>
  events.map(({ summary }) => summary ?? '').sort();

const getExpectedWakeUpTime = (
  earliestInstanceBeyondHorizon: calendar_v3.Schema$Event,
) => {
  const earliestInstanceStartTime = getGoogleCalendarEventStartTime(
    earliestInstanceBeyondHorizon,
  );

  assertIsDefinedOrThrow(earliestInstanceStartTime);

  return new Date(
    earliestInstanceStartTime - CALENDAR_RECURRING_EVENT_HORIZON_MS,
  );
};

describe('Google calendar recurring event horizon (integration)', () => {
  const google = setupGoogleMock({ handle: HANDLE });

  let channel: Awaited<ReturnType<typeof connectMessagingAccount>>;
  let workspaceId: string;

  const findRecurringEventWakeUps = (): Promise<
    CalendarRecurringEventWakeUp[]
  > =>
    global.testDataSource.query(
      `SELECT id, "ownerKey", "resumeAt" FROM core."pendingWakeUp" WHERE "ownerType" = $1 AND "ownerId" = $2`,
      [CALENDAR_RECURRING_EVENT_WAKE_UP_OWNER_TYPE, channel.calendarChannelId],
    );

  const removeRecurringEventWakeUpJobs = async () =>
    removePendingWakeUpJobs({
      wakeUpIds: (await findRecurringEventWakeUps()).map(({ id }) => id),
    });

  const runFullCalendarSync = async (events: calendar_v3.Schema$Event[]) => {
    google.serveCalendarEvents(events, {
      nextSyncToken: `sync-token-${randomUUID()}`,
    });

    await resetCalendarChannelSyncState(channel.calendarChannelId, '');
    await scheduleChannelStage(
      CalendarChannelEntity,
      channel.calendarChannelId,
      CalendarChannelSyncStage.CALENDAR_EVENT_LIST_FETCH_SCHEDULED,
    );

    await global.app
      .get<MessageQueueService>(getQueueToken(MessageQueue.calendarQueue), {
        strict: false,
      })
      .add(
        CalendarEventListFetchJob.name,
        { workspaceId, calendarChannelId: channel.calendarChannelId },
        { workspaceId, isWorkspaceJob: true },
      );

    await expectEventually(async () => {
      const { syncStage } = await getCoreRepository<CalendarChannelEntity>(
        CalendarChannelEntity,
      ).findOneByOrFail({ id: channel.calendarChannelId });

      expect([
        CalendarChannelSyncStage.CALENDAR_EVENT_LIST_FETCH_SCHEDULED,
        CalendarChannelSyncStage.CALENDAR_EVENT_LIST_FETCH_ONGOING,
      ]).not.toContain(syncStage);

      for (const { resumeAt } of await findRecurringEventWakeUps()) {
        expect(resumeAt.getTime()).toBeGreaterThan(Date.now());
      }

      expect(
        await countRunningJobs({ queueName: MessageQueue.delayedJobsQueue }),
      ).toBe(0);
    });

    await removeRecurringEventWakeUpJobs();
    await waitForAllJobsToFinish();

    await runCalendarChannelEventsImport(channel.calendarChannelId);
  };

  const runRecurringEventWakeUp = async (wakeUpId: string) => {
    await global.app
      .get<MessageQueueService>(getQueueToken(MessageQueue.delayedJobsQueue), {
        strict: false,
      })
      .add(
        RESUME_PENDING_WAKE_UP_JOB_NAME,
        { workspaceId, wakeUpId },
        { workspaceId, isWorkspaceJob: true },
      );

    await expectEventually(async () => {
      expect(
        (await findRecurringEventWakeUps()).map(({ id }) => id),
      ).not.toContain(wakeUpId);

      expect(
        await countRunningJobs({ queueName: MessageQueue.delayedJobsQueue }),
      ).toBe(0);
    });

    await removeRecurringEventWakeUpJobs();
    await waitForAllJobsToFinish();
  };

  const syncRecurringEventWithWakeUp = async () => {
    const recurringEventId = `series-${randomUUID()}`;
    const instances = [10, 100].map((daysFromNow) =>
      buildRecurringEventInstance({ recurringEventId, daysFromNow }),
    );

    google.serveRecurringEventInstances({ recurringEventId, instances });

    await runFullCalendarSync(instances);

    const [recurringEventWakeUp] = await findRecurringEventWakeUps();

    return { recurringEventId, recurringEventWakeUp };
  };

  const runRecurringEventWakeUpAndExpectRecheckADayLater = async ({
    recurringEventId,
    wakeUpId,
  }: {
    recurringEventId: string;
    wakeUpId: string;
  }) => {
    const wakeUpRunStartedAt = Date.now();

    await runRecurringEventWakeUp(wakeUpId);

    const wakeUpRunEndedAt = Date.now();
    const [postponedWakeUp] = await findRecurringEventWakeUps();

    expect(postponedWakeUp.ownerKey).toBe(recurringEventId);
    expect(postponedWakeUp.resumeAt.getTime()).toBeGreaterThanOrEqual(
      wakeUpRunStartedAt + PAUSED_OR_FAILED_CALENDAR_CHANNEL_RECHECK_DELAY_MS,
    );
    expect(postponedWakeUp.resumeAt.getTime()).toBeLessThanOrEqual(
      wakeUpRunEndedAt + PAUSED_OR_FAILED_CALENDAR_CHANNEL_RECHECK_DELAY_MS,
    );
  };

  const setCalendarChannelSyncEnabled = (isSyncEnabled: boolean) =>
    getCoreRepository<CalendarChannelEntity>(CalendarChannelEntity).update(
      { id: channel.calendarChannelId },
      { isSyncEnabled },
    );

  const setWorkspaceActivationStatus = (
    activationStatus: WorkspaceActivationStatus,
  ) =>
    getCoreRepository<WorkspaceEntity>(WorkspaceEntity).update(
      { id: workspaceId },
      { activationStatus },
    );

  beforeAll(async () => {
    channel = await connectMessagingAccount({
      provider: ConnectedAccountProvider.GOOGLE,
      handle: HANDLE,
    });

    ({ workspaceId } = await getCoreRepository<CalendarChannelEntity>(
      CalendarChannelEntity,
    ).findOneByOrFail({ id: channel.calendarChannelId }));
  }, 60000);

  afterEach(async () => {
    await setCalendarChannelSyncEnabled(true);
    await getCoreRepository<WorkspaceEntity>(WorkspaceEntity).restore({
      id: workspaceId,
    });
    await setWorkspaceActivationStatus(WorkspaceActivationStatus.ACTIVE);
    await getCoreRepository<ConnectedAccountEntity>(
      ConnectedAccountEntity,
    ).update({ id: channel.connectedAccountId }, { authFailedAt: null });
    await removeRecurringEventWakeUpJobs();
    await global.testDataSource.query(
      `DELETE FROM core."pendingWakeUp" WHERE "ownerType" = $1 AND "ownerId" = $2`,
      [CALENDAR_RECURRING_EVENT_WAKE_UP_OWNER_TYPE, channel.calendarChannelId],
    );
  });

  afterAll(async () => {
    await channel?.cleanup();
  });

  it('imports recurring instances within 90 days and single events at any date', async () => {
    const recurringEventId = `series-${randomUUID()}`;
    const instanceWithinHorizon = buildRecurringEventInstance({
      recurringEventId,
      daysFromNow: 10,
    });
    const instanceBeyondHorizon = buildRecurringEventInstance({
      recurringEventId,
      daysFromNow: 100,
    });
    const singleEventBeyondHorizon = googleCalendarEvent({
      summary: `Single event ${randomUUID()}`,
      start: { dateTime: new Date(Date.now() + 200 * DAY_MS).toISOString() },
      end: { dateTime: new Date(Date.now() + 201 * DAY_MS).toISOString() },
    });
    const events = [
      instanceWithinHorizon,
      instanceBeyondHorizon,
      singleEventBeyondHorizon,
    ];

    google.serveRecurringEventInstances({
      recurringEventId,
      instances: [instanceWithinHorizon, instanceBeyondHorizon],
    });

    await runFullCalendarSync(events);

    expect(
      await findImportedCalendarEventTitles(getSortedEventTitles(events)),
    ).toEqual(
      getSortedEventTitles([instanceWithinHorizon, singleEventBeyondHorizon]),
    );
  }, 120000);

  it('schedules one wake-up per recurring event at its earliest instance beyond 90 days, in whatever order Google lists them', async () => {
    const weeklyEventId = `series-${randomUUID()}`;
    const [
      instanceInHundredThirtyDays,
      instanceInTenDays,
      instanceInHundredDays,
    ] = [130, 10, 100].map((daysFromNow) =>
      buildRecurringEventInstance({
        recurringEventId: weeklyEventId,
        daysFromNow,
      }),
    );
    const weeklyEventInstances = [
      instanceInHundredThirtyDays,
      instanceInTenDays,
      instanceInHundredDays,
    ];
    const allDayEventId = `series-${randomUUID()}`;
    const allDayEventInstance = buildRecurringEventInstance({
      recurringEventId: allDayEventId,
      daysFromNow: 95,
      isAllDay: true,
    });

    google.serveRecurringEventInstances({
      recurringEventId: weeklyEventId,
      instances: weeklyEventInstances,
    });
    google.serveRecurringEventInstances({
      recurringEventId: allDayEventId,
      instances: [allDayEventInstance],
    });

    await runFullCalendarSync([...weeklyEventInstances, allDayEventInstance]);

    expect(
      await findImportedCalendarEventTitles(
        getSortedEventTitles([...weeklyEventInstances, allDayEventInstance]),
      ),
    ).toEqual(getSortedEventTitles([instanceInTenDays]));

    const recurringEventWakeUps = await findRecurringEventWakeUps();

    expect(recurringEventWakeUps).toHaveLength(2);
    expect(recurringEventWakeUps).toEqual(
      expect.arrayContaining([
        {
          id: expect.any(String),
          ownerKey: weeklyEventId,
          resumeAt: getExpectedWakeUpTime(instanceInHundredDays),
        },
        {
          id: expect.any(String),
          ownerKey: allDayEventId,
          resumeAt: getExpectedWakeUpTime(allDayEventInstance),
        },
      ]),
    );
  }, 120000);

  it('imports the instances within 90 days that the sync did not bring', async () => {
    const recurringEventId = `series-${randomUUID()}`;
    const [
      instanceInTenDays,
      instanceInTwentyDays,
      instanceInFortyFiveDays,
      instanceInHundredDays,
    ] = [10, 20, 45, 100].map((daysFromNow) =>
      buildRecurringEventInstance({ recurringEventId, daysFromNow }),
    );
    const allInstances = [
      instanceInTenDays,
      instanceInTwentyDays,
      instanceInFortyFiveDays,
      instanceInHundredDays,
    ];

    google.serveRecurringEventInstances({
      recurringEventId,
      instances: allInstances,
    });

    await runFullCalendarSync([instanceInTenDays, instanceInHundredDays]);

    expect(
      await findImportedCalendarEventTitles(getSortedEventTitles(allInstances)),
    ).toEqual(
      getSortedEventTitles([
        instanceInTenDays,
        instanceInTwentyDays,
        instanceInFortyFiveDays,
      ]),
    );
    expect(await findRecurringEventWakeUps()).toEqual([
      {
        id: expect.any(String),
        ownerKey: recurringEventId,
        resumeAt: getExpectedWakeUpTime(instanceInHundredDays),
      },
    ]);
  }, 120000);

  it.each<{
    title: string;
    makeWakeUpObsolete: (recurringEvent: {
      recurringEventId: string;
      instanceWithinHorizon: calendar_v3.Schema$Event;
    }) => Promise<unknown> | void;
  }>([
    {
      title: 'once the recurring event has no instance left beyond 90 days',
      makeWakeUpObsolete: ({ recurringEventId, instanceWithinHorizon }) =>
        google.serveRecurringEventInstances({
          recurringEventId,
          instances: [instanceWithinHorizon],
        }),
    },
    {
      title: 'once the recurring event is deleted',
      makeWakeUpObsolete: ({ recurringEventId }) =>
        google.failRecurringEventInstances({
          recurringEventId,
          failure: { status: 404, reason: 'notFound', message: 'Not Found' },
        }),
    },
  ])(
    'removes the wake-up $title',
    async ({ makeWakeUpObsolete }) => {
      const recurringEventId = `series-${randomUUID()}`;
      const instanceWithinHorizon = buildRecurringEventInstance({
        recurringEventId,
        daysFromNow: 10,
      });
      const instanceBeyondHorizon = buildRecurringEventInstance({
        recurringEventId,
        daysFromNow: 100,
      });

      google.serveRecurringEventInstances({
        recurringEventId,
        instances: [instanceWithinHorizon, instanceBeyondHorizon],
      });

      await runFullCalendarSync([instanceWithinHorizon, instanceBeyondHorizon]);

      const [recurringEventWakeUp] = await findRecurringEventWakeUps();

      await makeWakeUpObsolete({ recurringEventId, instanceWithinHorizon });
      await runRecurringEventWakeUp(recurringEventWakeUp.id);

      expect(await findRecurringEventWakeUps()).toEqual([]);
    },
    120000,
  );

  it.each<{
    title: string;
    pauseRecurringEventImport: () => Promise<unknown>;
  }>([
    {
      title: 'calendar sync is paused',
      pauseRecurringEventImport: () => setCalendarChannelSyncEnabled(false),
    },
    {
      title: 'the workspace is suspended',
      pauseRecurringEventImport: () =>
        setWorkspaceActivationStatus(WorkspaceActivationStatus.SUSPENDED),
    },
    {
      title: 'the workspace is soft-deleted',
      pauseRecurringEventImport: () =>
        getCoreRepository<WorkspaceEntity>(WorkspaceEntity).softDelete({
          id: workspaceId,
        }),
    },
  ])(
    'keeps the wake-up and checks again a day later while $title',
    async ({ pauseRecurringEventImport }) => {
      const { recurringEventId, recurringEventWakeUp } =
        await syncRecurringEventWithWakeUp();

      await pauseRecurringEventImport();

      await runRecurringEventWakeUpAndExpectRecheckADayLater({
        recurringEventId,
        wakeUpId: recurringEventWakeUp.id,
      });
    },
    120000,
  );

  it('fails the calendar channel and checks again a day later once Google revokes the refresh token', async () => {
    const { recurringEventId, recurringEventWakeUp } =
      await syncRecurringEventWithWakeUp();

    await getCoreRepository<ConnectedAccountEntity>(
      ConnectedAccountEntity,
    ).update(
      { id: channel.connectedAccountId },
      { lastCredentialsRefreshedAt: null },
    );
    google.declineTokenRefresh();

    await runRecurringEventWakeUpAndExpectRecheckADayLater({
      recurringEventId,
      wakeUpId: recurringEventWakeUp.id,
    });

    const { syncStatus, syncStage } =
      await getCoreRepository<CalendarChannelEntity>(
        CalendarChannelEntity,
      ).findOneByOrFail({ id: channel.calendarChannelId });

    expect(syncStatus).toBe(
      CalendarChannelSyncStatus.FAILED_INSUFFICIENT_PERMISSIONS,
    );
    expect(syncStage).toBe(CalendarChannelSyncStage.FAILED);

    const { authFailedAt } = await getCoreRepository<ConnectedAccountEntity>(
      ConnectedAccountEntity,
    ).findOneByOrFail({ id: channel.connectedAccountId });

    expect(authFailedAt).not.toBeNull();
  }, 120000);
});
