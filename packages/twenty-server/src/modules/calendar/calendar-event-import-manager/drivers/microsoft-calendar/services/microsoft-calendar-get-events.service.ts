import { Injectable } from '@nestjs/common';

import {
  type Client,
  type GraphError,
  type PageCollection,
  PageIterator,
} from '@microsoft/microsoft-graph-client';
import { isDefined } from 'twenty-shared/utils';

import { MICROSOFT_CALENDAR_INSTANCES_MAX_WINDOW_MS } from 'src/modules/calendar/calendar-event-import-manager/drivers/microsoft-calendar/constants/microsoft-calendar-instances-max-window-ms.constant';
import { MICROSOFT_CALENDAR_INSTANCES_PAGE_SIZE } from 'src/modules/calendar/calendar-event-import-manager/drivers/microsoft-calendar/constants/microsoft-calendar-instances-page-size.constant';
import { MicrosoftCalendarEventListFetchErrorHandler } from 'src/modules/calendar/calendar-event-import-manager/drivers/microsoft-calendar/services/microsoft-calendar-event-list-fetch-error-handler.service';
import { type MicrosoftCalendarEventListItem } from 'src/modules/calendar/calendar-event-import-manager/drivers/microsoft-calendar/types/microsoft-calendar-event-list-item.type';
import { getMicrosoftCalendarEventStartTime } from 'src/modules/calendar/calendar-event-import-manager/drivers/microsoft-calendar/utils/get-microsoft-calendar-event-start-time.util';
import { type GetCalendarEventsResponse } from 'src/modules/calendar/calendar-event-import-manager/services/calendar-get-events.service';
import { type CalendarRecurringEventInstances } from 'src/modules/calendar/calendar-event-import-manager/types/calendar-recurring-event-instances.type';
import { MicrosoftOAuth2ClientProvider } from 'src/modules/connected-account/oauth2-client-manager/drivers/microsoft/microsoft-oauth2-client.provider';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

@Injectable()
export class MicrosoftCalendarGetEventsService {
  constructor(
    private readonly microsoftOAuth2ClientProvider: MicrosoftOAuth2ClientProvider,
    private readonly microsoftCalendarEventListFetchErrorHandler: MicrosoftCalendarEventListFetchErrorHandler,
  ) {}

  public async getCalendarEvents({
    connectedAccount,
    syncCursor,
    recurringEventHorizon,
  }: {
    connectedAccount: Pick<ConnectedAccountEntity, 'provider' | 'id'>;
    syncCursor?: string;
    recurringEventHorizon: Date;
  }): Promise<GetCalendarEventsResponse> {
    const microsoftClient = await this.microsoftOAuth2ClientProvider.getClient(
      connectedAccount.id,
    );

    const { events, deltaLink } = await this.fetchAllPages(
      microsoftClient,
      microsoftClient
        .api(syncCursor || '/me/calendar/events/delta')
        .version('beta')
        .get(),
    );

    const calendarEventIds: string[] = [];
    const calendarEventIdsToDelete: string[] = [];
    const recurringEventExternalIdsBeyondHorizon: string[] = [];

    for (const event of events) {
      if (isDefined(event['@removed'])) {
        calendarEventIdsToDelete.push(event.id);
        continue;
      }

      if (event.type !== 'seriesMaster') {
        calendarEventIds.push(event.id);
        continue;
      }

      const {
        instanceExternalIdsWithinHorizon,
        earliestInstanceStartTimeBeyondHorizon,
      } = await this.listRecurringEventInstances({
        microsoftClient,
        recurringEventExternalId: event.id,
        recurringEventHorizon,
        startTime: getMicrosoftCalendarEventStartTime(event),
      });

      calendarEventIds.push(...instanceExternalIdsWithinHorizon);
      calendarEventIdsToDelete.push(event.id);

      if (isDefined(earliestInstanceStartTimeBeyondHorizon)) {
        recurringEventExternalIdsBeyondHorizon.push(event.id);
      }
    }

    return {
      calendarEventIds,
      calendarEventIdsToDelete,
      recurringEventExternalIdsBeyondHorizon,
      nextSyncCursor: deltaLink ?? '',
    };
  }

  public async getUpcomingRecurringEventInstances({
    connectedAccount,
    recurringEventExternalId,
    recurringEventHorizon,
  }: {
    connectedAccount: Pick<ConnectedAccountEntity, 'provider' | 'id'>;
    recurringEventExternalId: string;
    recurringEventHorizon: Date;
  }): Promise<CalendarRecurringEventInstances> {
    return this.listRecurringEventInstances({
      microsoftClient: await this.microsoftOAuth2ClientProvider.getClient(
        connectedAccount.id,
      ),
      recurringEventExternalId,
      recurringEventHorizon,
      startTime: Date.now(),
    });
  }

  private async listRecurringEventInstances({
    microsoftClient,
    recurringEventExternalId,
    recurringEventHorizon,
    startTime,
  }: {
    microsoftClient: Client;
    recurringEventExternalId: string;
    recurringEventHorizon: Date;
    startTime: number;
  }): Promise<CalendarRecurringEventInstances> {
    const horizonTime = recurringEventHorizon.getTime();
    const searchEndTime =
      horizonTime + MICROSOFT_CALENDAR_INSTANCES_MAX_WINDOW_MS;
    const instanceExternalIdsWithinHorizon: string[] = [];

    for (
      let windowStartTime = startTime;
      windowStartTime < searchEndTime;
      windowStartTime += MICROSOFT_CALENDAR_INSTANCES_MAX_WINDOW_MS
    ) {
      const { events: instances } = await this.fetchAllPages(
        microsoftClient,
        microsoftClient
          .api(`/me/events/${recurringEventExternalId}/instances`)
          .query({
            startDateTime: new Date(windowStartTime).toISOString(),
            endDateTime: new Date(
              windowStartTime + MICROSOFT_CALENDAR_INSTANCES_MAX_WINDOW_MS,
            ).toISOString(),
          })
          .select(['id', 'start'])
          .orderby('start/dateTime')
          .top(MICROSOFT_CALENDAR_INSTANCES_PAGE_SIZE)
          .get()
          .catch((error: GraphError) => {
            if (error.statusCode === 404) {
              return { value: [] };
            }

            throw error;
          }),
      );

      for (const instance of instances) {
        const instanceStartTime = getMicrosoftCalendarEventStartTime(instance);

        if (instanceStartTime >= horizonTime) {
          return {
            instanceExternalIdsWithinHorizon,
            earliestInstanceStartTimeBeyondHorizon: instanceStartTime,
          };
        }

        instanceExternalIdsWithinHorizon.push(instance.id);
      }
    }

    return {
      instanceExternalIdsWithinHorizon,
      earliestInstanceStartTimeBeyondHorizon: null,
    };
  }

  private async fetchAllPages(
    microsoftClient: Client,
    firstPage: Promise<PageCollection>,
  ): Promise<{ events: MicrosoftCalendarEventListItem[]; deltaLink?: string }> {
    const events: MicrosoftCalendarEventListItem[] = [];

    try {
      const pageIterator = new PageIterator(
        microsoftClient,
        await firstPage,
        (event) => {
          events.push(event);

          return true;
        },
      );

      await pageIterator.iterate();

      return { events, deltaLink: pageIterator.getDeltaLink() };
    } catch (error) {
      return this.microsoftCalendarEventListFetchErrorHandler.handleError(
        error,
      );
    }
  }
}
