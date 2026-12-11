import { Field, InputType } from '@nestjs/graphql';

import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import {
  AI_CHAT_ASSISTANT_AVATAR_COLORS,
  AI_CHAT_ASSISTANT_AVATAR_SHAPES,
  AI_CHAT_ASSISTANT_AVATAR_FACES,
  type AiChatAssistantAvatarColor,
  type AiChatAssistantAvatarShape,
  type AiChatAssistantAvatarFace,
} from 'twenty-shared/ai';
import { type AgentTrigger } from 'twenty-shared/application';
import GraphQLJSON from 'graphql-type-json';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { AgentResponseFormat } from 'src/engine/metadata-modules/ai/ai-agent/types/agent-response-format.type';
import { ModelConfiguration } from 'src/engine/metadata-modules/ai/ai-agent/types/model-configuration.type';
import { AgentResponseFormatJson } from 'src/engine/metadata-modules/ai/ai-agent/validators/agent-response-format-json.validator';
import { AgentResponseFormatText } from 'src/engine/metadata-modules/ai/ai-agent/validators/agent-response-format-text.validator';
import { type ModelId } from 'src/engine/metadata-modules/ai/ai-models/types/model-id.type';

@InputType()
export class UpdateAgentInput {
  @IsUUID()
  @IsNotEmpty()
  @Field(() => UUIDScalarType)
  id: string;

  @IsString()
  @IsOptional()
  @Field({ nullable: true })
  name?: string;

  @IsString()
  @IsOptional()
  @Field({ nullable: true })
  label?: string;

  @IsString()
  @IsOptional()
  @Field({ nullable: true })
  icon?: string;

  @IsIn(AI_CHAT_ASSISTANT_AVATAR_COLORS)
  @IsOptional()
  @Field(() => String, { nullable: true })
  avatarColor?: AiChatAssistantAvatarColor | null;

  @IsIn(AI_CHAT_ASSISTANT_AVATAR_SHAPES)
  @IsOptional()
  @Field(() => String, { nullable: true })
  avatarShape?: AiChatAssistantAvatarShape | null;

  @IsIn(AI_CHAT_ASSISTANT_AVATAR_FACES)
  @IsOptional()
  @Field(() => String, { nullable: true })
  avatarFace?: AiChatAssistantAvatarFace | null;

  @IsString()
  @IsOptional()
  @Field({ nullable: true })
  description?: string;

  @IsString()
  @IsOptional()
  @Field({ nullable: true })
  prompt?: string;

  @IsString()
  @IsOptional()
  @Field(() => String, { nullable: true })
  modelId?: ModelId;

  @IsUUID()
  @IsOptional()
  @Field(() => UUIDScalarType, { nullable: true })
  roleId?: string | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => Object, {
    keepDiscriminatorProperty: true,
    discriminator: {
      property: 'type',
      subTypes: [
        { value: AgentResponseFormatText, name: 'text' },
        { value: AgentResponseFormatJson, name: 'json' },
      ],
    },
  })
  @Field(() => GraphQLJSON, { nullable: true })
  responseFormat?: AgentResponseFormat;

  @IsObject()
  @IsOptional()
  @Field(() => GraphQLJSON, { nullable: true })
  modelConfiguration?: ModelConfiguration;

  @IsBoolean()
  @IsOptional()
  @Field(() => Boolean, { nullable: true })
  isActive?: boolean | null;

  @IsBoolean()
  @IsOptional()
  @Field(() => Boolean, { nullable: true })
  isPrivate?: boolean | null;

  @IsArray()
  @IsObject({ each: true })
  @IsOptional()
  @Field(() => [GraphQLJSON], { nullable: true })
  triggers?: AgentTrigger[];
}
