import { Injectable } from '@nestjs/common';

import { type GraphError } from '@microsoft/microsoft-graph-client';
import { type Event } from '@microsoft/microsoft-graph-types';
import chunk from 'lodash.chunk';
import { isDefined } from 'twenty-shared/utils';

import { MicrosoftCalendarEventsImportErrorHandler } from 'src/modules/calendar/calendar-event-import-manager/drivers/microsoft-calendar/services/microsoft-calendar-events-import-error-handler.service';
import { formatMicrosoftCalendarEvents } from 'src/modules/calendar/calendar-event-import-manager/drivers/microsoft-calendar/utils/format-microsoft-calendar-event.util';
import { type FetchedCalendarEvent } from 'src/modules/calendar/common/types/fetched-calendar-event.type';
import { MicrosoftOAuth2ClientProvider } from 'src/modules/connected-account/oauth2-client-manager/drivers/microsoft/microsoft-oauth2-client.provider';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

const MICROSOFT_MAILBOX_CONCURRENCY_LIMIT = 4;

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

    const events: Event[] = [];

    for (const concurrentEventExternalIds of chunk(
      eventExternalIds,
      MICROSOFT_MAILBOX_CONCURRENCY_LIMIT,
    )) {
      const fetchedEvents: (Event | null)[] = await Promise.all(
        concurrentEventExternalIds.map((eventExternalId) =>
          microsoftClient
            .api(`/me/calendar/events/${eventExternalId}`)
            .header('Prefer', 'outlook.body-content-type="text"')
            .get()
            .catch((error: GraphError) => {
              if (error.statusCode === 404) {
                return null;
              }

              return this.microsoftCalendarEventsImportErrorHandler.handleError(
                error,
              );
            }),
        ),
      );

      events.push(...fetchedEvents.filter(isDefined));
    }

    return formatMicrosoftCalendarEvents(events);
  }
}
