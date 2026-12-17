import { Field, InputType } from '@nestjs/graphql';

import { IsArray, IsNotEmpty, IsUUID } from 'class-validator';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@InputType()
export class UpsertRoleApplicationsInput {
  @IsUUID()
  @IsNotEmpty()
  @Field(() => UUIDScalarType)
  roleId: string;

  @IsArray()
  @IsUUID('all', { each: true })
  @Field(() => [UUIDScalarType])
  authorizedApplicationIds: string[];
}
