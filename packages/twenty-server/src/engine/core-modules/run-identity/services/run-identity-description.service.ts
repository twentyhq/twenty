import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { isApiKeyActive } from 'src/engine/core-modules/api-key/utils/is-api-key-active.util';
import { type RunIdentityDescriptionDTO } from 'src/engine/core-modules/run-identity/dtos/run-identity-description.dto';
import { RunIdentityType } from 'src/engine/core-modules/run-identity/enums/run-identity-type.enum';
import { type RunAuthority } from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { findUserWorkspaceIdOfActiveMember } from 'src/engine/core-modules/user/utils/find-user-workspace-id-of-active-member.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class RunIdentityDescriptionService {
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async describe({
    workspaceId,
    authority,
    applicationId,
  }: {
    workspaceId: string;
    authority: RunAuthority;
    applicationId: string;
  }): Promise<RunIdentityDescriptionDTO> {
    switch (authority.type) {
      case 'workspaceMember': {
        const { flatWorkspaceMemberMaps } =
          await this.workspaceCacheService.getOrRecompute(workspaceId, [
            'flatWorkspaceMemberMaps',
          ]);
        const member =
          flatWorkspaceMemberMaps.byId[authority.workspaceMemberId];
        const fullName = [member?.name?.firstName, member?.name?.lastName]
          .filter(isNonEmptyString)
          .join(' ');

        return {
          type: RunIdentityType.WORKSPACE_MEMBER,
          workspaceMemberId: authority.workspaceMemberId,
          name: isNonEmptyString(fullName)
            ? fullName
            : (member?.userEmail ?? null),
          isAvailable: isDefined(
            findUserWorkspaceIdOfActiveMember({
              workspaceMemberId: authority.workspaceMemberId,
              flatWorkspaceMemberMaps,
            }),
          ),
        };
      }
      case 'apiKey': {
        const { apiKeyMap } = await this.workspaceCacheService.getOrRecompute(
          workspaceId,
          ['apiKeyMap'],
        );
        const apiKey = apiKeyMap[authority.apiKeyId];

        return {
          type: RunIdentityType.API_KEY,
          workspaceMemberId: null,
          name: apiKey?.name ?? null,
          isAvailable: isDefined(apiKey) && isApiKeyActive(apiKey),
        };
      }
      case 'workflow': {
        const { roleIdsByTarget, flatRoleMaps } =
          await this.workspaceCacheService.getOrRecompute(workspaceId, [
            'roleIdsByTarget',
            'flatRoleMaps',
          ]);
        const roleId = roleIdsByTarget.workflowId[authority.workflowId]?.[0];
        const role = isDefined(roleId)
          ? findFlatEntityByIdInFlatEntityMaps({
              flatEntityId: roleId,
              flatEntityMaps: flatRoleMaps,
            })
          : undefined;

        return {
          type: RunIdentityType.ROLE,
          workspaceMemberId: null,
          name: role?.label ?? null,
          isAvailable: isDefined(role),
        };
      }
      case 'application': {
        const { flatApplicationMaps } =
          await this.workspaceCacheService.getOrRecompute(workspaceId, [
            'flatApplicationMaps',
          ]);
        const application = flatApplicationMaps.byId[applicationId];

        return {
          type: RunIdentityType.APPLICATION,
          workspaceMemberId: null,
          name: application?.name ?? null,
          isAvailable:
            isDefined(application) && !isDefined(application.deletedAt),
        };
      }
    }
  }
}
