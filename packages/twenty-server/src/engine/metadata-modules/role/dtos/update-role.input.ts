import { Field, InputType } from '@nestjs/graphql';

import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@InputType()
export class UpdateRolePayload {
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  @Field({ nullable: true })
  label?: string;

  @IsString()
  @IsOptional()
  @Field({ nullable: true })
  description?: string;

  @IsString()
  @IsOptional()
  @Field({ nullable: true })
  icon?: string;

  @IsBoolean()
  @IsOptional()
  @Field({ nullable: true })
  canUpdateAllSettings?: boolean;

  @IsBoolean()
  @IsOptional()
  @Field({ nullable: true })
  canAccessAllTools?: boolean;

  @IsBoolean()
  @IsOptional()
  @Field({ nullable: true })
  canAccessAllAgentChatChannels?: boolean;

  @IsBoolean()
  @IsOptional()
  @Field({ nullable: true })
  canReadAllObjectRecords?: boolean;

  @IsBoolean()
  @IsOptional()
  @Field({ nullable: true })
  canCreateAllObjectRecords?: boolean;

  @IsBoolean()
  @IsOptional()
  @Field({ nullable: true })
  canUpdateAllObjectRecords?: boolean;

  @IsBoolean()
  @IsOptional()
  @Field({ nullable: true })
  canSoftDeleteAllObjectRecords?: boolean;

  @IsBoolean()
  @IsOptional()
  @Field({ nullable: true })
  canDestroyAllObjectRecords?: boolean;

  @IsBoolean()
  @IsOptional()
  @Field({ nullable: true })
  canBeAssignedToUsers?: boolean;

  @IsBoolean()
  @IsOptional()
  @Field({ nullable: true })
  canBeAssignedToAgents?: boolean;

  @IsBoolean()
  @IsOptional()
  @Field({ nullable: true })
  canBeAssignedToApiKeys?: boolean;
}

@InputType()
export class UpdateRoleInput {
  @Type(() => UpdateRolePayload)
  @ValidateNested()
  @Field(() => UpdateRolePayload)
  update: UpdateRolePayload;

  @IsNotEmpty()
  @Field(() => UUIDScalarType, {
    description: 'The id of the role to update',
  })
  @IsUUID()
  id!: string;
}
