import isEqual from 'lodash.isequal';
import { isDefined } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';
import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';

export const buildRunLimits = ({
  agentId,
  application,
  limits: starterLimits = [],
}: Pick<UserWorkspaceAuthContext, 'agentId' | 'limits'> & {
  application?: Pick<FlatApplication, 'id' | 'sourceType'>;
}): AccessLimit[] => {
  const limits: AccessLimit[] = [
    ...starterLimits,
    ...(isDefined(agentId) ? [{ type: 'agent' as const, agentId }] : []),
    // What a client starts can run through another application, which would leave the role of the client behind
    ...(isDefined(application) && isOAuthOnlyApplication(application)
      ? [{ type: 'application' as const, applicationId: application.id }]
      : []),
  ];

  return limits.filter(
    (limit, index) =>
      limits.findIndex((otherLimit) => isEqual(otherLimit, limit)) === index,
  );
};
