import { type ObjectRecordBaseEvent } from 'twenty-shared/database-events';
import { type ActorMetadata, FieldActorSource } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { buildCreatedByFromAgent } from 'src/engine/core-modules/actor/utils/build-created-by-from-agent.util';
import { buildCreatedByFromApiKey } from 'src/engine/core-modules/actor/utils/build-created-by-from-api-key.util';
import { buildCreatedByFromApplication } from 'src/engine/core-modules/actor/utils/build-created-by-from-application.util';
import { buildCreatedByFromWorkflow } from 'src/engine/core-modules/actor/utils/build-created-by-from-workflow.util';
import { type FlatApiKey } from 'src/engine/core-modules/api-key/types/flat-api-key.type';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type ActingAgent } from 'src/engine/core-modules/auth/types/acting-agent.type';
import { type ActingWorkflow } from 'src/engine/core-modules/auth/types/acting-workflow.type';

export const buildTimelineActivityActor = ({
  eventActor,
  workflow,
  agent,
  apiKey,
  application,
}: {
  eventActor: NonNullable<ObjectRecordBaseEvent['actor']>;
  workflow?: ActingWorkflow;
  agent?: ActingAgent;
  apiKey?: Pick<FlatApiKey, 'id' | 'name'>;
  application?: Pick<FlatApplication, 'id' | 'name'>;
}): ActorMetadata | undefined => {
  const { applicationId } = eventActor.context;

  switch (eventActor.source) {
    case FieldActorSource.WORKFLOW:
      return isDefined(workflow)
        ? buildCreatedByFromWorkflow({ workflow, applicationId })
        : undefined;
    case FieldActorSource.AGENT:
      return isDefined(agent) && isDefined(applicationId)
        ? buildCreatedByFromAgent({ agent, applicationId })
        : undefined;
    case FieldActorSource.API:
      return isDefined(apiKey)
        ? buildCreatedByFromApiKey({ apiKey })
        : undefined;
    case FieldActorSource.APPLICATION:
      return isDefined(application)
        ? buildCreatedByFromApplication({ application })
        : undefined;
    default:
      return undefined;
  }
};
