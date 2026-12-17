import { Injectable } from '@nestjs/common';

import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { type ImpersonationLevel } from 'src/engine/core-modules/impersonation/types/impersonation-level.type';
import { isServerAdminAccessAllowedFromWorkspace } from 'src/engine/core-modules/impersonation/utils/is-server-admin-access-allowed-from-workspace.util';
import { userCanServerImpersonateTarget } from 'src/engine/core-modules/impersonation/utils/user-can-server-impersonate-target.util';
import { userCanWorkspaceImpersonateTarget } from 'src/engine/core-modules/impersonation/utils/user-can-workspace-impersonate-target.util';
import { NodeEnvironment } from 'src/engine/core-modules/twenty-config/interfaces/node-environment.interface';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { twoFactorAuthenticationMethodsValidator } from 'src/engine/core-modules/two-factor-authentication/two-factor-authentication.validation';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { type AuthProviderEnum } from 'src/engine/core-modules/workspace/types/workspace.type';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';

export type ImpersonationDenialReason =
  | 'SERVER_LEVEL_NOT_ALLOWED'
  | 'SERVER_LEVEL_2FA_PROVISION_REQUIRED'
  | 'SERVER_LEVEL_2FA_VERIFICATION_REQUIRED'
  | 'WORKSPACE_LEVEL_NOT_ALLOWED'
  | 'TARGET_HAS_ADMIN_PRIVILEGES';

export type ImpersonationAuthorizationResult =
  | { allowed: true; level: ImpersonationLevel }
  | {
      allowed: false;
      level: ImpersonationLevel;
      reason: ImpersonationDenialReason;
    };

@Injectable()
export class ImpersonationAuthorizationService {
  constructor(
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly twentyConfigService: TwentyConfigService,
  ) {}

  getImpersonationLevel(
    impersonatorUserWorkspace: UserWorkspaceEntity,
    targetUserWorkspace: UserWorkspaceEntity,
  ): ImpersonationLevel {
    return targetUserWorkspace.workspace.id !==
      impersonatorUserWorkspace.workspace.id
      ? 'server'
      : 'workspace';
  }

  async checkImpersonationAuthorization({
    impersonatorUserWorkspace,
    targetUserWorkspace,
    impersonatorAuthProvider,
  }: {
    impersonatorUserWorkspace: UserWorkspaceEntity;
    targetUserWorkspace: UserWorkspaceEntity;
    impersonatorAuthProvider: AuthProviderEnum | undefined;
  }): Promise<ImpersonationAuthorizationResult> {
    const level = this.getImpersonationLevel(
      impersonatorUserWorkspace,
      targetUserWorkspace,
    );

    if (level === 'server') {
      const hasServerLevelImpersonatePermission =
        impersonatorUserWorkspace.user.canImpersonate === true &&
        targetUserWorkspace.workspace.allowImpersonation === true &&
        isServerAdminAccessAllowedFromWorkspace({
          workspaceId: impersonatorUserWorkspace.workspace.id,
          serverAdminWorkspaceId: this.twentyConfigService.get(
            'SERVER_ADMIN_WORKSPACE_ID',
          ),
          authProvider: impersonatorAuthProvider,
        });

      if (!hasServerLevelImpersonatePermission) {
        return { allowed: false, level, reason: 'SERVER_LEVEL_NOT_ALLOWED' };
      }

      if (this.isTwoFactorRequiredForServerLevelImpersonation()) {
        const twoFactorDenialReason = this.getServerLevelTwoFactorDenialReason(
          impersonatorUserWorkspace,
        );

        if (isDefined(twoFactorDenialReason)) {
          return { allowed: false, level, reason: twoFactorDenialReason };
        }
      }

      if (
        !userCanServerImpersonateTarget({
          impersonatorUser: impersonatorUserWorkspace.user,
          targetUser: targetUserWorkspace.user,
        })
      ) {
        return { allowed: false, level, reason: 'TARGET_HAS_ADMIN_PRIVILEGES' };
      }

      return { allowed: true, level };
    }

    const hasWorkspaceLevelImpersonatePermission =
      await this.settingPermissionsService.userWorkspaceHasPermissionFlag({
        workspaceId: targetUserWorkspace.workspace.id,
        userWorkspaceId: impersonatorUserWorkspace.id,
        permissionFlag: PermissionFlagType.IMPERSONATE,
      });

    if (!hasWorkspaceLevelImpersonatePermission) {
      return { allowed: false, level, reason: 'WORKSPACE_LEVEL_NOT_ALLOWED' };
    }

    if (
      !userCanWorkspaceImpersonateTarget({
        impersonatorUser: impersonatorUserWorkspace.user,
        targetUser: targetUserWorkspace.user,
      })
    ) {
      return { allowed: false, level, reason: 'TARGET_HAS_ADMIN_PRIVILEGES' };
    }

    return { allowed: true, level };
  }

  private isTwoFactorRequiredForServerLevelImpersonation(): boolean {
    return (
      this.twentyConfigService.get('NODE_ENV') !== NodeEnvironment.DEVELOPMENT
    );
  }

  private getServerLevelTwoFactorDenialReason(
    impersonatorUserWorkspace: UserWorkspaceEntity,
  ): ImpersonationDenialReason | undefined {
    const twoFactorAuthenticationMethods =
      impersonatorUserWorkspace.twoFactorAuthenticationMethods;

    if (
      !twoFactorAuthenticationMethodsValidator.areDefined(
        twoFactorAuthenticationMethods,
      )
    ) {
      return 'SERVER_LEVEL_2FA_PROVISION_REQUIRED';
    }

    if (
      !twoFactorAuthenticationMethodsValidator.areVerified(
        twoFactorAuthenticationMethods,
      )
    ) {
      return 'SERVER_LEVEL_2FA_VERIFICATION_REQUIRED';
    }

    return undefined;
  }
}
