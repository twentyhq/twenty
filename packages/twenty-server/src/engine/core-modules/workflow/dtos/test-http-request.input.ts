import { Field, InputType } from '@nestjs/graphql';

import graphqlTypeJson from 'graphql-type-json';
import { type WorkflowHttpRequestAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

@InputType()
export class TestHttpRequestInput {
  @Field(() => String, {
    description: 'URL to make the request to',
    nullable: false,
  })
  url: WorkflowHttpRequestAction['settings']['input']['url'];

  @Field(() => String, {
    description: 'HTTP method',
    nullable: false,
  })
  method: WorkflowHttpRequestAction['settings']['input']['method'];

  @Field(() => graphqlTypeJson, {
    description: 'HTTP headers',
    nullable: true,
  })
  headers?: WorkflowHttpRequestAction['settings']['input']['headers'];

  @Field(() => graphqlTypeJson, {
    description: 'Request body',
    nullable: true,
  })
  body?: WorkflowHttpRequestAction['settings']['input']['body'];
}
