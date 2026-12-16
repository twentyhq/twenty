import { Field, ObjectType, registerEnumType } from '@nestjs/graphql';

import { WorkflowActionType } from 'twenty-shared/workflow';

registerEnumType(WorkflowActionType, {
  name: 'WorkflowActionType',
});

@ObjectType('GettingStartedWorkflowPreviewAction')
export class GettingStartedWorkflowPreviewActionDTO {
  @Field(() => WorkflowActionType)
  type: WorkflowActionType;

  @Field(() => String)
  title: string;
}
