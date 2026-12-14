import { Field, ObjectType } from '@nestjs/graphql';

import GraphQLJSON from 'graphql-type-json';

import { GenerateResultDTO } from 'src/engine/metadata-modules/ai/ai-agent-execution/dtos/generate-result.dto';

@ObjectType('SettingsFormAiResult')
export class SettingsFormAiResultDTO extends GenerateResultDTO {
  @Field(() => GraphQLJSON)
  formUpdate: Record<string, string | null>;
}
