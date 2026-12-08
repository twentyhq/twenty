import { Field, InputType } from '@nestjs/graphql';

import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import GraphQLJSON from 'graphql-type-json';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { RunAgentMessageInputDTO } from 'src/engine/metadata-modules/ai/ai-agent-execution/dtos/run-agent-message.input';
import { FormFlashChatFormType } from 'src/engine/metadata-modules/ai/ai-form-flash-chat/enums/form-flash-chat-form-type.enum';

@InputType('RunFormFlashChatInput')
export class RunFormFlashChatInputDTO {
  @IsUUID()
  @Field(() => UUIDScalarType)
  runId: string;

  @IsEnum(FormFlashChatFormType)
  @Field(() => FormFlashChatFormType)
  formType: FormFlashChatFormType;

  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => RunAgentMessageInputDTO)
  @Field(() => [RunAgentMessageInputDTO])
  messages: RunAgentMessageInputDTO[];

  @Field(() => GraphQLJSON)
  form: unknown;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @Field(() => String, { nullable: true })
  modelId?: string | null;
}
