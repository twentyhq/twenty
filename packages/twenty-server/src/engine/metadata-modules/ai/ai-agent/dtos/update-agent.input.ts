import { Field, InputType, PickType } from '@nestjs/graphql';

import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { CreateAgentInput } from 'src/engine/metadata-modules/ai/ai-agent/dtos/create-agent.input';
import { type ModelId } from 'src/engine/metadata-modules/ai/ai-models/types/model-id.type';

@InputType()
export class UpdateAgentInput extends PickType(CreateAgentInput, [
  'name',
  'icon',
  'avatarColor',
  'avatarShape',
  'avatarFace',
  'description',
  'responseFormat',
  'modelConfiguration',
  'humanReview',
]) {
  @IsUUID()
  @IsNotEmpty()
  @Field(() => UUIDScalarType)
  id: string;

  @IsString()
  @IsOptional()
  @Field({ nullable: true })
  label?: string;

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

  @IsBoolean()
  @IsOptional()
  @Field(() => Boolean, { nullable: true })
  isActive?: boolean | null;

  @IsBoolean()
  @IsOptional()
  @Field(() => Boolean, { nullable: true })
  isPrivate?: boolean | null;
}
