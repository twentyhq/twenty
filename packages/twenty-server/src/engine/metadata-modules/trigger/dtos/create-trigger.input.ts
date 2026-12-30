import { Field, InputType } from '@nestjs/graphql';

import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsUUID,
} from 'class-validator';
import GraphQLJSON from 'graphql-type-json';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { GraphqlTriggerType } from 'src/engine/metadata-modules/trigger/enums/graphql-trigger-type.enum';
import { type AuthorableTriggerType } from 'src/engine/metadata-modules/trigger/types/authorable-trigger-type.type';

@InputType()
export class CreateTriggerInput {
  @IsUUID()
  @IsOptional()
  @Field(() => UUIDScalarType, { nullable: true })
  logicFunctionId?: string;

  @IsUUID()
  @IsOptional()
  @Field(() => UUIDScalarType, { nullable: true })
  agentId?: string;

  @IsIn(Object.values(GraphqlTriggerType))
  @IsNotEmpty()
  @Field(() => GraphqlTriggerType)
  type: AuthorableTriggerType;

  @IsObject()
  @Field(() => GraphQLJSON)
  settings: Record<string, unknown>;

  @IsObject()
  @IsOptional()
  @Field(() => GraphQLJSON, { nullable: true })
  targetSettings?: Record<string, unknown>;

  @IsBoolean()
  @IsOptional()
  @Field({ nullable: true })
  isActive?: boolean;
}
