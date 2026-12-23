import isEqual from 'lodash.isequal';
import { isDefined } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { isRoleLimitedOAuthClient } from 'src/engine/core-modules/application/utils/is-role-limited-oauth-client.util';
import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';

// The run acts under its own agent and application, so those of its starter become limits
export const buildRunLimits = ({
  agentId,
  application,
  limits: starterLimits = [],
}: Pick<UserWorkspaceAuthContext, 'agentId' | 'limits'> & {
  application?: Pick<FlatApplication, 'id' | 'sourceType' | 'requestedRoleId'>;
}): AccessLimit[] => {
  const limits: AccessLimit[] = [
    ...starterLimits,
    ...(isDefined(agentId) ? [{ type: 'agent' as const, agentId }] : []),
    ...(isDefined(application) && isRoleLimitedOAuthClient(application)
      ? [{ type: 'application' as const, applicationId: application.id }]
      : []),
  ];

  return limits.filter(
    (limit, index) =>
      limits.findIndex((otherLimit) => isEqual(otherLimit, limit)) === index,
  );
};
