import { Injectable } from '@nestjs/common';

import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type ChannelVisibilityBypassingRolesDTO } from 'src/engine/permissions/internal/channel-visibility/dtos/channel-visibility-bypassing-roles.dto';
import { type RolesBypassingChannelVisibilityDTO } from 'src/engine/permissions/internal/channel-visibility/dtos/roles-bypassing-channel-visibility.dto';
import { computeRolesBypassingChannelVisibility } from 'src/engine/permissions/internal/channel-visibility/utils/compute-roles-bypassing-channel-visibility.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const NO_BYPASSING_ROLES: ChannelVisibilityBypassingRolesDTO = {
  isAdminRoleIncluded: false,
  otherRoleCount: 0,
};

@Injectable()
export class ChannelVisibilityBypassService {
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async findRolesBypassingChannelVisibility(
    workspaceId: string,
  ): Promise<RolesBypassingChannelVisibilityDTO> {
    const { flatRoleMaps, flatObjectMetadataMaps, rolesPermissions } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatRoleMaps',
        'flatObjectMetadataMaps',
        'rolesPermissions',
      ]);
    const flatRoles = Object.values(flatRoleMaps.byUniversalIdentifier).filter(
      isDefined,
    );

    const computeForObject = (objectUniversalIdentifier: string) => {
      const objectMetadata =
        flatObjectMetadataMaps.byUniversalIdentifier[objectUniversalIdentifier];

      return isDefined(objectMetadata)
        ? computeRolesBypassingChannelVisibility({
            flatRoles,
            rolesPermissions,
            objectMetadataId: objectMetadata.id,
          })
        : NO_BYPASSING_ROLES;
    };

    return {
      messages: computeForObject(STANDARD_OBJECTS.message.universalIdentifier),
      calendarEvents: computeForObject(
        STANDARD_OBJECTS.calendarEvent.universalIdentifier,
      ),
    };
  }
}
