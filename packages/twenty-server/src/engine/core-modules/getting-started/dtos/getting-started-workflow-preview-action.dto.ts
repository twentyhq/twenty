import { Field, ObjectType } from '@nestjs/graphql';

import { WorkflowActionType } from 'src/engine/core-modules/workflow/enums/workflow-action-type.enum';

@ObjectType('GettingStartedWorkflowPreviewAction')
export class GettingStartedWorkflowPreviewActionDTO {
  @Field(() => WorkflowActionType)
  type: WorkflowActionType;

  @Field(() => String)
  title: string;
}
