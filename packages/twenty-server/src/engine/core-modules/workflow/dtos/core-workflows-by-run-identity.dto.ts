import { Field, Int, ObjectType } from '@nestjs/graphql';

import { CoreWorkflowDTO } from 'src/engine/core-modules/workflow/dtos/core-workflow.dto';

@ObjectType('CoreWorkflowsByRunIdentity')
export class CoreWorkflowsByRunIdentityDTO {
  @Field(() => [CoreWorkflowDTO])
  workflows: CoreWorkflowDTO[];

  @Field(() => Int, {
    description: 'How many more there are that the caller cannot see',
  })
  hiddenCount: number;
}
