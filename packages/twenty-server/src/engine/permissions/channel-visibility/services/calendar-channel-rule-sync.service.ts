import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { MessageChannelVisibility } from 'twenty-shared/types';
import { Repository } from 'typeorm';

import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { CALENDAR_CHANNEL_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'src/engine/permissions/channel-visibility/constants/calendar-channel-child-object-universal-identifiers.constant';
import { buildChannelVisibilityObjectRecordsPermissions } from 'src/engine/permissions/channel-visibility/utils/build-channel-visibility-object-records-permissions.util';
import { filterExistingFieldUniversalIdentifiers } from 'src/engine/permissions/channel-visibility/utils/filter-existing-field-universal-identifiers.util';
import { WorkspaceMemberIndividualRoleService } from 'src/engine/permissions/workspace-member-individual-role/services/workspace-member-individual-role.service';
import { buildIndividualRoleObjectsRecordsPermissions } from 'src/engine/permissions/workspace-member-individual-role/utils/build-individual-role-objects-records-permissions.util';
import { getWorkspaceMemberIndividualRolePrincipals } from 'src/engine/permissions/workspace-member-individual-role/utils/get-workspace-member-individual-role-principals.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const { calendarEvent, callRecording } = STANDARD_OBJECTS;

const CALENDAR_CHANNEL_OBJECT_UNIVERSAL_IDENTIFIERS = [
  calendarEvent.universalIdentifier,
  ...CALENDAR_CHANNEL_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS,
  callRecording.universalIdentifier,
];

@Injectable()
export class CalendarChannelRuleSyncService {
  constructor(
    @InjectRepository(CalendarChannelEntity)
    private readonly calendarChannelRepository: Repository<CalendarChannelEntity>,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMemberIndividualRoleService: WorkspaceMemberIndividualRoleService,
  ) {}

  async syncRules(workspaceId: string): Promise<void> {
    const {
      flatWorkspaceMemberMaps,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatWorkspaceMemberMaps',
      'flatObjectMetadataMaps',
      'flatFieldMetadataMaps',
    ]);
    const keepExistingFields = (fieldUniversalIdentifiers: string[]) =>
      filterExistingFieldUniversalIdentifiers({
        fieldUniversalIdentifiers,
        flatFieldMetadataMaps,
      });
    const calendarChannels = await this.calendarChannelRepository.find({
      where: { workspaceId },
      relations: { connectedAccount: true },
    });

    await this.workspaceMemberIndividualRoleService.syncIndividualRoles({
      workspaceId,
      objectUniversalIdentifiers: CALENDAR_CHANNEL_OBJECT_UNIVERSAL_IDENTIFIERS,
      individualRoles: getWorkspaceMemberIndividualRolePrincipals({
        flatWorkspaceMemberMaps,
      }).map((principal) => ({
        principal,
        recordsPermissions: {
          objects: buildIndividualRoleObjectsRecordsPermissions({
            objectUniversalIdentifiers:
              CALENDAR_CHANNEL_OBJECT_UNIVERSAL_IDENTIFIERS,
            flatObjectMetadataMaps,
            objectsRecordsPermissions: [
              buildChannelVisibilityObjectRecordsPermissions({
                principal,
                channels: calendarChannels,
                objectUniversalIdentifier: calendarEvent.universalIdentifier,
                associationRelationFieldUniversalIdentifier:
                  calendarEvent.fields.calendarChannelEventAssociations
                    .universalIdentifier,
                channelIdFieldUniversalIdentifier:
                  STANDARD_OBJECTS.calendarChannelEventAssociation.fields
                    .calendarChannelId.universalIdentifier,
                unreadableFieldUniversalIdentifiersByVisibility: {
                  [MessageChannelVisibility.METADATA]: keepExistingFields([
                    calendarEvent.fields.title.universalIdentifier,
                    calendarEvent.fields.description.universalIdentifier,
                    calendarEvent.fields.callRecordings.universalIdentifier,
                  ]),
                },
                canUpdateRecords: true,
              }),
            ],
          }),
        },
      })),
    });
  }
}
