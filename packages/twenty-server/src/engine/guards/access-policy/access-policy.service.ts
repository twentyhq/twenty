import { ForbiddenException, Injectable } from '@nestjs/common';

import { buildWorkspaceAuthContextFromRequest } from 'src/engine/core-modules/auth/utils/build-workspace-auth-context-from-request.util';
import { type Request } from 'express';
import { type TwentyPermissionFlag } from 'twenty-shared/application';
import { type FeatureFlagKey } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type FeatureFlagMap } from 'src/engine/core-modules/feature-flag/interfaces/feature-flag-map.interface';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { WORKSPACE_ACTIVATION_STATUSES_WITHOUT_ROLES } from 'src/engine/guards/constants/workspace-activation-statuses-without-roles.constant';
import { AuthPrincipalRefusedException } from 'src/engine/guards/exceptions/auth-principal-refused.exception';
import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';
import { type AuthPrincipalGuardConfig } from 'src/engine/guards/types/auth-principal-guard-config.type';
import { type AuthPrincipalVariant } from 'src/engine/guards/types/auth-principal-variant.type';
import { type ToolAccessPolicyVerdict } from 'src/engine/guards/types/tool-access-policy-verdict.type';
import { buildPermissionFlagDeniedException } from 'src/engine/guards/utils/build-permission-flag-denied-exception.util';
import { classifyAuthPrincipal } from 'src/engine/guards/utils/classify-auth-principal.util';
import { classifyWorkspaceAuthContext } from 'src/engine/guards/utils/classify-workspace-auth-context.util';
import { isAuthPrincipalVariantAccepted } from 'src/engine/guards/utils/is-auth-principal-variant-accepted.util';
import { withAgentsAdmitted } from 'src/engine/guards/access-policy/utils/with-agents-admitted.util';
import { ItemAccessService } from 'src/engine/permissions/metadata-permissions/services/item-access.service';

// A workspace being created has no roles to check settings permissions against yet
@Injectable()
export class AccessPolicyService {
  constructor(
    private readonly itemAccessService: ItemAccessService,
    private readonly featureFlagService: FeatureFlagService,
  ) {}

  async assertRequestAccessPolicySatisfiedOrThrow({
    accessPolicy,
    request,
  }: {
    accessPolicy: AccessPolicy;
    request: Request;
  }): Promise<void> {
    if (
      !this.isAuthPrincipalAccepted({
        authPrincipals: accessPolicy.authPrincipals,
        authPrincipalVariant: classifyAuthPrincipal(request),
      })
    ) {
      throw new AuthPrincipalRefusedException();
    }

    const { workspace } = request;

    const disabledFeatureFlag = this.findDisabledFeatureFlag({
      accessPolicy,
      featureFlagsMap:
        isDefined(workspace) &&
        isNonEmptyArray(accessPolicy.requiredFeatureFlags)
          ? await this.featureFlagService.getWorkspaceFeatureFlagsMap(
              workspace.id,
            )
          : undefined,
    });

    if (isDefined(disabledFeatureFlag)) {
      throw new ForbiddenException(
        `Feature flag "${disabledFeatureFlag}" is not enabled for this workspace`,
      );
    }

    for (const permissionFlag of accessPolicy.requiredPermissionFlags) {
      if (
        !(await this.isSettingsPermissionGranted({
          accessPolicy,
          request,
          permissionFlag,
        }))
      ) {
        throw buildPermissionFlagDeniedException();
      }
    }
  }

  async evaluateToolAccessPolicy({
    accessPolicy,
    authContext,
    featureFlagsMap,
  }: {
    accessPolicy: AccessPolicy;
    authContext: WorkspaceAuthContext | undefined;
    featureFlagsMap: FeatureFlagMap;
  }): Promise<ToolAccessPolicyVerdict> {
    if (
      !this.isAuthPrincipalAccepted({
        authPrincipals: withAgentsAdmitted(accessPolicy.authPrincipals),
        authPrincipalVariant: isDefined(authContext)
          ? classifyWorkspaceAuthContext(authContext)
          : undefined,
      }) ||
      isDefined(this.findDisabledFeatureFlag({ accessPolicy, featureFlagsMap }))
    ) {
      return { status: 'closedToCaller' };
    }

    const permissionFlagGrants = await Promise.all(
      accessPolicy.requiredPermissionFlags.map((permissionFlag) =>
        this.isPermissionFlagGranted({
          accessPolicy,
          authContext,
          permissionFlag,
        }),
      ),
    );
    const missingPermissionFlags = accessPolicy.requiredPermissionFlags.filter(
      (_, index) => !permissionFlagGrants[index],
    );

    return missingPermissionFlags.length === 0
      ? { status: 'satisfied' }
      : { status: 'missingPermissionFlags', missingPermissionFlags };
  }

  private async isSettingsPermissionGranted({
    accessPolicy,
    request,
    permissionFlag,
  }: {
    accessPolicy: Pick<AccessPolicy, 'acceptsPermissionOnOneItem'>;
    request: Request;
    permissionFlag: TwentyPermissionFlag;
  }): Promise<boolean> {
    const { workspace } = request;

    if (!isDefined(workspace)) {
      return false;
    }

    if (
      WORKSPACE_ACTIVATION_STATUSES_WITHOUT_ROLES.includes(
        workspace.activationStatus,
      )
    ) {
      return true;
    }

    return this.isPermissionFlagGranted({
      accessPolicy,
      authContext: buildWorkspaceAuthContextFromRequest(request),
      permissionFlag,
    });
  }

  private async isPermissionFlagGranted({
    accessPolicy: { acceptsPermissionOnOneItem },
    authContext,
    permissionFlag,
  }: {
    accessPolicy: Pick<AccessPolicy, 'acceptsPermissionOnOneItem'>;
    authContext: WorkspaceAuthContext | undefined;
    permissionFlag: TwentyPermissionFlag;
  }): Promise<boolean> {
    return acceptsPermissionOnOneItem
      ? this.itemAccessService.hasPermissionFlagOnAnyItem({
          authContext,
          permissionFlag,
        })
      : this.itemAccessService.hasPermissionFlagOnEveryItem({
          authContext,
          permissionFlag,
        });
  }

  private isAuthPrincipalAccepted({
    authPrincipals,
    authPrincipalVariant,
  }: {
    authPrincipals: AuthPrincipalGuardConfig;
    authPrincipalVariant: AuthPrincipalVariant | undefined;
  }): boolean {
    return (
      isDefined(authPrincipalVariant) &&
      isAuthPrincipalVariantAccepted({
        authPrincipalGuardConfig: authPrincipals,
        authPrincipalVariant,
      })
    );
  }

  private findDisabledFeatureFlag({
    accessPolicy: { requiredFeatureFlags = [] },
    featureFlagsMap,
  }: {
    accessPolicy: AccessPolicy;
    featureFlagsMap: FeatureFlagMap | undefined;
  }): FeatureFlagKey | undefined {
    for (const featureFlag of requiredFeatureFlags) {
      if (featureFlagsMap?.[featureFlag] !== true) {
        return featureFlag;
      }
    }

    return undefined;
  }
}
