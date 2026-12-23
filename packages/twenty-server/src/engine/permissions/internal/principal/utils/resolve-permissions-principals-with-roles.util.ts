/* @license Enterprise */

import {
  assertUnreachable,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import { type RoleIdsByTarget } from 'src/engine/metadata-modules/role-target/types/role-ids-by-target.type';
import { type PermissionsAuthContext } from 'src/engine/permissions/principal/types/permissions-auth-context.type';
import {
  type PermissionsApplicationPrincipal,
  type PermissionsLimitingPrincipal,
  type PermissionsMainPrincipal,
} from 'src/engine/permissions/internal/principal/types/permissions-principal.type';
import { type InheritedLimit } from 'src/engine/permissions/principal/types/inherited-limit.type';
import { type RuntimeLimitingRole } from 'src/engine/permissions/principal/types/runtime-limiting-role.type';
import {
  type PermissionsApplicationPrincipalWithRole,
  type PermissionsLimitingPrincipalWithRole,
  type PermissionsMainPrincipalWithRole,
  type PermissionsPrincipalsWithRolesContext,
} from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { resolveApplicationRoleId } from 'src/engine/permissions/internal/principal/utils/resolve-application-role-id.util';
import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type FlatWorkspaceMember } from 'src/engine/core-modules/user/types/flat-workspace-member.type';
import { type FlatWorkspaceMemberMaps } from 'src/engine/core-modules/user/types/flat-workspace-member-maps.type';
import { isPermissionMainPrincipalWorkspaceMember } from 'src/engine/permissions/internal/principal/utils/is-permission-main-principal-workspace-member.util';

type PermissionsPrincipalsFlatApplication = Pick<
  FlatApplication,
  'id' | 'requestedRoleId' | 'sourceType' | 'deletedAt'
>;

export type PermissionsPrincipalsRoleMaps = {
  flatWorkspaceMemberMaps?: {
    byId: Partial<Record<string, Pick<FlatWorkspaceMember, 'userId'>>>;
    userWorkspaceIdByUserId: FlatWorkspaceMemberMaps['userWorkspaceIdByUserId'];
  };
  roleIdsByTarget: RoleIdsByTarget;
  // TODO(@charlesBochet): remove the API key channel visibility exemption after 2026-11-30
  apiKeysBaseAccessRoleId?: string;
  applicationBaseAccessRoleId?: string;
  flatApplicationMaps: {
    byId: Partial<Record<string, PermissionsPrincipalsFlatApplication>>;
  };
  workspaceCustomApplicationId: string;
};

const findActiveFlatApplication = ({
  applicationId,
  roleMaps,
}: {
  applicationId: string;
  roleMaps: Pick<PermissionsPrincipalsRoleMaps, 'flatApplicationMaps'>;
}): PermissionsPrincipalsFlatApplication | undefined => {
  const flatApplication = roleMaps.flatApplicationMaps.byId[applicationId];

  return isDefined(flatApplication) && !isDefined(flatApplication.deletedAt)
    ? flatApplication
    : undefined;
};

const findApplicationRoleId = ({
  flatApplication,
  roleMaps,
}: {
  flatApplication: PermissionsPrincipalsFlatApplication;
  roleMaps: PermissionsPrincipalsRoleMaps;
}): string | undefined =>
  resolveApplicationRoleId({
    application: flatApplication,
    workspaceCustomApplicationId: roleMaps.workspaceCustomApplicationId,
    roleIdsByTarget: roleMaps.roleIdsByTarget,
  });

const findWorkspaceMemberUserWorkspaceId = ({
  workspaceMemberId,
  roleMaps,
}: {
  workspaceMemberId: string;
  roleMaps: Pick<PermissionsPrincipalsRoleMaps, 'flatWorkspaceMemberMaps'>;
}): string | undefined => {
  const userId =
    roleMaps.flatWorkspaceMemberMaps?.byId[workspaceMemberId]?.userId;

  return isDefined(userId)
    ? roleMaps.flatWorkspaceMemberMaps?.userWorkspaceIdByUserId[userId]
    : undefined;
};

const findWorkspaceMemberRoleIds = ({
  workspaceMemberId,
  roleMaps,
}: {
  workspaceMemberId: string;
  roleMaps: PermissionsPrincipalsRoleMaps;
}): string[] => {
  const userWorkspaceId = findWorkspaceMemberUserWorkspaceId({
    workspaceMemberId,
    roleMaps,
  });

  return isDefined(userWorkspaceId)
    ? (roleMaps.roleIdsByTarget.userWorkspaceId[userWorkspaceId] ?? [])
    : [];
};

const findMainPrincipalRoleIds = ({
  mainPrincipal,
  roleMaps,
}: {
  mainPrincipal: PermissionsMainPrincipal;
  roleMaps: PermissionsPrincipalsRoleMaps;
}): string[] => {
  switch (mainPrincipal.type) {
    case 'role':
      return [];
    case 'workspaceMember':
      return findWorkspaceMemberRoleIds({
        workspaceMemberId: mainPrincipal.workspaceMemberId,
        roleMaps,
      });
    case 'apiKey':
      return [
        ...(roleMaps.roleIdsByTarget.apiKeyId[mainPrincipal.apiKeyId] ?? []),
        roleMaps.apiKeysBaseAccessRoleId,
      ].filter(isDefined);
    case 'agent':
      return roleMaps.roleIdsByTarget.agentId[mainPrincipal.agentId] ?? [];
    case 'application': {
      const flatApplication = findActiveFlatApplication({
        applicationId: mainPrincipal.applicationId,
        roleMaps,
      });

      const applicationRoleId = isDefined(flatApplication)
        ? findApplicationRoleId({ flatApplication, roleMaps })
        : undefined;

      return isDefined(applicationRoleId)
        ? [applicationRoleId, roleMaps.applicationBaseAccessRoleId].filter(
            isDefined,
          )
        : [];
    }
    case 'webhook':
      return roleMaps.roleIdsByTarget.webhookId[mainPrincipal.webhookId] ?? [];
  }
};

const resolveLimitingPrincipal = ({
  limitingPrincipal,
  roleMaps,
}: {
  limitingPrincipal: PermissionsLimitingPrincipal;
  roleMaps: PermissionsPrincipalsRoleMaps;
}): PermissionsLimitingPrincipalWithRole | undefined => {
  const roleId =
    roleMaps.roleIdsByTarget.agentId[limitingPrincipal.agentId]?.[0];

  return isDefined(roleId)
    ? { type: 'agent', roleId, agentId: limitingPrincipal.agentId }
    : undefined;
};

const resolveApplicationPrincipal = ({
  applicationPrincipal,
  mainPrincipal,
  roleMaps,
}: {
  applicationPrincipal: PermissionsApplicationPrincipal;
  mainPrincipal: PermissionsMainPrincipalWithRole;
  roleMaps: PermissionsPrincipalsRoleMaps;
}): PermissionsApplicationPrincipalWithRole | undefined => {
  if (applicationPrincipal.type !== 'application') {
    return applicationPrincipal;
  }

  const flatApplication = findActiveFlatApplication({
    applicationId: applicationPrincipal.applicationId,
    roleMaps,
  });

  if (!isDefined(flatApplication)) {
    return undefined;
  }

  const applicationRoleId = findApplicationRoleId({
    flatApplication,
    roleMaps,
  });

  if (
    !isDefined(applicationRoleId) &&
    !(
      isOAuthOnlyApplication(flatApplication) &&
      isPermissionMainPrincipalWorkspaceMember(mainPrincipal)
    )
  ) {
    return undefined;
  }

  return {
    type: 'application',
    roleId: applicationRoleId,
    applicationId: applicationPrincipal.applicationId,
  };
};

const findInheritedLimitRoleId = ({
  inheritedLimit,
  roleMaps,
}: {
  inheritedLimit: Exclude<InheritedLimit, { type: 'scope' }>;
  roleMaps: PermissionsPrincipalsRoleMaps;
}): string | undefined => {
  if (inheritedLimit.type === 'agent') {
    return roleMaps.roleIdsByTarget.agentId[inheritedLimit.agentId]?.[0];
  }

  const flatApplication = findActiveFlatApplication({
    applicationId: inheritedLimit.applicationId,
    roleMaps,
  });

  return isDefined(flatApplication)
    ? findApplicationRoleId({ flatApplication, roleMaps })
    : undefined;
};

type PermissionsIdentities = {
  mainPrincipal: PermissionsMainPrincipal;
  limitingPrincipal?: PermissionsLimitingPrincipal;
  applicationPrincipal: PermissionsApplicationPrincipal;
  runtimeLimitingRole?: RuntimeLimitingRole;
  inheritedLimits?: InheritedLimit[];
};

const toApplicationPrincipal = (
  applicationId: string | undefined,
): PermissionsApplicationPrincipal =>
  isDefined(applicationId)
    ? { type: 'application', applicationId }
    : { type: 'customApplication' };

const toLimitingPrincipal = (
  agentId: string | undefined,
): PermissionsLimitingPrincipal | undefined =>
  isDefined(agentId) ? { type: 'agent', agentId } : undefined;

const getPermissionsIdentitiesFromAuthContext = (
  authContext: PermissionsAuthContext,
): PermissionsIdentities | undefined => {
  switch (authContext.type) {
    case 'user':
      return {
        mainPrincipal: {
          type: 'workspaceMember',
          workspaceMemberId: authContext.workspaceMemberId,
        },
        limitingPrincipal: toLimitingPrincipal(authContext.agentId),
        applicationPrincipal: toApplicationPrincipal(
          authContext.application?.id,
        ),
        runtimeLimitingRole: authContext.runtimeLimitingRole,
        inheritedLimits: authContext.inheritedLimits,
      };
    case 'apiKey':
      return {
        mainPrincipal: { type: 'apiKey', apiKeyId: authContext.apiKey.id },
        limitingPrincipal: toLimitingPrincipal(authContext.agentId),
        applicationPrincipal: toApplicationPrincipal(
          authContext.application?.id,
        ),
        runtimeLimitingRole: authContext.runtimeLimitingRole,
        inheritedLimits: authContext.inheritedLimits,
      };
    case 'application':
      return {
        mainPrincipal: isDefined(authContext.agentId)
          ? { type: 'agent', agentId: authContext.agentId }
          : { type: 'application', applicationId: authContext.application.id },
        applicationPrincipal: toApplicationPrincipal(
          authContext.application.id,
        ),
        runtimeLimitingRole: authContext.runtimeLimitingRole,
        inheritedLimits: authContext.inheritedLimits,
      };
    case 'webhook':
      return {
        mainPrincipal: { type: 'webhook', webhookId: authContext.webhook.id },
        applicationPrincipal: { type: 'customApplication' },
      };
    case 'system':
    case 'pendingActivationUser':
      return undefined;
    default:
      return assertUnreachable(authContext);
  }
};

export const resolvePermissionsPrincipalsWithRoles = ({
  authContext,
  roleMaps,
}: {
  authContext: PermissionsAuthContext;
  roleMaps: PermissionsPrincipalsRoleMaps;
}): PermissionsPrincipalsWithRolesContext | undefined => {
  const identities = getPermissionsIdentitiesFromAuthContext(authContext);

  if (!isDefined(identities)) {
    return undefined;
  }

  const workspaceId = authContext.workspace.id;
  const roleIds = findMainPrincipalRoleIds({
    mainPrincipal: identities.mainPrincipal,
    roleMaps,
  });

  if (!isNonEmptyArray(roleIds)) {
    return undefined;
  }

  const mainPrincipal: PermissionsMainPrincipalWithRole = {
    ...identities.mainPrincipal,
    roleIds,
  };

  const applicationPrincipal = resolveApplicationPrincipal({
    applicationPrincipal: identities.applicationPrincipal,
    mainPrincipal,
    roleMaps,
  });

  if (!isDefined(applicationPrincipal)) {
    return undefined;
  }

  const applicationRoleId =
    applicationPrincipal.type === 'application'
      ? applicationPrincipal.roleId
      : undefined;

  const actingMainPrincipal: PermissionsMainPrincipalWithRole =
    isDefined(applicationRoleId) && roleIds.includes(applicationRoleId)
      ? {
          ...mainPrincipal,
          roleIds: [applicationRoleId, roleMaps.applicationBaseAccessRoleId]
            .filter(isDefined)
            .filter((roleId) => roleIds.includes(roleId)),
        }
      : mainPrincipal;

  const { limitingPrincipal } = identities;
  const limitingPrincipalWithRole = isDefined(limitingPrincipal)
    ? resolveLimitingPrincipal({ limitingPrincipal, roleMaps })
    : undefined;

  // Dropping a limiting agent that lost its role would widen access, so deny instead
  if (isDefined(limitingPrincipal) && !isDefined(limitingPrincipalWithRole)) {
    return undefined;
  }

  const inheritedLimits = identities.inheritedLimits ?? [];
  const inheritedLimitingRoleIds = inheritedLimits
    .filter((inheritedLimit) => inheritedLimit.type !== 'scope')
    .map((inheritedLimit) =>
      findInheritedLimitRoleId({ inheritedLimit, roleMaps }),
    );

  if (!inheritedLimitingRoleIds.every(isDefined)) {
    return undefined;
  }

  const runtimeLimitingRoles = [
    identities.runtimeLimitingRole,
    ...inheritedLimits
      .filter((inheritedLimit) => inheritedLimit.type === 'scope')
      .map(({ runtimeLimitingRole }) => runtimeLimitingRole),
  ].filter(isDefined);

  return {
    workspaceId,
    mainPrincipal: actingMainPrincipal,
    limitingPrincipal: limitingPrincipalWithRole,
    applicationPrincipal,
    ...(isNonEmptyArray(inheritedLimitingRoleIds)
      ? { inheritedLimitingRoleIds }
      : {}),
    ...(isNonEmptyArray(runtimeLimitingRoles) ? { runtimeLimitingRoles } : {}),
  };
};
