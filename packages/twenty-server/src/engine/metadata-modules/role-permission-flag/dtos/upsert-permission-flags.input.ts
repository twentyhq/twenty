import { Field, InputType } from '@nestjs/graphql';

import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateIf,
} from 'class-validator';
import { isDefined } from 'twenty-shared/utils';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@InputType()
export class UpsertPermissionFlagsInput {
  @IsUUID()
  @IsNotEmpty()
  @Field(() => UUIDScalarType)
  roleId: string;

  @ValidateIf(
    (input: UpsertPermissionFlagsInput) => !isDefined(input.permissionFlagKeys),
  )
  @IsArray()
  @IsUUID('all', { each: true })
  @Field(() => [UUIDScalarType], { nullable: true })
  permissionFlagUniversalIdentifiers?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Field(() => [String], {
    nullable: true,
    deprecationReason: 'Use permissionFlagUniversalIdentifiers',
  })
  permissionFlagKeys?: string[];
}
