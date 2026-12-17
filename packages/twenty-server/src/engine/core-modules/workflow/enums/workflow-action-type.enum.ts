import { registerEnumType } from '@nestjs/graphql';

import { WorkflowActionType } from 'twenty-shared/workflow';

registerEnumType(WorkflowActionType, {
  name: 'WorkflowActionType',
});

export { WorkflowActionType };
