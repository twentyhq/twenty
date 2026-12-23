import { Injectable } from '@nestjs/common';

import isEqual from 'lodash.isequal';
import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type RunIdentity } from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { buildAuthorRunIdentity } from 'src/engine/core-modules/run-identity/utils/build-author-run-identity.util';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';

@Injectable()
export class RunIdentityHolderService {
  constructor(
    private readonly settingPermissionsService: SettingPermissionsService,
  ) {}

  // Holding an identity means it reaches nothing the caller couldn't already reach or grant
  async isHeldByCaller({
    identity,
    authContext,
  }: {
    identity: RunIdentity | null;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<boolean> {
    if (!isDefined(identity)) {
      return false;
    }

    if (identity.authority.type === 'workflow') {
      return this.settingPermissionsService.hasPermissionFlag({
        authContext,
        permissionFlag: PermissionFlagType.ROLES,
      });
    }

    const callerIdentity = buildAuthorRunIdentity(authContext);

    return (
      isDefined(callerIdentity) &&
      isEqual(callerIdentity.authority, identity.authority) &&
      callerIdentity.limits.every((callerLimit) =>
        identity.limits.some((limit) => isEqual(limit, callerLimit)),
      )
    );
  }
}
