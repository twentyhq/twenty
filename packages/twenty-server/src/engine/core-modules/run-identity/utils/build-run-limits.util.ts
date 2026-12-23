import isEqual from 'lodash.isequal';
import { isDefined } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { isRoleLimitedOAuthClient } from 'src/engine/core-modules/application/utils/is-role-limited-oauth-client.util';
import {
  type UserWorkspaceAuthContext,
  type WorkspaceAuthContextType,
} from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type InheritedLimit } from 'src/engine/permissions/principal/types/inherited-limit.type';
import { type RunLimit } from 'src/engine/core-modules/run-identity/types/run-identity.schema';

const toRunLimit = (inheritedLimit: InheritedLimit): RunLimit =>
  inheritedLimit.type === 'scope'
    ? { type: 'scope', scope: inheritedLimit.runtimeLimitingRole.scope }
    : inheritedLimit;

export const buildRunLimits = ({
  agentId,
  application,
  runtimeLimitingRole,
  inheritedLimits = [],
}: Pick<
  UserWorkspaceAuthContext,
  'agentId' | 'runtimeLimitingRole' | 'inheritedLimits'
> & {
  // Lets contexts that never carry a limit, such as the system, be passed as they are
  type?: WorkspaceAuthContextType;
  application?: Pick<FlatApplication, 'id' | 'sourceType' | 'requestedRoleId'>;
}): RunLimit[] => {
  const limits: RunLimit[] = [
    ...inheritedLimits.map(toRunLimit),
    ...(isDefined(agentId) ? [{ type: 'agent' as const, agentId }] : []),
    ...(isDefined(application) && isRoleLimitedOAuthClient(application)
      ? [{ type: 'application' as const, applicationId: application.id }]
      : []),
    ...(isDefined(runtimeLimitingRole)
      ? [{ type: 'scope' as const, scope: runtimeLimitingRole.scope }]
      : []),
  ];

  return limits.filter(
    (limit, index) =>
      limits.findIndex((otherLimit) => isEqual(otherLimit, limit)) === index,
  );
};
