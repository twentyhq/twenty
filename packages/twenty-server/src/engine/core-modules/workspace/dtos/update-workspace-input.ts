import { Field, InputType } from '@nestjs/graphql';
import { isString, isUndefined } from '@sniptt/guards';

import GraphQLJSON from 'graphql-type-json';
import { type AiModelTier } from 'twenty-shared/ai';
import {
  EVENT_LOG_RETENTION,
  WORKSPACE_DISPLAY_NAME_MAX_LENGTH,
} from 'twenty-shared/constants';
import {
  WORKSPACE_ACCENT_COLORS,
  WORKSPACE_UI_SCALES,
  type WorkspaceAccentColor,
  type WorkspaceUiScale,
} from 'twenty-shared/workspace';

import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsObject,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { AiDataPolicyInput } from 'src/engine/core-modules/workspace/dtos/ai-data-policy.input';
import { AiChatAssistantMode } from 'src/engine/core-modules/workspace/enums/ai-chat-assistant-mode.enum';
import { AiChatAssistantProfileInput } from 'src/engine/core-modules/workspace/dtos/ai-chat-assistant-profile.input';
import { WorkspaceDiscoverability } from 'src/engine/core-modules/workspace/types/workspace-discoverability.type';
import { AiModelTier as AiModelTierEnum } from 'src/engine/metadata-modules/ai/ai-models/types/ai-model-tier.enum';

@InputType()
export class UpdateWorkspaceInput {
  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  subdomain?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  @Transform(({ value }) =>
    isString(value) ? value.trim().toLowerCase() : value,
  )
  @Matches(
    /^(([a-zA-Z0-9]|[a-zA-Z0-9][a-zA-Z0-9-]*[a-zA-Z0-9])\.)*([A-Za-z0-9]|[A-Za-z0-9][A-Za-z0-9-]*[A-Za-z0-9])$/,
  )
  customDomain?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => (isString(value) ? value.trim() : value))
  @MaxLength(WORKSPACE_DISPLAY_NAME_MAX_LENGTH)
  displayName?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  logo?: string;

  @Field(() => String, { nullable: true })
  @IsIn(WORKSPACE_ACCENT_COLORS)
  @ValidateIf(
    ({ accentColor }: UpdateWorkspaceInput) => !isUndefined(accentColor),
  )
  accentColor?: WorkspaceAccentColor;

  @Field(() => String, { nullable: true })
  @IsIn(WORKSPACE_UI_SCALES)
  @ValidateIf(({ uiScale }: UpdateWorkspaceInput) => !isUndefined(uiScale))
  uiScale?: WorkspaceUiScale;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  inviteHash?: string;

  @Field({ nullable: true })
  @IsBoolean()
  @IsOptional()
  isPublicInviteLinkEnabled?: boolean;

  @Field({ nullable: true })
  @IsBoolean()
  @IsOptional()
  isCampaignClickTrackingEnabled?: boolean;

  @Field({ nullable: true })
  @IsBoolean()
  @IsOptional()
  isCampaignOpenTrackingEnabled?: boolean;

  @Field({ nullable: true })
  @IsBoolean()
  @IsOptional()
  isOAuthClientInstallRestricted?: boolean;

  @Field(() => WorkspaceDiscoverability, { nullable: true })
  @IsEnum(WorkspaceDiscoverability)
  @IsOptional()
  workspaceDiscoverability?: WorkspaceDiscoverability;

  @Field({ nullable: true })
  @IsBoolean()
  @IsOptional()
  allowImpersonation?: boolean;

  @Field({ nullable: true })
  @IsBoolean()
  @IsOptional()
  isGoogleAuthEnabled?: boolean;

  @Field({ nullable: true })
  @IsBoolean()
  @IsOptional()
  isMicrosoftAuthEnabled?: boolean;

  @Field({ nullable: true })
  @IsBoolean()
  @IsOptional()
  isPasswordAuthEnabled?: boolean;

  @Field({ nullable: true })
  @IsBoolean()
  @IsOptional()
  isGoogleAuthBypassEnabled?: boolean;

  @Field({ nullable: true })
  @IsBoolean()
  @IsOptional()
  isMicrosoftAuthBypassEnabled?: boolean;

  @Field({ nullable: true })
  @IsBoolean()
  @IsOptional()
  isPasswordAuthBypassEnabled?: boolean;

  @Field(() => UUIDScalarType, { nullable: true })
  @IsUUID()
  @IsOptional()
  defaultRoleId?: string;

  @Field({ nullable: true })
  @IsBoolean()
  @IsOptional()
  isTwoFactorAuthenticationEnforced?: boolean;

  @Field({ nullable: true })
  @IsInt()
  @Min(0)
  @IsOptional()
  trashRetentionDays?: number;

  @Field({ nullable: true })
  @IsInt()
  @Min(EVENT_LOG_RETENTION.minInDays)
  @Max(EVENT_LOG_RETENTION.maxInDays)
  @IsOptional()
  eventLogRetentionDays?: number;

  @Field(() => AiModelTierEnum, { nullable: true })
  @IsEnum(AiModelTierEnum)
  @IsOptional()
  aiChatModelTier?: AiModelTier;

  @Field(() => AiModelTierEnum, { nullable: true })
  @IsEnum(AiModelTierEnum)
  @IsOptional()
  aiAgentModelTier?: AiModelTier;

  @Field({ nullable: true })
  @IsBoolean()
  @IsOptional()
  isAutoModelSelectionEnabled?: boolean;

  @Field(() => GraphQLJSON, { nullable: true })
  @IsObject()
  @IsOptional()
  aiModelIdByTier?: Partial<Record<AiModelTier, string>>;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  aiEvaluationModelId?: string;

  @Field(() => AiChatAssistantMode, { nullable: true })
  @IsEnum(AiChatAssistantMode)
  @ValidateIf(
    ({ aiChatDirectMessageAssistantMode }: UpdateWorkspaceInput) =>
      !isUndefined(aiChatDirectMessageAssistantMode),
  )
  aiChatDirectMessageAssistantMode?: AiChatAssistantMode;

  @Field(() => AiChatAssistantMode, { nullable: true })
  @IsEnum(AiChatAssistantMode)
  @ValidateIf(
    ({ aiChatInboxAssistantMode }: UpdateWorkspaceInput) =>
      !isUndefined(aiChatInboxAssistantMode),
  )
  aiChatInboxAssistantMode?: AiChatAssistantMode;

  @Field(() => AiChatAssistantProfileInput, { nullable: true })
  @IsObject()
  @ValidateIf(
    ({ aiChatAssistantProfile }: UpdateWorkspaceInput) =>
      !isUndefined(aiChatAssistantProfile),
  )
  aiChatAssistantProfile?: AiChatAssistantProfileInput;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  aiAdditionalInstructions?: string;

  @Field(() => AiDataPolicyInput, { nullable: true })
  @IsObject()
  @ValidateNested()
  @Type(() => AiDataPolicyInput)
  @ValidateIf(
    ({ aiDataPolicy }: UpdateWorkspaceInput) => !isUndefined(aiDataPolicy),
  )
  aiDataPolicy?: AiDataPolicyInput;

  @Field(() => [String], { nullable: true })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  editableProfileFields?: string[];

  // TODO(@neo773): remove once frontends cached before isInternalImportEnabled are gone
  @Field({ nullable: true })
  @IsBoolean()
  @IsOptional()
  isInternalMessagesImportEnabled?: boolean;

  @Field({ nullable: true })
  @IsBoolean()
  @IsOptional()
  isInternalImportEnabled?: boolean;
}
