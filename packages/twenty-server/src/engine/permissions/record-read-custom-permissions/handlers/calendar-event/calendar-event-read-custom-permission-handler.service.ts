import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED } from 'twenty-shared/constants';
import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import { CalendarChannelVisibility } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { In, Repository } from 'typeorm';

import { RecordReadCustomPermissionHandler } from 'src/engine/permissions/record-read-custom-permissions/decorators/record-read-custom-permission-handler.decorator';
import {
  type RecordReadCustomPermissionEventsInput,
  type RecordReadCustomPermissionHandlerService,
  type RecordReadCustomPermissionRecordsInput,
} from 'src/engine/permissions/record-read-custom-permissions/types/record-read-custom-permission-handler-service.type';
import { maskEventFields } from 'src/engine/permissions/record-read-custom-permissions/utils/mask-event-fields.util';
import { maskRecordFields } from 'src/engine/permissions/record-read-custom-permissions/utils/mask-record-fields.util';
import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { isChannelVisibilityEnforcedByPrincipalBaseAccessRole } from 'src/engine/permissions/channel-visibility/utils/is-channel-visibility-enforced-by-principal-base-access-role.util';
import { isPermissionMainPrincipalWorkspaceMember } from 'src/engine/permissions/internal/principal/utils/is-permission-main-principal-workspace-member.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { type CalendarChannelEventAssociationWorkspaceEntity } from 'src/modules/calendar/common/standard-objects/calendar-channel-event-association.workspace-entity';

const CALENDAR_EVENT_MASKED_VALUES = {
  title: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
  description: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
  // Holds the indexed words of the event
  searchVector: null,
};

const RESTRICTED_CALENDAR_EVENT_FIELD_NAMES = Object.keys(
  CALENDAR_EVENT_MASKED_VALUES,
);

@Injectable()
@RecordReadCustomPermissionHandler('calendarEvent')
export class CalendarEventReadCustomPermissionHandlerService implements RecordReadCustomPermissionHandlerService {
  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    @InjectRepository(CalendarChannelEntity)
    private readonly calendarChannelRepository: Repository<CalendarChannelEntity>,
  ) {}

  public async applyToRecords({
    records,
    authContext,
  }: RecordReadCustomPermissionRecordsInput): Promise<void> {
    if (isChannelVisibilityEnforcedByPrincipalBaseAccessRole(authContext)) {
      return;
    }

    const restrictableCalendarEvents = records.filter((calendarEvent) =>
      RESTRICTED_CALENDAR_EVENT_FIELD_NAMES.some(
        (fieldName) => fieldName in calendarEvent,
      ),
    );

    if (restrictableCalendarEvents.length === 0) {
      return;
    }

    const visibleCalendarEventIds = await this.findVisibleCalendarEventIds({
      calendarEventIds: restrictableCalendarEvents.map(
        (calendarEvent) => calendarEvent.id,
      ),
      workspaceId: authContext.workspace.id,
    });

    for (const calendarEvent of restrictableCalendarEvents) {
      if (visibleCalendarEventIds.has(calendarEvent.id)) {
        continue;
      }

      Object.assign(
        calendarEvent,
        maskRecordFields({
          record: calendarEvent,
          maskedValueByFieldName: CALENDAR_EVENT_MASKED_VALUES,
        }),
      );
    }
  }

  public async applyToEvents<TEvent extends ObjectRecordEvent>({
    events,
    permissionsPrincipals,
  }: RecordReadCustomPermissionEventsInput<TEvent>): Promise<TEvent[]> {
    if (
      isPermissionMainPrincipalWorkspaceMember(
        permissionsPrincipals.mainPrincipal,
      )
    ) {
      return events;
    }

    const visibleCalendarEventIds = await this.findVisibleCalendarEventIds({
      calendarEventIds: events.map((event) => event.recordId),
      workspaceId: permissionsPrincipals.workspaceId,
    });

    return events.map((event) =>
      visibleCalendarEventIds.has(event.recordId)
        ? event
        : maskEventFields({
            event,
            maskedValueByFieldName: CALENDAR_EVENT_MASKED_VALUES,
          }),
    );
  }

  private async findVisibleCalendarEventIds({
    calendarEventIds: requestedCalendarEventIds,
    workspaceId,
  }: {
    calendarEventIds: string[];
    workspaceId: string;
  }): Promise<Set<string>> {
    const calendarEventIds = [...new Set(requestedCalendarEventIds)].filter(
      isDefined,
    );

    if (calendarEventIds.length === 0) {
      return new Set();
    }

    const calendarChannelEventAssociations =
      await this.workspaceOrmManager.executeInWorkspaceContext(
        async () =>
          this.workspaceOrmManager
            .getRepositoryWithoutPermissionChecks<CalendarChannelEventAssociationWorkspaceEntity>(
              'calendarChannelEventAssociation',
            )
            .find({
              where: { calendarEventId: In(calendarEventIds) },
            }),
        buildSystemAuthContext(workspaceId),
        { lite: true },
      );

    const calendarChannelIds = [
      ...new Set(
        calendarChannelEventAssociations.map(
          (association) => association.calendarChannelId,
        ),
      ),
    ];

    if (calendarChannelIds.length === 0) {
      return new Set();
    }

    const visibleCalendarChannels = await this.calendarChannelRepository.find({
      where: {
        id: In(calendarChannelIds),
        workspaceId,
        visibility: CalendarChannelVisibility.SHARE_EVERYTHING,
      },
      select: { id: true },
    });

    const visibleCalendarChannelIds = new Set(
      visibleCalendarChannels.map((calendarChannel) => calendarChannel.id),
    );

    return new Set(
      calendarChannelEventAssociations
        .filter((association) =>
          visibleCalendarChannelIds.has(association.calendarChannelId),
        )
        .map((association) => association.calendarEventId),
    );
  }
}
