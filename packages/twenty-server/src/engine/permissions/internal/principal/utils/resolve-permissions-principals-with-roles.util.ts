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
import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';
import { type RuntimeLimitingRole } from 'src/engine/permissions/principal/types/runtime-limiting-role.type';
import {
  type PermissionsApplicationPrincipalWithRole,
  type PermissionsLimitingPrincipalWithRole,
  type PermissionsMainPrincipalWithRole,
  type PermissionsPrincipalsWithRolesContext,
} from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { resolveMemberlessApplicationRoleId } from 'src/engine/core-modules/application/application-grant-role/utils/resolve-memberless-application-role-id.util';
import { resolveApplicationGrantRoleId } from 'src/engine/core-modules/application/application-grant-role/utils/resolve-application-grant-role-id.util';
import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';
import { type FlatApiKey } from 'src/engine/core-modules/api-key/types/flat-api-key.type';
import { isApiKeyActive } from 'src/engine/core-modules/api-key/utils/is-api-key-active.util';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { isPermissionMainPrincipalWorkspaceMember } from 'src/engine/permissions/internal/principal/utils/is-permission-main-principal-workspace-member.util';

type PermissionsPrincipalsFlatApplication = Pick<
  FlatApplication,
  'id' | 'requestedRoleId' | 'sourceType' | 'deletedAt'
>;

export type PermissionsPrincipalsRoleMaps = {
  roleIdsByTarget: RoleIdsByTarget;
  // TODO(@charlesBochet): remove the API key channel visibility exemption after 2026-11-30
  apiKeysBaseAccessRoleId?: string;
  applicationBaseAccessRoleId?: string;
  flatApplicationMaps: {
    byId: Partial<Record<string, PermissionsPrincipalsFlatApplication>>;
  };
  apiKeyMap: Partial<
    Record<string, Pick<FlatApiKey, 'revokedAt' | 'expiresAt'>>
  >;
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
  resolveApplicationGrantRoleId({
    flatApplication,
    workspaceCustomApplicationId: roleMaps.workspaceCustomApplicationId,
    roleIdsByTarget: roleMaps.roleIdsByTarget,
  });

// An OAuth client starts with full access rather than with what it requests, so its request limits it on top
const findRequestedLimitingRoleIds = (
  flatApplication: PermissionsPrincipalsFlatApplication | undefined,
): string[] =>
  isDefined(flatApplication) &&
  isOAuthOnlyApplication(flatApplication) &&
  isDefined(flatApplication.requestedRoleId)
    ? [flatApplication.requestedRoleId]
    : [];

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
      return (
        roleMaps.roleIdsByTarget.userWorkspaceId[
          mainPrincipal.userWorkspaceId
        ] ?? []
      );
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
        ? resolveMemberlessApplicationRoleId({
            flatApplication,
            workspaceCustomApplicationId: roleMaps.workspaceCustomApplicationId,
            roleIdsByTarget: roleMaps.roleIdsByTarget,
          })
        : undefined;

      return isDefined(applicationRoleId)
        ? [applicationRoleId, roleMaps.applicationBaseAccessRoleId].filter(
            isDefined,
          )
        : [];
    }
    case 'webhook':
      return roleMaps.roleIdsByTarget.webhookId[mainPrincipal.webhookId] ?? [];
    case 'workflow':
      return (
        roleMaps.roleIdsByTarget.workflowId[mainPrincipal.workflowId] ?? []
      );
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

  // Until every OAuth client has its role, one without it keeps the reach of its member
  const canActForMainPrincipal = isOAuthOnlyApplication(flatApplication)
    ? isPermissionMainPrincipalWorkspaceMember(mainPrincipal)
    : isDefined(applicationRoleId);

  if (!canActForMainPrincipal) {
    return undefined;
  }

  return {
    type: 'application',
    roleId: applicationRoleId,
    applicationId: applicationPrincipal.applicationId,
  };
};

const findLimitRoleIds = ({
  limit,
  roleMaps,
}: {
  limit: Exclude<AccessLimit, { type: 'scope' }>;
  roleMaps: PermissionsPrincipalsRoleMaps;
}): (string | undefined)[] => {
  const { roleIdsByTarget, apiKeyMap } = roleMaps;

  switch (limit.type) {
    case 'agent':
      return [roleIdsByTarget.agentId[limit.agentId]?.[0]];
    case 'apiKey': {
      const apiKey = apiKeyMap[limit.apiKeyId];

      // A revoked key keeps its role, and tokens issued before that still name it
      return isDefined(apiKey) && isApiKeyActive(apiKey)
        ? [roleIdsByTarget.apiKeyId[limit.apiKeyId]?.[0]]
        : [undefined];
    }
    case 'workflow':
      return [roleIdsByTarget.workflowId[limit.workflowId]?.[0]];
    case 'application': {
      const flatApplication = findActiveFlatApplication({
        applicationId: limit.applicationId,
        roleMaps,
      });

      if (!isDefined(flatApplication)) {
        return [undefined];
      }

      const applicationRoleId = findApplicationRoleId({
        flatApplication,
        roleMaps,
      });

      return [
        ...(!isDefined(applicationRoleId) &&
        isOAuthOnlyApplication(flatApplication)
          ? []
          : [applicationRoleId]),
        ...findRequestedLimitingRoleIds(flatApplication),
      ];
    }
  }
};

type PermissionsIdentities = {
  mainPrincipal: PermissionsMainPrincipal;
  limitingPrincipal?: PermissionsLimitingPrincipal;
  applicationPrincipal: PermissionsApplicationPrincipal;
  limits?: AccessLimit[];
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

const toApplicationContextMainPrincipal = ({
  workflowId,
  agentId,
  application,
}: Pick<
  Extract<PermissionsAuthContext, { type: 'application' }>,
  'workflowId' | 'agentId' | 'application'
>): PermissionsMainPrincipal => {
  if (isDefined(workflowId)) {
    return { type: 'workflow', workflowId };
  }

  return isDefined(agentId)
    ? { type: 'agent', agentId }
    : { type: 'application', applicationId: application.id };
};

const getPermissionsIdentitiesFromAuthContext = (
  authContext: PermissionsAuthContext,
): PermissionsIdentities | undefined => {
  switch (authContext.type) {
    case 'user':
      return {
        mainPrincipal: {
          type: 'workspaceMember',
          userWorkspaceId: authContext.userWorkspaceId,
          workspaceMemberId: authContext.workspaceMemberId,
        },
        limitingPrincipal: toLimitingPrincipal(authContext.agentId),
        applicationPrincipal: toApplicationPrincipal(
          authContext.application?.id,
        ),
        limits: authContext.limits,
      };
    case 'apiKey':
      return {
        mainPrincipal: { type: 'apiKey', apiKeyId: authContext.apiKey.id },
        limitingPrincipal: toLimitingPrincipal(authContext.agentId),
        applicationPrincipal: toApplicationPrincipal(
          authContext.application?.id,
        ),
        limits: authContext.limits,
      };
    case 'application':
      return {
        mainPrincipal: toApplicationContextMainPrincipal(authContext),
        // Without a workflow in between, the agent is already the main principal
        limitingPrincipal: isDefined(authContext.workflowId)
          ? toLimitingPrincipal(authContext.agentId)
          : undefined,
        applicationPrincipal: toApplicationPrincipal(
          authContext.application.id,
        ),
        limits: authContext.limits,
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
  runtimeLimitingRoles,
}: {
  authContext: PermissionsAuthContext;
  roleMaps: PermissionsPrincipalsRoleMaps;
  runtimeLimitingRoles: RuntimeLimitingRole[];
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

  const inheritedLimitingRoleIds = [
    ...(applicationPrincipal.type === 'application'
      ? findRequestedLimitingRoleIds(
          findActiveFlatApplication({
            applicationId: applicationPrincipal.applicationId,
            roleMaps,
          }),
        )
      : []),
    ...(identities.limits ?? [])
      .filter((limit) => limit.type !== 'scope')
      .flatMap((limit) => findLimitRoleIds({ limit, roleMaps })),
  ];

  if (!inheritedLimitingRoleIds.every(isDefined)) {
    return undefined;
  }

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
