import { Field, HideField, InputType, OmitType } from '@nestjs/graphql';

import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

import { LEGACY_INBOX_CHANNEL_ACCESS_DEPRECATION_REASON } from 'src/engine/metadata-modules/role/constants/legacy-inbox-channel-access-deprecation-reason.constant';
import { UpdateRolePayload } from 'src/engine/metadata-modules/role/dtos/update-role.input';

@InputType()
export class CreateRoleInput extends OmitType(UpdateRolePayload, [
  'label',
  'canAccessAllAgentChatChannels',
] as const) {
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

  // Redeclared because an inherited input field loses its deprecation in the schema
  @IsBoolean()
  @IsOptional()
  @Field({
    nullable: true,
    deprecationReason: LEGACY_INBOX_CHANNEL_ACCESS_DEPRECATION_REASON,
  })
  canAccessAllAgentChatChannels?: boolean;
}
