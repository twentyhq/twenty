import { Injectable } from '@nestjs/common';

import { isApplicationAuthorizedByRoleAccess } from 'twenty-shared/application';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';
import { MISSING_ROLE_ACCESS } from 'src/engine/permissions/role/constants/missing-role-access.constant';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class OAuthClientAccessService {
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  // Only OAuth clients are refused as a whole: a role that blocks an app with code still sees its screens
  async canMemberUseApplication({
    workspaceId,
    userWorkspaceId,
    application,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
    application: Pick<FlatApplication, 'universalIdentifier' | 'sourceType'>;
  }): Promise<boolean> {
    if (!isOAuthOnlyApplication(application)) {
      return true;
    }

    const { roleIdsByTarget, rolesAccess } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'roleIdsByTarget',
        'rolesAccess',
      ]);
    const roleIds = roleIdsByTarget.userWorkspaceId[userWorkspaceId] ?? [];

    return roleIds.some((roleId) =>
      isApplicationAuthorizedByRoleAccess({
        roleAccess: rolesAccess[roleId] ?? MISSING_ROLE_ACCESS,
        applicationUniversalIdentifier: application.universalIdentifier,
      }),
    );
  }
}
