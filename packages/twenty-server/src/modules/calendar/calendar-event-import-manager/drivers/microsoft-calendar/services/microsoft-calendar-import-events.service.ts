import { Injectable } from '@nestjs/common';

import {
  type Client,
  type GraphError,
  type PageCollection,
  PageIterator,
} from '@microsoft/microsoft-graph-client';
import { type Event } from '@microsoft/microsoft-graph-types';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { CALENDAR_RECURRING_EVENT_HORIZON_MS } from 'src/modules/calendar/calendar-event-import-manager/constants/calendar-recurring-event-horizon-ms.constant';
import { MICROSOFT_CALENDAR_INSTANCES_MAX_WINDOW_MS } from 'src/modules/calendar/calendar-event-import-manager/drivers/microsoft-calendar/constants/microsoft-calendar-instances-max-window-ms.constant';
import { MICROSOFT_CALENDAR_INSTANCES_PAGE_SIZE } from 'src/modules/calendar/calendar-event-import-manager/drivers/microsoft-calendar/constants/microsoft-calendar-instances-page-size.constant';
import { MICROSOFT_CALENDAR_SERIES_LISTING_THRESHOLD } from 'src/modules/calendar/calendar-event-import-manager/drivers/microsoft-calendar/constants/microsoft-calendar-series-listing-threshold.constant';
import { MICROSOFT_CALENDAR_TEXT_BODY_HEADERS } from 'src/modules/calendar/calendar-event-import-manager/drivers/microsoft-calendar/constants/microsoft-calendar-text-body-headers.constant';
import { MicrosoftCalendarEventsImportErrorHandler } from 'src/modules/calendar/calendar-event-import-manager/drivers/microsoft-calendar/services/microsoft-calendar-events-import-error-handler.service';
import { type MicrosoftCalendarSeriesInstance } from 'src/modules/calendar/calendar-event-import-manager/drivers/microsoft-calendar/types/microsoft-calendar-series-instance.type';
import { formatMicrosoftCalendarEvents } from 'src/modules/calendar/calendar-event-import-manager/drivers/microsoft-calendar/utils/format-microsoft-calendar-event.util';
import { type FetchedCalendarEvent } from 'src/modules/calendar/common/types/fetched-calendar-event.type';
import { MicrosoftOAuth2ClientProvider } from 'src/modules/connected-account/oauth2-client-manager/drivers/microsoft/microsoft-oauth2-client.provider';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

@Injectable()
export class MicrosoftCalendarImportEventsService {
  constructor(
    private readonly microsoftOAuth2ClientProvider: MicrosoftOAuth2ClientProvider,
    private readonly microsoftCalendarEventsImportErrorHandler: MicrosoftCalendarEventsImportErrorHandler,
  ) {}

  public async getCalendarEvents(
    connectedAccount: Pick<ConnectedAccountEntity, 'provider' | 'id'>,
    eventExternalIds: string[],
  ): Promise<FetchedCalendarEvent[]> {
    const microsoftClient = await this.microsoftOAuth2ClientProvider.getClient(
      connectedAccount.id,
    );

    const requestedEventExternalIds = new Set(eventExternalIds);
    const eventsByExternalId = new Map<string, Event>();
    const fetchedEventCountBySeriesMasterId = new Map<string, number>();

    for (const eventExternalId of requestedEventExternalIds) {
      if (eventsByExternalId.has(eventExternalId)) {
        continue;
      }

      const event = await this.fetchEvent(microsoftClient, eventExternalId);

      if (!isDefined(event)) {
        continue;
      }

      eventsByExternalId.set(eventExternalId, event);

      const { seriesMasterId } = event;

      if (!isNonEmptyString(seriesMasterId)) {
        continue;
      }

      const fetchedEventCount =
        (fetchedEventCountBySeriesMasterId.get(seriesMasterId) ?? 0) + 1;

      fetchedEventCountBySeriesMasterId.set(seriesMasterId, fetchedEventCount);

      if (fetchedEventCount < MICROSOFT_CALENDAR_SERIES_LISTING_THRESHOLD) {
        continue;
      }

      const instances = await this.listSeriesInstancesAround({
        microsoftClient,
        seriesMasterId,
        eventStartTime: Date.parse(`${event.start?.dateTime}Z`),
      });

      for (const instance of instances) {
        if (requestedEventExternalIds.has(instance.id)) {
          eventsByExternalId.set(instance.id, instance);
        }
      }
    }

    return formatMicrosoftCalendarEvents([...eventsByExternalId.values()]);
  }

  private async fetchEvent(
    microsoftClient: Client,
    eventExternalId: string,
  ): Promise<Event | null> {
    return microsoftClient
      .api(`/me/calendar/events/${eventExternalId}`)
      .headers(MICROSOFT_CALENDAR_TEXT_BODY_HEADERS)
      .get()
      .catch((error: GraphError) => {
        if (error.statusCode === 404) {
          return null;
        }

        return this.microsoftCalendarEventsImportErrorHandler.handleError(
          error,
        );
      });
  }

  private async listSeriesInstancesAround({
    microsoftClient,
    seriesMasterId,
    eventStartTime,
  }: {
    microsoftClient: Client;
    seriesMasterId: string;
    eventStartTime: number;
  }): Promise<MicrosoftCalendarSeriesInstance[]> {
    const windowEndTime = Math.min(
      eventStartTime + MICROSOFT_CALENDAR_INSTANCES_MAX_WINDOW_MS / 2,
      Date.now() + CALENDAR_RECURRING_EVENT_HORIZON_MS,
    );
    const instances: MicrosoftCalendarSeriesInstance[] = [];

    try {
      const firstPage: PageCollection = await microsoftClient
        .api(`/me/events/${seriesMasterId}/instances`)
        .headers(MICROSOFT_CALENDAR_TEXT_BODY_HEADERS)
        .query({
          startDateTime: new Date(
            windowEndTime - MICROSOFT_CALENDAR_INSTANCES_MAX_WINDOW_MS,
          ).toISOString(),
          endDateTime: new Date(windowEndTime).toISOString(),
        })
        .top(MICROSOFT_CALENDAR_INSTANCES_PAGE_SIZE)
        .get();

      await new PageIterator(
        microsoftClient,
        firstPage,
        (instance) => {
          instances.push(instance);

          return true;
        },
        { headers: MICROSOFT_CALENDAR_TEXT_BODY_HEADERS },
      ).iterate();

      return instances;
    } catch (error) {
      if (error.statusCode === 404) {
        return [];
      }

      return this.microsoftCalendarEventsImportErrorHandler.handleError(error);
    }
  }
}
