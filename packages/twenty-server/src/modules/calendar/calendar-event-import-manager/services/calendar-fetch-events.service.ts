import { Injectable, Logger } from '@nestjs/common';

import { Any, Not } from 'typeorm';

import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { CalendarEventCleanerService } from 'src/modules/calendar/calendar-event-cleaner/services/calendar-event-cleaner.service';
import { CalendarCursorService } from 'src/modules/calendar/calendar-event-import-manager/services/calendar-cursor.service';
import { CALENDAR_RECURRING_EVENT_HORIZON_MS } from 'src/modules/calendar/calendar-event-import-manager/constants/calendar-recurring-event-horizon-ms.constant';
import {
  CalendarEventImportErrorHandlerService,
  CalendarEventImportSyncStep,
} from 'src/modules/calendar/calendar-event-import-manager/services/calendar-event-import-exception-handler.service';
import { CalendarGetCalendarEventsService } from 'src/modules/calendar/calendar-event-import-manager/services/calendar-get-events.service';
import { CalendarRecurringEventWakeUpService } from 'src/modules/calendar/calendar-event-import-manager/services/calendar-recurring-event-wake-up.service';
import { CalendarChannelSyncStatusService } from 'src/modules/calendar/common/services/calendar-channel-sync-status.service';
import { type CalendarChannelEventAssociationWorkspaceEntity } from 'src/modules/calendar/common/standard-objects/calendar-channel-event-association.workspace-entity';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { type CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { getCalendarImportCacheKeys } from 'src/modules/calendar/common/utils/get-calendar-import-cache-keys.util';

@Injectable()
export class CalendarFetchEventsService {
  private readonly logger = new Logger(CalendarFetchEventsService.name);
  constructor(
    @InjectCacheStorage(CacheStorageNamespace.ModuleCalendar)
    private readonly cacheStorage: CacheStorageService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly calendarChannelSyncStatusService: CalendarChannelSyncStatusService,
    private readonly getCalendarEventsService: CalendarGetCalendarEventsService,
    private readonly calendarEventImportErrorHandlerService: CalendarEventImportErrorHandlerService,
    private readonly calendarEventCleanerService: CalendarEventCleanerService,
    private readonly calendarRecurringEventWakeUpService: CalendarRecurringEventWakeUpService,
    private readonly calendarCursorService: CalendarCursorService,
  ) {}

  public async fetchCalendarEvents(
    calendarChannel: CalendarChannelEntity,
    connectedAccount: ConnectedAccountEntity,
    workspaceId: string,
  ): Promise<void> {
    this.logger.log(
      `WorkspaceId: ${workspaceId}, CalendarChannelId: ${calendarChannel.id} - Fetching calendar events`,
    );

    await this.calendarChannelSyncStatusService.markAsCalendarEventListFetchOngoing(
      [calendarChannel.id],
      workspaceId,
    );

    const authContext = buildSystemAuthContext(workspaceId);

    await this.workspaceOrmManager.executeInWorkspaceContext(
      async () => {
        try {
          const recurringEventHorizon = new Date(
            Date.now() + CALENDAR_RECURRING_EVENT_HORIZON_MS,
          );

          const {
            calendarEventIds,
            calendarEventIdsToDelete,
            recurringEventExternalIdsBeyondHorizon,
            nextSyncCursor,
          } = await this.getCalendarEventsService.getCalendarEvents({
            connectedAccount,
            syncCursor: calendarChannel.syncCursor || undefined,
            recurringEventHorizon,
          });

          if (calendarEventIdsToDelete.length > 0) {
            const calendarChannelEventAssociationRepository =
              this.workspaceOrmManager.getRepositoryWithoutPermissionChecks<CalendarChannelEventAssociationWorkspaceEntity>(
                'calendarChannelEventAssociation',
              );

            const associationsToDelete =
              await calendarChannelEventAssociationRepository.find({
                where: [
                  {
                    eventExternalId: Any(calendarEventIdsToDelete),
                    calendarChannelId: calendarChannel.id,
                  },
                  {
                    recurringEventExternalId: Any(calendarEventIdsToDelete),
                    eventExternalId: Not(Any(calendarEventIds)),
                    calendarChannelId: calendarChannel.id,
                  },
                ],
                select: { id: true, calendarEventId: true },
              });

            if (associationsToDelete.length > 0) {
              await calendarChannelEventAssociationRepository.delete({
                id: Any(associationsToDelete.map(({ id }) => id)),
              });
            }

            await this.calendarEventCleanerService.deleteOrphanedCalendarEvents(
              {
                calendarEventIds: associationsToDelete.map(
                  ({ calendarEventId }) => calendarEventId,
                ),
                workspaceId,
              },
            );
          }

          await this.calendarRecurringEventWakeUpService.scheduleImmediateWakeUpForRecurringEvents(
            {
              workspaceId,
              calendarChannelId: calendarChannel.id,
              recurringEventExternalIds: recurringEventExternalIdsBeyondHorizon,
            },
          );

          const calendarEventIdsToImportCacheKey = getCalendarImportCacheKeys({
            workspaceId,
            calendarChannelId: calendarChannel.id,
          }).eventIdsToImport;

          if (calendarEventIds.length > 0) {
            await this.cacheStorage.setAdd(
              calendarEventIdsToImportCacheKey,
              calendarEventIds,
            );
          }

          const hasCalendarEventsToImport =
            (await this.cacheStorage.getSetLength(
              calendarEventIdsToImportCacheKey,
            )) > 0;

          if (hasCalendarEventsToImport) {
            await this.calendarCursorService.stageCursor({
              calendarChannelId: calendarChannel.id,
              workspaceId,
              nextSyncCursor,
            });

            await this.calendarChannelSyncStatusService.markAsCalendarEventsImportPending(
              [calendarChannel.id],
              workspaceId,
            );
          } else {
            await this.calendarCursorService.updateCursor({
              calendarChannelId: calendarChannel.id,
              workspaceId,
              nextSyncCursor,
            });

            await this.calendarChannelSyncStatusService.markAsCalendarEventSyncCompleted(
              [calendarChannel.id],
              workspaceId,
            );
          }
        } catch (error) {
          this.logger.error(
            `WorkspaceId: ${workspaceId}, CalendarChannelId: ${calendarChannel.id} - Calendar event fetch error: ${error.message}`,
          );
          await this.calendarEventImportErrorHandlerService.handleDriverException(
            error,
            CalendarEventImportSyncStep.CALENDAR_EVENT_LIST_FETCH,
            calendarChannel,
            workspaceId,
          );
        }
      },
      authContext,
      { lite: true },
    );
  }
}
