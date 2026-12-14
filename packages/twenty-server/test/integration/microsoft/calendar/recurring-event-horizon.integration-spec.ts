import { randomUUID } from 'node:crypto';

import { type Event } from '@microsoft/microsoft-graph-types';
import {
  CalendarChannelSyncStage,
  ConnectedAccountProvider,
} from 'twenty-shared/types';

import { microsoftCalendarEvent } from 'test/integration/microsoft/mocks/microsoft-calendar-event.util';
import { setupMicrosoftMock } from 'test/integration/microsoft/mocks/setup-microsoft-mock.util';
import { connectMessagingAccount } from 'test/integration/utils/connect-messaging-account.util';
import { expectEventually } from 'test/integration/utils/expect-eventually.util';
import { findImportedCalendarEventTitles } from 'test/integration/utils/find-imported-records.util';
import { findRecordNodesByFilter } from 'test/integration/utils/find-records-by-filter.util';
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
import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { CALENDAR_RECURRING_EVENT_HORIZON_MS } from 'src/modules/calendar/calendar-event-import-manager/constants/calendar-recurring-event-horizon-ms.constant';
import { CALENDAR_RECURRING_EVENT_WAKE_UP_OWNER_TYPE } from 'src/modules/calendar/calendar-event-import-manager/constants/calendar-recurring-event-wake-up-owner-type.constant';
import { MICROSOFT_CALENDAR_SERIES_LISTING_THRESHOLD } from 'src/modules/calendar/calendar-event-import-manager/drivers/microsoft-calendar/constants/microsoft-calendar-series-listing-threshold.constant';
import { CalendarEventListFetchJob } from 'src/modules/calendar/calendar-event-import-manager/jobs/calendar-event-list-fetch.job';

const HANDLE = 'microsoft-calendar-recurring-events@apple.dev';
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

type CalendarRecurringEventWakeUp = {
  id: string;
  ownerKey: string;
  resumeAt: Date;
};

const toGraphDateTime = (time: number) => ({
  dateTime: new Date(time).toISOString().slice(0, -1),
  timeZone: 'UTC',
});

const buildEventTimes = (daysFromNow: number) => {
  const startTime = Date.now() + daysFromNow * DAY_MS;

  return {
    start: toGraphDateTime(startTime),
    end: toGraphDateTime(startTime + HOUR_MS),
  };
};

const buildSeriesMasterId = () => `series-${randomUUID()}`;

const buildSeriesMaster = ({
  seriesMasterId,
  daysFromNow,
}: {
  seriesMasterId: string;
  daysFromNow: number;
}): Event =>
  microsoftCalendarEvent({
    id: seriesMasterId,
    type: 'seriesMaster',
    subject: `Series master ${seriesMasterId}`,
    ...buildEventTimes(daysFromNow),
  });

const buildOccurrence = ({
  seriesMasterId,
  daysFromNow,
}: {
  seriesMasterId: string;
  daysFromNow: number;
}): Event =>
  microsoftCalendarEvent({
    id: `${seriesMasterId}-occurrence-${daysFromNow}`,
    type: 'occurrence',
    seriesMasterId,
    subject: `${seriesMasterId} in ${daysFromNow} days`,
    ...buildEventTimes(daysFromNow),
  });

const getSortedEventTitles = (events: Event[]) =>
  events.map(({ subject }) => subject ?? '').sort();

const getExpectedWakeUpTime = (earliestOccurrenceBeyondHorizon: Event) => {
  return new Date(
    Date.parse(`${earliestOccurrenceBeyondHorizon.start?.dateTime}Z`) -
      CALENDAR_RECURRING_EVENT_HORIZON_MS,
  );
};

describe('Microsoft calendar recurring event horizon (integration)', () => {
  const microsoft = setupMicrosoftMock({ handle: HANDLE });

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

  const runCalendarSync = async ({
    events,
    removedEventIds = [],
  }: {
    events: Event[];
    removedEventIds?: string[];
  }) => {
    microsoft.serveCalendarEvents(events, {
      deltaToken: `delta-token-${randomUUID()}`,
      removedEventIds,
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

  beforeAll(async () => {
    channel = await connectMessagingAccount({
      provider: ConnectedAccountProvider.MICROSOFT,
      handle: HANDLE,
    });

    ({ workspaceId } = await getCoreRepository<CalendarChannelEntity>(
      CalendarChannelEntity,
    ).findOneByOrFail({ id: channel.calendarChannelId }));
  }, 60000);

  afterEach(async () => {
    await removeRecurringEventWakeUpJobs();
    await global.testDataSource.query(
      `DELETE FROM core."pendingWakeUp" WHERE "ownerType" = $1 AND "ownerId" = $2`,
      [CALENDAR_RECURRING_EVENT_WAKE_UP_OWNER_TYPE, channel.calendarChannelId],
    );
  });

  afterAll(async () => {
    await channel?.cleanup().catch(() => undefined);
  });

  it('imports the occurrences of a series up to 90 days ahead instead of its master', async () => {
    const seriesMasterId = buildSeriesMasterId();
    const seriesMaster = buildSeriesMaster({
      seriesMasterId,
      daysFromNow: -20,
    });
    const occurrences = [-13, 10, 100].map((daysFromNow) =>
      buildOccurrence({ seriesMasterId, daysFromNow }),
    );
    const [pastOccurrence, upcomingOccurrence, occurrenceBeyondHorizon] =
      occurrences;

    microsoft.serveRecurringEventInstances({
      seriesMasterId,
      instances: occurrences,
    });

    await runCalendarSync({ events: [seriesMaster] });

    expect(
      await findImportedCalendarEventTitles(
        getSortedEventTitles([seriesMaster, ...occurrences]),
      ),
    ).toEqual(getSortedEventTitles([pastOccurrence, upcomingOccurrence]));
    expect(await findRecurringEventWakeUps()).toEqual([
      {
        id: expect.any(String),
        ownerKey: seriesMasterId,
        resumeAt: getExpectedWakeUpTime(occurrenceBeyondHorizon),
      },
    ]);
  }, 120000);

  it('keeps occurrences from more than five years back and finds the next one more than a year past the horizon', async () => {
    const seriesMasterId = buildSeriesMasterId();
    const seriesMaster = buildSeriesMaster({
      seriesMasterId,
      daysFromNow: -2200,
    });
    const occurrences = [-2200, 10, 600].map((daysFromNow) =>
      buildOccurrence({ seriesMasterId, daysFromNow }),
    );
    const [oldOccurrence, upcomingOccurrence, distantOccurrence] = occurrences;

    microsoft.serveRecurringEventInstances({
      seriesMasterId,
      instances: occurrences,
    });

    await runCalendarSync({ events: [seriesMaster] });

    expect(
      await findImportedCalendarEventTitles(getSortedEventTitles(occurrences)),
    ).toEqual(getSortedEventTitles([oldOccurrence, upcomingOccurrence]));
    expect(await findRecurringEventWakeUps()).toEqual([
      {
        id: expect.any(String),
        ownerKey: seriesMasterId,
        resumeAt: getExpectedWakeUpTime(distantOccurrence),
      },
    ]);
  }, 120000);

  it('lists a long series instead of fetching each of its occurrences', async () => {
    const seriesMasterId = buildSeriesMasterId();
    const seriesMaster = buildSeriesMaster({
      seriesMasterId,
      daysFromNow: -70,
    });
    const occurrences = Array.from({ length: 20 }, (_, week) => ({
      ...buildOccurrence({ seriesMasterId, daysFromNow: week * 7 - 70 }),
      body: { contentType: 'text' as const, content: `Agenda ${week}` },
    }));
    const singleFetchedEventIds: string[] = [];

    microsoft.serveRecurringEventInstances({
      seriesMasterId,
      instances: occurrences,
      pageSize: 6,
      onSingleEventFetch: (eventId) => singleFetchedEventIds.push(eventId),
    });

    await runCalendarSync({ events: [seriesMaster] });

    const importedEvents = await findRecordNodesByFilter<{
      title: string;
      description: string;
    }>('calendarEvent', 'calendarEvents', 'title description', {
      title: { in: getSortedEventTitles(occurrences) },
    });

    expect(
      importedEvents
        .map(({ title, description }) => ({ title, description }))
        .sort((first, second) => first.title.localeCompare(second.title)),
    ).toEqual(
      occurrences
        .map(({ subject, body }) => ({
          title: subject ?? '',
          description: body.content,
        }))
        .sort((first, second) => first.title.localeCompare(second.title)),
    );
    expect(singleFetchedEventIds).toHaveLength(
      MICROSOFT_CALENDAR_SERIES_LISTING_THRESHOLD,
    );
  }, 120000);

  it('arms a wake-up for a series that starts more than a year ahead', async () => {
    const seriesMasterId = buildSeriesMasterId();
    const seriesMaster = buildSeriesMaster({
      seriesMasterId,
      daysFromNow: 600,
    });
    const firstOccurrence = buildOccurrence({
      seriesMasterId,
      daysFromNow: 600,
    });

    microsoft.serveRecurringEventInstances({
      seriesMasterId,
      instances: [firstOccurrence],
    });

    await runCalendarSync({ events: [seriesMaster] });

    expect(await findRecurringEventWakeUps()).toEqual([
      {
        id: expect.any(String),
        ownerKey: seriesMasterId,
        resumeAt: getExpectedWakeUpTime(firstOccurrence),
      },
    ]);
  }, 120000);

  it('removes the occurrences a changed series no longer lists', async () => {
    const seriesMasterId = buildSeriesMasterId();
    const seriesMaster = buildSeriesMaster({ seriesMasterId, daysFromNow: 5 });
    const occurrences = [5, 12, 19].map((daysFromNow) =>
      buildOccurrence({ seriesMasterId, daysFromNow }),
    );
    const [firstOccurrence, cancelledOccurrence, lastOccurrence] = occurrences;

    microsoft.serveRecurringEventInstances({
      seriesMasterId,
      instances: occurrences,
    });

    await runCalendarSync({ events: [seriesMaster] });

    microsoft.serveRecurringEventInstances({
      seriesMasterId,
      instances: [firstOccurrence, lastOccurrence],
    });

    await runCalendarSync({ events: [seriesMaster] });

    expect(
      await findImportedCalendarEventTitles(getSortedEventTitles(occurrences)),
    ).toEqual(getSortedEventTitles([firstOccurrence, lastOccurrence]));
    expect(
      await findImportedCalendarEventTitles([
        cancelledOccurrence.subject ?? '',
      ]),
    ).toEqual([]);
  }, 120000);

  it('removes every occurrence of a deleted series', async () => {
    const seriesMasterId = buildSeriesMasterId();
    const seriesMaster = buildSeriesMaster({ seriesMasterId, daysFromNow: 5 });
    const occurrences = [5, 12].map((daysFromNow) =>
      buildOccurrence({ seriesMasterId, daysFromNow }),
    );

    microsoft.serveRecurringEventInstances({
      seriesMasterId,
      instances: occurrences,
    });

    await runCalendarSync({ events: [seriesMaster] });

    expect(
      await findImportedCalendarEventTitles(getSortedEventTitles(occurrences)),
    ).toEqual(getSortedEventTitles(occurrences));

    await runCalendarSync({
      events: [],
      removedEventIds: [seriesMasterId],
    });

    expect(
      await findImportedCalendarEventTitles(getSortedEventTitles(occurrences)),
    ).toEqual([]);
  }, 120000);

  it('imports the occurrences that come within 90 days when the series wakes up', async () => {
    const seriesMasterId = buildSeriesMasterId();
    const seriesMaster = buildSeriesMaster({ seriesMasterId, daysFromNow: 10 });
    const upcomingOccurrence = buildOccurrence({
      seriesMasterId,
      daysFromNow: 10,
    });
    const occurrenceBeyondHorizon = buildOccurrence({
      seriesMasterId,
      daysFromNow: 100,
    });

    microsoft.serveRecurringEventInstances({
      seriesMasterId,
      instances: [upcomingOccurrence, occurrenceBeyondHorizon],
    });

    await runCalendarSync({ events: [seriesMaster] });

    const [recurringEventWakeUp] = await findRecurringEventWakeUps();
    const occurrenceNowWithinHorizon = buildOccurrence({
      seriesMasterId,
      daysFromNow: 80,
    });

    microsoft.serveRecurringEventInstances({
      seriesMasterId,
      instances: [upcomingOccurrence, occurrenceNowWithinHorizon],
    });

    await runRecurringEventWakeUp(recurringEventWakeUp.id);
    await runCalendarChannelEventsImport(channel.calendarChannelId);

    expect(
      await findImportedCalendarEventTitles([
        occurrenceNowWithinHorizon.subject ?? '',
      ]),
    ).toEqual([occurrenceNowWithinHorizon.subject]);
    expect(await findRecurringEventWakeUps()).toEqual([]);
  }, 120000);

  it('removes the wake-up once the series is deleted', async () => {
    const seriesMasterId = buildSeriesMasterId();
    const seriesMaster = buildSeriesMaster({ seriesMasterId, daysFromNow: 10 });

    microsoft.serveRecurringEventInstances({
      seriesMasterId,
      instances: [10, 100].map((daysFromNow) =>
        buildOccurrence({ seriesMasterId, daysFromNow }),
      ),
    });

    await runCalendarSync({ events: [seriesMaster] });

    const [recurringEventWakeUp] = await findRecurringEventWakeUps();

    microsoft.failRecurringEventInstances({
      seriesMasterId,
      failure: {
        status: 404,
        code: 'ErrorItemNotFound',
        message: 'The specified object was not found in the store.',
      },
    });

    await runRecurringEventWakeUp(recurringEventWakeUp.id);

    expect(await findRecurringEventWakeUps()).toEqual([]);
  }, 120000);
});
