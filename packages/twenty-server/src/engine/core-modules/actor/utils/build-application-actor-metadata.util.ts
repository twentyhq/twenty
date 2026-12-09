import { type ActorMetadata } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { buildCreatedByFromAgent } from 'src/engine/core-modules/actor/utils/build-created-by-from-agent.util';
import { buildCreatedByFromApplication } from 'src/engine/core-modules/actor/utils/build-created-by-from-application.util';
import { buildCreatedByFromWorkflow } from 'src/engine/core-modules/actor/utils/build-created-by-from-workflow.util';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type ActingAgent } from 'src/engine/core-modules/auth/types/acting-agent.type';
import { type ActingWorkflow } from 'src/engine/core-modules/auth/types/acting-workflow.type';

// No caller sets both today; if one does, the agent is the narrower actor
export const buildApplicationActorMetadata = ({
  application,
  actingAgent,
  actingWorkflow,
}: {
  application: Pick<FlatApplication, 'id' | 'name'>;
  actingAgent?: ActingAgent;
  actingWorkflow?: ActingWorkflow;
}): ActorMetadata => {
  if (isDefined(actingAgent)) {
    return buildCreatedByFromAgent({
      agent: actingAgent,
      applicationId: application.id,
    });
  }

  if (isDefined(actingWorkflow)) {
    return buildCreatedByFromWorkflow({
      workflow: actingWorkflow,
      applicationId: application.id,
    });
  }

  return buildCreatedByFromApplication({ application });
};
