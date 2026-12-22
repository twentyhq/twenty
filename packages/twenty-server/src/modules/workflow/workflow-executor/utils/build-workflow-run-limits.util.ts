import isEqual from 'lodash.isequal';
import { isDefined } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { isRoleLimitedOAuthClient } from 'src/engine/core-modules/application/utils/is-role-limited-oauth-client.util';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type InheritedLimit } from 'src/engine/permissions/principal/types/inherited-limit.type';
import { type WorkflowRunLimit } from 'src/modules/workflow/common/types/workflow-run-identity.type';

const toWorkflowRunLimit = (
  inheritedLimit: InheritedLimit,
): WorkflowRunLimit =>
  inheritedLimit.type === 'scope'
    ? { type: 'scope', scope: inheritedLimit.runtimeLimitingRole.scope }
    : inheritedLimit;

export const buildWorkflowRunLimits = ({
  agentId,
  application,
  runtimeLimitingRole,
  inheritedLimits = [],
}: Pick<
  UserWorkspaceAuthContext,
  'agentId' | 'runtimeLimitingRole' | 'inheritedLimits'
> & {
  application?: Pick<FlatApplication, 'id' | 'sourceType' | 'requestedRoleId'>;
}): WorkflowRunLimit[] => {
  const limits: WorkflowRunLimit[] = [
    ...inheritedLimits.map(toWorkflowRunLimit),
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
