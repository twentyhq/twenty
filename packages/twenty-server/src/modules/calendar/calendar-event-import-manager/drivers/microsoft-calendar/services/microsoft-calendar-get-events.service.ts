import { Injectable } from '@nestjs/common';

import {
  type Client,
  type GraphError,
  type PageCollection,
  PageIterator,
  type PageIteratorCallback,
} from '@microsoft/microsoft-graph-client';
import { type Event } from '@microsoft/microsoft-graph-types';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { MICROSOFT_CALENDAR_INSTANCES_MAX_WINDOW_MS } from 'src/modules/calendar/calendar-event-import-manager/drivers/microsoft-calendar/constants/microsoft-calendar-instances-max-window-ms.constant';
import { MICROSOFT_CALENDAR_INSTANCES_PAGE_SIZE } from 'src/modules/calendar/calendar-event-import-manager/drivers/microsoft-calendar/constants/microsoft-calendar-instances-page-size.constant';
import { MICROSOFT_CALENDAR_RECURRING_EVENT_INSTANCES_LOOKAHEAD_MS } from 'src/modules/calendar/calendar-event-import-manager/drivers/microsoft-calendar/constants/microsoft-calendar-recurring-event-instances-lookahead-ms.constant';
import { MicrosoftCalendarEventListFetchErrorHandler } from 'src/modules/calendar/calendar-event-import-manager/drivers/microsoft-calendar/services/microsoft-calendar-event-list-fetch-error-handler.service';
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

    const calendarEventIds: string[] = [];
    const calendarEventIdsToDelete: string[] = [];
    const seriesMasters: Event[] = [];

    const response: PageCollection = await microsoftClient
      .api(syncCursor || '/me/calendar/events/delta')
      .version('beta')
      .get()
      .catch((error: unknown) =>
        this.microsoftCalendarEventListFetchErrorHandler.handleError(error),
      );

    const callback: PageIteratorCallback = (data) => {
      if (data['@removed']) {
        calendarEventIdsToDelete.push(data.id);
      } else if (data.type === 'seriesMaster') {
        seriesMasters.push(data);
      } else {
        calendarEventIds.push(data.id);
      }

      return true;
    };

    const pageIterator = new PageIterator(microsoftClient, response, callback);

    await pageIterator.iterate().catch((error: unknown) => {
      this.microsoftCalendarEventListFetchErrorHandler.handleError(error);
    });

    const recurringEventExternalIdsBeyondHorizon: string[] = [];

    for (const seriesMaster of seriesMasters) {
      const seriesStartTime = getMicrosoftCalendarEventStartTime(seriesMaster);

      if (!isNonEmptyString(seriesMaster.id) || !isDefined(seriesStartTime)) {
        continue;
      }

      const {
        instanceExternalIdsWithinHorizon,
        earliestInstanceStartTimeBeyondHorizon,
      } = await this.listRecurringEventInstances({
        microsoftClient,
        recurringEventExternalId: seriesMaster.id,
        startTime: seriesStartTime,
        recurringEventHorizon,
      });

      calendarEventIds.push(...instanceExternalIdsWithinHorizon);
      calendarEventIdsToDelete.push(seriesMaster.id);

      if (isDefined(earliestInstanceStartTimeBeyondHorizon)) {
        recurringEventExternalIdsBeyondHorizon.push(seriesMaster.id);
      }
    }

    return {
      calendarEventIds,
      calendarEventIdsToDelete,
      recurringEventExternalIdsBeyondHorizon,
      nextSyncCursor: pageIterator.getDeltaLink() || '',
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
    const microsoftClient = await this.microsoftOAuth2ClientProvider.getClient(
      connectedAccount.id,
    );

    return this.listRecurringEventInstances({
      microsoftClient,
      recurringEventExternalId,
      startTime: Date.now(),
      recurringEventHorizon,
    });
  }

  private async listRecurringEventInstances({
    microsoftClient,
    recurringEventExternalId,
    startTime,
    recurringEventHorizon,
  }: {
    microsoftClient: Client;
    recurringEventExternalId: string;
    startTime: number;
    recurringEventHorizon: Date;
  }): Promise<CalendarRecurringEventInstances> {
    const instanceExternalIdsWithinHorizon: string[] = [];
    let earliestInstanceStartTimeBeyondHorizon: number | null = null;

    const endTime =
      recurringEventHorizon.getTime() +
      MICROSOFT_CALENDAR_RECURRING_EVENT_INSTANCES_LOOKAHEAD_MS;

    const windowStartTime = Math.max(
      startTime,
      endTime - MICROSOFT_CALENDAR_INSTANCES_MAX_WINDOW_MS,
    );

    const response: PageCollection | null = await microsoftClient
      .api(`/me/events/${recurringEventExternalId}/instances`)
      .query({
        startDateTime: new Date(windowStartTime).toISOString(),
        endDateTime: new Date(endTime).toISOString(),
      })
      .select(['id', 'start'])
      .top(MICROSOFT_CALENDAR_INSTANCES_PAGE_SIZE)
      .get()
      .catch((error: GraphError) => {
        if (error.statusCode === 404) {
          return null;
        }

        return this.microsoftCalendarEventListFetchErrorHandler.handleError(
          error,
        );
      });

    if (!isDefined(response)) {
      return {
        instanceExternalIdsWithinHorizon,
        earliestInstanceStartTimeBeyondHorizon,
      };
    }

    const callback: PageIteratorCallback = (instance: Event) => {
      const instanceStartTime = getMicrosoftCalendarEventStartTime(instance);

      if (!isNonEmptyString(instance.id) || !isDefined(instanceStartTime)) {
        return true;
      }

      if (instanceStartTime < recurringEventHorizon.getTime()) {
        instanceExternalIdsWithinHorizon.push(instance.id);
      } else {
        earliestInstanceStartTimeBeyondHorizon = Math.min(
          earliestInstanceStartTimeBeyondHorizon ?? instanceStartTime,
          instanceStartTime,
        );
      }

      return true;
    };

    await new PageIterator(microsoftClient, response, callback)
      .iterate()
      .catch((error: unknown) => {
        this.microsoftCalendarEventListFetchErrorHandler.handleError(error);
      });

    return {
      instanceExternalIdsWithinHorizon,
      earliestInstanceStartTimeBeyondHorizon,
    };
  }
}
