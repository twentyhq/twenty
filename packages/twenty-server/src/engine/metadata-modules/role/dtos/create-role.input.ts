import { Field, HideField, InputType } from '@nestjs/graphql';

import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

import { CAN_ACCESS_ALL_APPLICATIONS_DESCRIPTION } from 'src/engine/metadata-modules/role/constants/can-access-all-applications-description.constant';
import { LEGACY_INBOX_CHANNEL_ACCESS_DEPRECATION_REASON } from 'src/engine/metadata-modules/role/constants/legacy-inbox-channel-access-deprecation-reason.constant';

@InputType()
export class CreateRoleInput {
  @IsUUID()
  @IsOptional()
  @Field({ nullable: true })
  id?: string;

  @HideField()
  universalIdentifier?: string;

  @IsString()
  @IsNotEmpty()
  @Field({ nullable: false })
  label: string;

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
  @Field({
    nullable: true,
    description: CAN_ACCESS_ALL_APPLICATIONS_DESCRIPTION,
  })
  canAccessAllApplications?: boolean;

  @IsBoolean()
  @IsOptional()
  @Field({ nullable: true })
  canAccessAllInboxChannels?: boolean;

  @IsBoolean()
  @IsOptional()
  @Field({
    nullable: true,
    deprecationReason: LEGACY_INBOX_CHANNEL_ACCESS_DEPRECATION_REASON,
  })
  canAccessAllAgentChatChannels?: boolean;

  @IsBoolean()
  @IsOptional()
  @Field({ nullable: true })
  canReadAllObjectRecords?: boolean;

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
