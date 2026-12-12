import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { type ObjectRecordsPermissionsManifest } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { MessageChannelVisibility } from 'twenty-shared/types';
import { Repository } from 'typeorm';

import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { CALENDAR_CHANNEL_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'src/engine/permissions/channel-visibility/constants/calendar-channel-child-object-universal-identifiers.constant';
import { buildChannelVisibilityObjectRecordsPermissions } from 'src/engine/permissions/channel-visibility/utils/build-channel-visibility-object-records-permissions.util';
import { filterExistingFieldUniversalIdentifiers } from 'src/engine/permissions/channel-visibility/utils/filter-existing-field-universal-identifiers.util';
import { type BaseAccessRolePrincipal } from 'src/engine/permissions/principal-base-access-role/types/principal-base-access-role.type';
import { PrincipalBaseAccessRoleService } from 'src/engine/permissions/principal-base-access-role/services/principal-base-access-role.service';
import { buildPrincipalBaseAccessRoleObjectsRecordsPermissions } from 'src/engine/permissions/principal-base-access-role/utils/build-principal-base-access-role-objects-records-permissions.util';
import { getBaseAccessRolePrincipals } from 'src/engine/permissions/principal-base-access-role/utils/get-base-access-role-principals.util';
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
    private readonly principalBaseAccessRoleService: PrincipalBaseAccessRoleService,
  ) {}

  async syncRules(workspaceId: string): Promise<void> {
    const {
      flatWorkspaceMemberMaps,
      flatApplicationMaps,
      flatRoleTargetByApplicationIdMaps,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatWorkspaceMemberMaps',
      'flatApplicationMaps',
      'flatRoleTargetByApplicationIdMaps',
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

    const buildCalendarObjectsRecordsPermissions = (
      principal: BaseAccessRolePrincipal,
    ): ObjectRecordsPermissionsManifest[] => {
      if (principal.type === 'application') {
        return [];
      }

      return [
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
      ];
    };

    await this.principalBaseAccessRoleService.syncPrincipalBaseAccessRoles({
      workspaceId,
      objectUniversalIdentifiers: CALENDAR_CHANNEL_OBJECT_UNIVERSAL_IDENTIFIERS,
      principalBaseAccessRoles: getBaseAccessRolePrincipals({
        flatWorkspaceMemberMaps,
        flatApplicationMaps,
        flatRoleTargetByApplicationIdMaps,
      }).map((principal) => ({
        principal,
        recordsPermissions: {
          objects: buildPrincipalBaseAccessRoleObjectsRecordsPermissions({
            objectUniversalIdentifiers:
              CALENDAR_CHANNEL_OBJECT_UNIVERSAL_IDENTIFIERS,
            flatObjectMetadataMaps,
            objectsRecordsPermissions:
              buildCalendarObjectsRecordsPermissions(principal),
          }),
        },
      })),
    });
  }
}
