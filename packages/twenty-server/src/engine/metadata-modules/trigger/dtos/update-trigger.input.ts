import { Field, InputType } from '@nestjs/graphql';

import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsObject,
  IsUUID,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import GraphQLJSON from 'graphql-type-json';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@InputType()
export class UpdateTriggerInputUpdates {
  @IsObject()
  @ValidateIf((_, value) => value !== undefined)
  @Field(() => GraphQLJSON, {
    nullable: true,
    description: 'Replaces the settings of the trigger',
  })
  settings?: Record<string, unknown>;

  @IsObject()
  @ValidateIf((_, value) => value !== undefined)
  @Field(() => GraphQLJSON, {
    nullable: true,
    description: 'Replaces how the target runs',
  })
  targetSettings?: Record<string, unknown>;

  @IsBoolean()
  @ValidateIf((_, value) => value !== undefined)
  @Field({ nullable: true })
  isActive?: boolean;
}

@InputType()
export class UpdateTriggerInput {
  @IsUUID()
  @IsNotEmpty()
  @Field(() => UUIDScalarType)
  id: string;

  @Type(() => UpdateTriggerInputUpdates)
  @ValidateNested()
  @Field(() => UpdateTriggerInputUpdates)
  update: UpdateTriggerInputUpdates;
}
