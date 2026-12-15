import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Any, Repository } from 'typeorm';

import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { WorkspaceInternalImportService } from 'src/engine/core-modules/workspace/services/workspace-internal-import.service';
import { type CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { BlocklistRepository } from 'src/modules/blocklist/repositories/blocklist.repository';
import { CalendarEventCleanerService } from 'src/modules/calendar/calendar-event-cleaner/services/calendar-event-cleaner.service';
import { CalendarCursorService } from 'src/modules/calendar/calendar-event-import-manager/services/calendar-cursor.service';
import { CALENDAR_EVENT_IMPORT_BATCH_SIZE } from 'src/modules/calendar/calendar-event-import-manager/constants/calendar-event-import-batch-size';
import {
  CalendarEventImportDriverException,
  CalendarEventImportDriverExceptionCode,
} from 'src/modules/calendar/calendar-event-import-manager/drivers/exceptions/calendar-event-import-driver.exception';
import {
  CalendarEventImportErrorHandlerService,
  CalendarEventImportSyncStep,
} from 'src/modules/calendar/calendar-event-import-manager/services/calendar-event-import-exception-handler.service';
import { CalendarImportEventsService } from 'src/modules/calendar/calendar-event-import-manager/services/calendar-import-events.service';
import { CalendarSaveEventsService } from 'src/modules/calendar/calendar-event-import-manager/services/calendar-save-events.service';
import { filterEventsAndReturnEventsToRemove } from 'src/modules/calendar/calendar-event-import-manager/utils/filter-events-and-return-events-to-remove.util';
import { CalendarChannelSyncStatusService } from 'src/modules/calendar/common/services/calendar-channel-sync-status.service';
import { type CalendarChannelEventAssociationWorkspaceEntity } from 'src/modules/calendar/common/standard-objects/calendar-channel-event-association.workspace-entity';
import { EmailAliasManagerService } from 'src/modules/connected-account/email-alias-manager/services/email-alias-manager.service';
import { type WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';
import { getCalendarImportCacheKeys } from 'src/modules/calendar/common/utils/get-calendar-import-cache-keys.util';

@Injectable()
export class CalendarEventsImportService {
  constructor(
    @InjectCacheStorage(CacheStorageNamespace.ModuleCalendar)
    private readonly cacheStorage: CacheStorageService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly blocklistRepository: BlocklistRepository,
    private readonly calendarEventCleanerService: CalendarEventCleanerService,
    private readonly calendarChannelSyncStatusService: CalendarChannelSyncStatusService,
    private readonly calendarSaveEventsService: CalendarSaveEventsService,
    private readonly calendarEventImportErrorHandlerService: CalendarEventImportErrorHandlerService,
    private readonly calendarImportEventsService: CalendarImportEventsService,
    private readonly emailAliasManagerService: EmailAliasManagerService,
    @InjectRepository(UserWorkspaceEntity)
    private readonly userWorkspaceRepository: Repository<UserWorkspaceEntity>,
    private readonly workspaceInternalImportService: WorkspaceInternalImportService,
    private readonly calendarCursorService: CalendarCursorService,
  ) {}

  public async processCalendarEventsImport(
    calendarChannel: CalendarChannelEntity,
    connectedAccount: ConnectedAccountEntity,
    workspaceId: string,
  ): Promise<void> {
    await this.calendarChannelSyncStatusService.markAsCalendarEventsImportOngoing(
      [calendarChannel.id],
      workspaceId,
    );

    const authContext = buildSystemAuthContext(workspaceId);
    const calendarEventIdsToImportCacheKey = getCalendarImportCacheKeys({
      workspaceId,
      calendarChannelId: calendarChannel.id,
    }).eventIdsToImport;

    await this.workspaceOrmManager.executeInWorkspaceContext(
      async () => {
        const eventIdsToFetch: string[] = await this.cacheStorage.setPop(
          calendarEventIdsToImportCacheKey,
          CALENDAR_EVENT_IMPORT_BATCH_SIZE,
        );

        try {
          if (!eventIdsToFetch || eventIdsToFetch.length === 0) {
            await this.calendarCursorService.commitStagedCursorIfAllEventsImported(
              { calendarChannelId: calendarChannel.id, workspaceId },
            );

            await this.calendarChannelSyncStatusService.markAsCalendarEventSyncCompleted(
              [calendarChannel.id],
              workspaceId,
            );

            return;
          }

          const calendarEvents =
            await this.calendarImportEventsService.getCalendarEvents(
              connectedAccount,
              eventIdsToFetch,
            );

          const userWorkspace = await this.userWorkspaceRepository.findOne({
            where: {
              id: connectedAccount.userWorkspaceId,
            },
          });

          const workspaceMemberRepository =
            this.workspaceOrmManager.getRepositoryWithoutPermissionChecks<WorkspaceMemberWorkspaceEntity>(
              'workspaceMember',
            );

          const workspaceMember = userWorkspace
            ? await workspaceMemberRepository.findOne({
                where: { userId: userWorkspace.userId },
              })
            : null;

          const blocklist =
            await this.blocklistRepository.getEntriesApplicableToWorkspaceMember(
              {
                workspaceMemberId: workspaceMember?.id ?? null,
                workspaceId,
              },
            );

          if (!isDefined(connectedAccount.handleAliases)) {
            connectedAccount.handleAliases =
              await this.emailAliasManagerService.refreshHandleAliases(
                connectedAccount,
                workspaceId,
              );
          }

          if (
            !isDefined(connectedAccount.handleAliases) ||
            !isDefined(calendarChannel.handle)
          ) {
            throw new CalendarEventImportDriverException(
              'Calendar channel handle or Handle aliases are required',
              CalendarEventImportDriverExceptionCode.CHANNEL_MISCONFIGURED,
            );
          }

          const isInternalImportEnabled =
            await this.workspaceInternalImportService.isInternalImportEnabled({
              workspaceId,
            });

          const { filteredEvents, eventsToRemove } =
            filterEventsAndReturnEventsToRemove({
              primaryHandle: calendarChannel.handle,
              handleAliases: connectedAccount.handleAliases,
              events: calendarEvents,
              blocklist: blocklist
                .map((blocklistItem) => blocklistItem.handle)
                .filter(isDefined),
              excludePrivateEvents: calendarChannel.excludePrivateEvents,
              isInternalMessagesImportEnabled: isInternalImportEnabled,
            });

          const eventExternalIdsToRemove = eventsToRemove.map(
            (event) => event.id,
          );

          const BATCH_SIZE = 1000;

          for (let i = 0; i < filteredEvents.length; i = i + BATCH_SIZE) {
            const eventsBatch = filteredEvents.slice(i, i + BATCH_SIZE);

            await this.calendarSaveEventsService.saveCalendarEventsAndEnqueueContactCreationJob(
              eventsBatch,
              calendarChannel,
              connectedAccount,
              workspaceId,
            );
          }
          if (eventExternalIdsToRemove.length > 0) {
            const calendarChannelEventAssociationRepository =
              this.workspaceOrmManager.getRepositoryWithoutPermissionChecks<CalendarChannelEventAssociationWorkspaceEntity>(
                'calendarChannelEventAssociation',
              );

            const associationsToDelete =
              await calendarChannelEventAssociationRepository.find({
                where: {
                  eventExternalId: Any(eventExternalIdsToRemove),
                  calendarChannelId: calendarChannel.id,
                },
                select: { calendarEventId: true },
              });

            await calendarChannelEventAssociationRepository.delete({
              eventExternalId: Any(eventExternalIdsToRemove),
              calendarChannelId: calendarChannel.id,
            });

            await this.calendarEventCleanerService.deleteOrphanedCalendarEvents(
              {
                calendarEventIds: associationsToDelete.map(
                  ({ calendarEventId }) => calendarEventId,
                ),
                workspaceId,
              },
            );
          }

          await this.calendarCursorService.countImportedEvents({
            calendarChannelId: calendarChannel.id,
            workspaceId,
            importedEventsCount: eventIdsToFetch.length,
          });

          if (eventIdsToFetch.length < CALENDAR_EVENT_IMPORT_BATCH_SIZE) {
            await this.calendarCursorService.commitStagedCursorIfAllEventsImported(
              { calendarChannelId: calendarChannel.id, workspaceId },
            );

            await this.calendarChannelSyncStatusService.markAsCalendarEventSyncCompleted(
              [calendarChannel.id],
              workspaceId,
            );
          } else {
            await this.calendarChannelSyncStatusService.markAsCalendarEventsImportPending(
              [calendarChannel.id],
              workspaceId,
            );
          }
        } catch (error) {
          if (isNonEmptyArray(eventIdsToFetch)) {
            await this.cacheStorage.setAdd(
              calendarEventIdsToImportCacheKey,
              eventIdsToFetch,
            );
          }

          await this.calendarEventImportErrorHandlerService.handleDriverException(
            error,
            CalendarEventImportSyncStep.CALENDAR_EVENTS_IMPORT,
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
