import { ArgsType, Field } from '@nestjs/graphql';

import GraphQLJSON from 'graphql-type-json';
import { Manifest } from 'twenty-shared/application';

import { LogicFunctionExecutionMode } from 'src/engine/metadata-modules/logic-function/logic-function.entity';

@ArgsType()
export class ApplicationInput {
  @Field(() => GraphQLJSON, { nullable: false })
  manifest: Manifest;

  @Field(() => Boolean, { nullable: true })
  dryRun?: boolean;

  @Field(() => Boolean, { nullable: true })
  inferDeletionFromMissingEntities?: boolean;

  @Field(() => LogicFunctionExecutionMode, { nullable: true })
  logicFunctionExecutionMode?: LogicFunctionExecutionMode;
}
