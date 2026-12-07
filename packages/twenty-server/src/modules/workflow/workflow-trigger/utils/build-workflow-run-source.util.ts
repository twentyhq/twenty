import { type ActorMetadata } from 'twenty-shared/types';

import { buildCreatedByFromWorkflow } from 'src/engine/core-modules/actor/utils/build-created-by-from-workflow.util';
import { type ActingWorkflow } from 'src/engine/core-modules/auth/types/acting-workflow.type';

export const buildWorkflowRunSource = (
  workflow: ActingWorkflow,
): ActorMetadata => buildCreatedByFromWorkflow({ workflow });
