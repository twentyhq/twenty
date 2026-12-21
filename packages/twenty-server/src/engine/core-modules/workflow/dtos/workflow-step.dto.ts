import { Field, ObjectType } from '@nestjs/graphql';

import graphqlTypeJson from 'graphql-type-json';

import { WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

@ObjectType('WorkflowStep')
export class WorkflowStepDTO {
  @Field(() => graphqlTypeJson)
  step: WorkflowAction;
}
