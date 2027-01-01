import { Injectable, type OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { CalendarChannelSyncStage } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { Any, Repository } from 'typeorm';

import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { type PendingWakeUpEntity } from 'src/engine/core-modules/pending-wake-up/entities/pending-wake-up.entity';
import { PendingWakeUpOwnerHandlerRegistryService } from 'src/engine/core-modules/pending-wake-up/services/pending-wake-up-owner-handler-registry.service';
import { PendingWakeUpService } from 'src/engine/core-modules/pending-wake-up/services/pending-wake-up.service';
import { type PendingWakeUpOwnerHandler } from 'src/engine/core-modules/pending-wake-up/types/pending-wake-up-owner-handler.type';
import { type PendingWakeUpOwnerState } from 'src/engine/core-modules/pending-wake-up/types/pending-wake-up-owner-state.type';
import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import {
  ConnectedAccountRefreshAccessTokenException,
  ConnectedAccountRefreshAccessTokenExceptionCode,
} from 'src/engine/metadata-modules/connected-account/exceptions/connected-account-refresh-tokens.exception';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { CALENDAR_RECURRING_EVENT_HORIZON_MS } from 'src/modules/calendar/calendar-event-import-manager/constants/calendar-recurring-event-horizon-ms.constant';
import { CALENDAR_RECURRING_EVENT_WAKE_UP_OWNER_TYPE } from 'src/modules/calendar/calendar-event-import-manager/constants/calendar-recurring-event-wake-up-owner-type.constant';
import { PAUSED_OR_FAILED_CALENDAR_CHANNEL_RECHECK_DELAY_MS } from 'src/modules/calendar/calendar-event-import-manager/constants/paused-or-failed-calendar-channel-recheck-delay-ms.constant';
import { CalendarGetCalendarEventsService } from 'src/modules/calendar/calendar-event-import-manager/services/calendar-get-events.service';
import { CalendarChannelSyncStatusService } from 'src/modules/calendar/common/services/calendar-channel-sync-status.service';
import { type CalendarChannelEventAssociationWorkspaceEntity } from 'src/modules/calendar/common/standard-objects/calendar-channel-event-association.workspace-entity';
@Injectable()
export class CalendarRecurringEventWakeUpService
  implements PendingWakeUpOwnerHandler<null>, OnModuleInit
{
  constructor(
    private readonly pendingWakeUpOwnerHandlerRegistryService: PendingWakeUpOwnerHandlerRegistryService,
    private readonly pendingWakeUpService: PendingWakeUpService,
    @InjectRepository(CalendarChannelEntity)
    private readonly calendarChannelRepository: Repository<CalendarChannelEntity>,
    private readonly calendarGetCalendarEventsService: CalendarGetCalendarEventsService,
    private readonly calendarChannelSyncStatusService: CalendarChannelSyncStatusService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    @InjectCacheStorage(CacheStorageNamespace.ModuleCalendar)
    private readonly cacheStorage: CacheStorageService,
  ) {}

  onModuleInit(): void {
    this.pendingWakeUpOwnerHandlerRegistryService.register(
      CALENDAR_RECURRING_EVENT_WAKE_UP_OWNER_TYPE,
      this,
    );
  }

  async scheduleImmediateWakeUpForRecurringEvents({
    workspaceId,
    calendarChannelId,
    recurringEventExternalIds,
  }: {
    workspaceId: string;
    calendarChannelId: string;
    recurringEventExternalIds: string[];
  }): Promise<void> {
    for (const recurringEventExternalId of recurringEventExternalIds) {
      await this.scheduleWakeUpForRecurringEvent({
        workspaceId,
        calendarChannelId,
        recurringEventExternalId,
        wakeUpAt: new Date(),
      });
    }
  }

  async getOwnerState(): Promise<PendingWakeUpOwnerState<null>> {
    return { status: 'WAITING', owner: null };
  }

  async getReadPermissions() {
    return null;
  }

  async resolve({ wakeUp }: { wakeUp: PendingWakeUpEntity }): Promise<void> {
    const {
      workspaceId,
      ownerId: calendarChannelId,
      ownerKey: recurringEventExternalId,
    } = wakeUp;

    const calendarChannel = await this.calendarChannelRepository.findOne({
      where: { id: calendarChannelId, workspaceId },
      relations: ['connectedAccount', 'workspace'],
    });

    if (!isDefined(calendarChannel)) {
      await this.pendingWakeUpService.claim({
        workspaceId,
        wakeUpId: wakeUp.id,
      });

      return;
    }

    if (
      !calendarChannel.isSyncEnabled ||
      calendarChannel.syncStage === CalendarChannelSyncStage.FAILED ||
      calendarChannel.workspace?.activationStatus !==
        WorkspaceActivationStatus.ACTIVE
    ) {
      await this.postponeWakeUpForRecurringEvent({
        workspaceId,
        calendarChannelId,
        recurringEventExternalId,
      });

      return;
    }

    const recurringEventHorizon = new Date(
      Date.now() + CALENDAR_RECURRING_EVENT_HORIZON_MS,
    );

    const recurringEventInstances = await this.calendarGetCalendarEventsService
      .getUpcomingRecurringEventInstances({
        connectedAccount: calendarChannel.connectedAccount,
        recurringEventExternalId,
        recurringEventHorizon,
      })
      .catch(async (error: unknown) => {
        if (!(error instanceof ConnectedAccountRefreshAccessTokenException)) {
          throw error;
        }

        switch (error.code) {
          case ConnectedAccountRefreshAccessTokenExceptionCode.INVALID_REFRESH_TOKEN:
          case ConnectedAccountRefreshAccessTokenExceptionCode.REFRESH_TOKEN_NOT_FOUND:
            await this.calendarChannelSyncStatusService.markAsFailedInsufficientPermissionsAndFlushCalendarEventsToImport(
              [calendarChannelId],
              workspaceId,
            );

            return null;
          default:
            throw error;
        }
      });

    if (!isDefined(recurringEventInstances)) {
      await this.postponeWakeUpForRecurringEvent({
        workspaceId,
        calendarChannelId,
        recurringEventExternalId,
      });

      return;
    }

    const {
      instanceExternalIdsWithinHorizon,
      earliestInstanceStartTimeBeyondHorizon,
    } = recurringEventInstances;

    await this.queueInstancesNotYetImported({
      workspaceId,
      calendarChannelId,
      instanceExternalIdsWithinHorizon,
    });

    if (!isDefined(earliestInstanceStartTimeBeyondHorizon)) {
      await this.pendingWakeUpService.claim({
        workspaceId,
        wakeUpId: wakeUp.id,
      });

      return;
    }

    const nextWakeUpAt = new Date(
      earliestInstanceStartTimeBeyondHorizon -
        CALENDAR_RECURRING_EVENT_HORIZON_MS,
    );

    await this.scheduleWakeUpForRecurringEvent({
      workspaceId,
      calendarChannelId,
      recurringEventExternalId,
      wakeUpAt: nextWakeUpAt,
    });
  }

  private async queueInstancesNotYetImported({
    workspaceId,
    calendarChannelId,
    instanceExternalIdsWithinHorizon,
  }: {
    workspaceId: string;
    calendarChannelId: string;
    instanceExternalIdsWithinHorizon: string[];
  }): Promise<void> {
    if (instanceExternalIdsWithinHorizon.length === 0) {
      return;
    }

    const importedInstanceAssociations = await this.workspaceOrmManager
      .getRepositoryWithoutPermissionChecks<CalendarChannelEventAssociationWorkspaceEntity>(
        'calendarChannelEventAssociation',
      )
      .find({
        where: {
          calendarChannelId,
          eventExternalId: Any(instanceExternalIdsWithinHorizon),
        },
        select: { eventExternalId: true },
      });

    const importedInstanceExternalIds = new Set(
      importedInstanceAssociations.map(
        ({ eventExternalId }) => eventExternalId,
      ),
    );

    const instanceExternalIdsNotYetImported =
      instanceExternalIdsWithinHorizon.filter(
        (instanceExternalId) =>
          !importedInstanceExternalIds.has(instanceExternalId),
      );

    if (instanceExternalIdsNotYetImported.length === 0) {
      return;
    }

    const calendarEventIdsToImportCacheKey = `calendar-events-to-import:${workspaceId}:${calendarChannelId}`;

    await this.cacheStorage.setAdd(
      calendarEventIdsToImportCacheKey,
      instanceExternalIdsNotYetImported,
    );
  }

  private async postponeWakeUpForRecurringEvent({
    workspaceId,
    calendarChannelId,
    recurringEventExternalId,
  }: {
    workspaceId: string;
    calendarChannelId: string;
    recurringEventExternalId: string;
  }): Promise<void> {
    await this.scheduleWakeUpForRecurringEvent({
      workspaceId,
      calendarChannelId,
      recurringEventExternalId,
      wakeUpAt: new Date(
        Date.now() + PAUSED_OR_FAILED_CALENDAR_CHANNEL_RECHECK_DELAY_MS,
      ),
    });
  }

  private async scheduleWakeUpForRecurringEvent({
    workspaceId,
    calendarChannelId,
    recurringEventExternalId,
    wakeUpAt,
  }: {
    workspaceId: string;
    calendarChannelId: string;
    recurringEventExternalId: string;
    wakeUpAt: Date;
  }): Promise<void> {
    await this.pendingWakeUpService.arm({
      workspaceId,
      owner: {
        type: CALENDAR_RECURRING_EVENT_WAKE_UP_OWNER_TYPE,
        id: calendarChannelId,
        key: recurringEventExternalId,
      },
      condition: { type: 'TIME', resumeAt: wakeUpAt.toISOString() },
    });
  }
}
