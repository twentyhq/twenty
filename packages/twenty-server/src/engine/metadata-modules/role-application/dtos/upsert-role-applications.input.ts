import { Field, InputType } from '@nestjs/graphql';

import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsUUID,
  ValidateNested,
} from 'class-validator';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@InputType()
export class RoleApplicationInput {
  @IsUUID()
  @IsNotEmpty()
  @Field(() => UUIDScalarType)
  authorizedApplicationId: string;

  @IsBoolean()
  @Field()
  canAccessApplication: boolean;

  @IsBoolean()
  @Field()
  canAccessAllPermissionFlags: boolean;
}

@InputType()
export class UpsertRoleApplicationsInput {
  @IsUUID()
  @IsNotEmpty()
  @Field(() => UUIDScalarType)
  roleId: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RoleApplicationInput)
  @Field(() => [RoleApplicationInput])
  roleApplications: RoleApplicationInput[];
}
