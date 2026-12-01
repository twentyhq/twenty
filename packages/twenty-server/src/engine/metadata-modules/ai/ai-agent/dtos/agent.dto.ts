import { Field, HideField, ObjectType } from '@nestjs/graphql';

import {
  IsBoolean,
  IsDateString,
  IsNotEmpty,
  IsString,
  IsUUID,
} from 'class-validator';
import {
  type AiChatAssistantAvatarColor,
  type AiChatAssistantAvatarShape,
  type AiChatAssistantAvatarFace,
} from 'twenty-shared/ai';
import { type AgentTrigger } from 'twenty-shared/application';
import GraphQLJSON from 'graphql-type-json';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { ModelConfiguration } from 'src/engine/metadata-modules/ai/ai-agent/types/model-configuration.type';
import { type ModelId } from 'src/engine/metadata-modules/ai/ai-models/types/model-id.type';

@ObjectType('Agent')
export class AgentDTO {
  @IsUUID()
  @IsNotEmpty()
  @Field(() => UUIDScalarType)
  id: string;

  @IsUUID()
  @Field(() => UUIDScalarType)
  universalIdentifier: string;

  @IsString()
  @Field()
  name: string;

  @IsString()
  @Field()
  label: string;

  @IsString()
  @Field({ nullable: true })
  icon?: string;

  @IsString()
  @Field(() => String, { nullable: true })
  avatarColor?: AiChatAssistantAvatarColor;

  @IsString()
  @Field(() => String, { nullable: true })
  avatarShape?: AiChatAssistantAvatarShape;

  @IsString()
  @Field(() => String, { nullable: true })
  avatarFace?: AiChatAssistantAvatarFace;

  @IsString()
  @Field({ nullable: true })
  description?: string;

  @IsString()
  @IsNotEmpty()
  @Field()
  prompt: string;

  @Field(() => String)
  modelId: ModelId;

  @Field(() => GraphQLJSON, { nullable: true })
  responseFormat?: object;

  @Field(() => UUIDScalarType, { nullable: true })
  roleId?: string;

  @IsBoolean()
  @Field()
  isSystem: boolean;

  @IsBoolean()
  @Field()
  isActive: boolean;

  @IsBoolean()
  @Field()
  isPrivate: boolean;

  @HideField()
  createdByUserWorkspaceId: string | null;

  @HideField()
  workspaceId: string;

  @Field(() => UUIDScalarType, { nullable: true })
  applicationId?: string;

  @IsDateString()
  @Field()
  createdAt: Date;

  @IsDateString()
  @Field()
  updatedAt: Date;

  @Field(() => GraphQLJSON, { nullable: true })
  modelConfiguration?: ModelConfiguration;

  @Field(() => [GraphQLJSON])
  triggers: AgentTrigger[];
}
