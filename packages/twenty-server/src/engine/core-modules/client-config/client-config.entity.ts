import {
  Field,
  GraphQLISODateTime,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql';

import {
  type DataResidencyRegion,
  type AiModelTier,
  type AiSdkPackage,
} from 'twenty-shared/ai';
import { FeatureFlagKey } from 'twenty-shared/types';

import { SupportDriver } from 'src/engine/core-modules/twenty-config/interfaces/support.interface';

import { BillingTrialPeriodDTO } from 'src/engine/core-modules/billing/dtos/billing-trial-period.dto';
import { BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';
import { CaptchaDriverType } from 'src/engine/core-modules/captcha/interfaces';
import { AuthProvidersDTO } from 'src/engine/core-modules/workspace/dtos/public-workspace-data.dto';
import { type AiModelKind } from 'src/engine/metadata-modules/ai/ai-models/constants/ai-model-kinds.constant';
import { AiModelTier as AiModelTierEnum } from 'src/engine/metadata-modules/ai/ai-models/types/ai-model-tier.enum';
import { ModelFamily } from 'src/engine/metadata-modules/ai/ai-models/types/model-family.enum';
import { type ModelId } from 'src/engine/metadata-modules/ai/ai-models/types/model-id.type';

registerEnumType(FeatureFlagKey, {
  name: 'FeatureFlagKey',
});

registerEnumType(ModelFamily, {
  name: 'ModelFamily',
});

@ObjectType()
export class NativeModelCapabilities {
  @Field(() => Boolean, { nullable: true })
  webSearch?: boolean;

  @Field(() => Boolean, { nullable: true })
  twitterSearch?: boolean;
}

@ObjectType()
export class ClientAiModelConfig {
  @Field(() => String)
  modelId: ModelId;

  @Field(() => String)
  label: string;

  @Field(() => ModelFamily, { nullable: true })
  modelFamily?: ModelFamily;

  @Field({ nullable: true })
  modelFamilyLabel?: string;

  @Field(() => String, { nullable: true })
  sdkPackage: AiSdkPackage | null;

  @Field(() => Number, { nullable: true })
  inputCostPerMillionTokens?: number;

  @Field(() => Number, { nullable: true })
  outputCostPerMillionTokens?: number;

  @Field(() => NativeModelCapabilities, { nullable: true })
  nativeCapabilities?: NativeModelCapabilities;

  @Field(() => Boolean, { nullable: true })
  isDeprecated?: boolean;

  @Field(() => String, { nullable: true })
  providerName?: string;

  @Field(() => String, { nullable: true })
  providerLabel?: string;

  @Field(() => Number, { nullable: true })
  contextWindowTokens?: number;

  @Field(() => Number, { nullable: true })
  maxOutputTokens?: number;

  @Field(() => String, { nullable: true })
  dataResidency?: string;

  @Field(() => Boolean, { nullable: true })
  zeroDataRetention?: boolean;

  @Field(() => Number, { nullable: true })
  intelligenceIndex?: number;

  @Field(() => Number, { nullable: true })
  outputTokensPerSecond?: number;

  @Field(() => Number, { nullable: true })
  costPerTask?: number;

  // Reasoning levels a pin may name as `modelId@effort`; empty when the model takes none, unset on a variant naming its own.
  @Field(() => [String], { nullable: true })
  efforts?: string[];

  @Field(() => String, { nullable: true })
  effort?: string;

  @Field(() => Boolean, { nullable: true })
  isBenchmarkInherited?: boolean;
}

@ObjectType()
// Kept out of aiModels so existing pickers never offer a model that cannot answer a chat turn.
export class ClientAiEvaluationModelConfig {
  @Field(() => String)
  modelId: string;

  @Field(() => String)
  label: string;

  @Field(() => String, { nullable: true })
  description?: string;

  @Field(() => String, { nullable: true })
  providerLabel?: string;

  @Field(() => Boolean)
  isAvailable: boolean;

  @Field(() => [String])
  supportedQuestionTypes: string[];

  @Field(() => Number, { nullable: true })
  maxCriteriaPerQuestion?: number;

  @Field(() => Number, { nullable: true })
  maxScoreLevels?: number;

  @Field(() => Number, { nullable: true })
  medianLatencyMs?: number;

  @Field(() => Number, { nullable: true })
  inputCostPerMillionTokens?: number;

  @Field(() => Number, { nullable: true })
  outputCostPerMillionTokens?: number;

  @Field(() => Boolean, { nullable: true })
  isDeprecated?: boolean;

  @Field(() => String, { nullable: true })
  dataResidency?: string;

  @Field(() => Boolean, { nullable: true })
  zeroDataRetention?: boolean;
}

@ObjectType()
export class ClientAiModelTierConfig {
  @Field(() => AiModelTierEnum)
  tier: AiModelTier;

  @Field(() => String)
  modelId: ModelId;

  @Field(() => String, { nullable: true })
  requiredDataResidencyRegion: DataResidencyRegion | null;

  @Field(() => Boolean)
  isZeroDataRetentionRequired: boolean;
}

@ObjectType()
export class AdminAiModelConfig {
  @Field(() => String)
  // Composite `provider/modelName` id.
  modelId: string;

  @Field(() => String)
  label: string;

  @Field(() => String)
  kind: AiModelKind;

  @Field(() => ModelFamily, { nullable: true })
  modelFamily?: ModelFamily;

  @Field({ nullable: true })
  modelFamilyLabel?: string;

  @Field(() => String, { nullable: true })
  sdkPackage: AiSdkPackage | null;

  @Field(() => Boolean)
  isAvailable: boolean;

  @Field(() => Boolean)
  isAdminEnabled: boolean;

  @Field(() => Boolean, { nullable: true })
  isDeprecated?: boolean;

  @Field(() => Number, { nullable: true })
  contextWindowTokens?: number;

  @Field(() => Number, { nullable: true })
  maxOutputTokens?: number;

  @Field(() => Number, { nullable: true })
  inputCostPerMillionTokens?: number;

  @Field(() => Number, { nullable: true })
  outputCostPerMillionTokens?: number;

  @Field(() => String, { nullable: true })
  providerName?: string;

  @Field(() => String, { nullable: true })
  providerLabel?: string;

  @Field(() => String, { nullable: true })
  // Bare SDK model name, not the composite modelId.
  name?: string;

  @Field(() => String, { nullable: true })
  dataResidency?: string;

  @Field(() => [String], { nullable: true })
  efforts?: string[];
}

@ObjectType()
export class AdminAiModelTierDefault {
  @Field(() => AiModelTierEnum)
  tier: AiModelTier;

  @Field(() => String, { nullable: true })
  modelId?: string;
}

@ObjectType('AdminAiModels')
export class AdminAiModelsDTO {
  @Field(() => [AdminAiModelConfig])
  models: AdminAiModelConfig[];

  @Field(() => [AdminAiModelTierDefault])
  defaultModelByTier: AdminAiModelTierDefault[];
}

@ObjectType()
export class Billing {
  @Field(() => Boolean)
  isBillingEnabled: boolean;

  @Field(() => String, { nullable: true })
  billingUrl?: string;

  @Field(() => String, { nullable: true })
  stripePublishableKey?: string;

  @Field(() => [BillingTrialPeriodDTO])
  trialPeriods: BillingTrialPeriodDTO[];

  @Field(() => [BillingPlanKey])
  sellablePlanKeys: BillingPlanKey[];
}

@ObjectType()
export class Support {
  @Field(() => SupportDriver)
  supportDriver: SupportDriver;

  @Field(() => String, { nullable: true })
  supportFrontChatId?: string;
}

@ObjectType()
export class Sentry {
  @Field(() => String, { nullable: true })
  environment?: string;

  @Field(() => String, { nullable: true })
  release?: string;

  @Field(() => String, { nullable: true })
  dsn?: string;

  @Field(() => Number, { nullable: true })
  tracesSampleRate?: number;
}

@ObjectType()
export class Captcha {
  @Field(() => CaptchaDriverType, { nullable: true })
  provider: CaptchaDriverType | undefined;

  @Field(() => String, { nullable: true })
  siteKey: string | undefined;
}

@ObjectType()
export class ApiConfig {
  @Field(() => Number, { nullable: false })
  mutationMaximumAffectedRecords: number;
}

export class OnboardingConfig {
  importContactsCreditsReward: number;

  inviteTeamCreditsRewardPerUser: number;

  createProfileCreditsReward: number;

  upgradeCreditsReward: number;

  inviteTeamMaxInvites: number;
}

@ObjectType()
export class PublicFeatureFlagMetadata {
  @Field(() => String)
  label: string;

  @Field(() => String)
  description: string;

  @Field(() => String)
  icon: string;

  @Field(() => String, { nullable: true })
  imagePath?: string;
}

@ObjectType()
export class PublicFeatureFlag {
  @Field(() => FeatureFlagKey)
  key: FeatureFlagKey;

  @Field(() => PublicFeatureFlagMetadata)
  metadata: PublicFeatureFlagMetadata;
}

@ObjectType()
export class ClientConfigMaintenanceMode {
  @Field(() => GraphQLISODateTime)
  startAt: Date;

  @Field(() => GraphQLISODateTime)
  endAt: Date;

  @Field(() => String, { nullable: true })
  link?: string;
}

@ObjectType()
export class ClientConfig {
  @Field(() => String, { nullable: true })
  appVersion?: string;

  @Field(() => AuthProvidersDTO, { nullable: false })
  authProviders: AuthProvidersDTO;

  @Field(() => Billing, { nullable: false })
  billing: Billing;

  @Field(() => [ClientAiModelConfig])
  aiModels: ClientAiModelConfig[];

  @Field(() => [ClientAiEvaluationModelConfig])
  aiEvaluationModels: ClientAiEvaluationModelConfig[];

  @Field(() => [ClientAiModelTierConfig])
  aiModelTiers: ClientAiModelTierConfig[];

  @Field(() => Boolean)
  signInPrefilled: boolean;

  @Field(() => Boolean)
  isMultiWorkspaceEnabled: boolean;

  @Field(() => Boolean)
  isEmailVerificationRequired: boolean;

  @Field(() => String, { nullable: true })
  defaultSubdomain: string;

  @Field(() => String)
  frontDomain: string;

  @Field(() => String)
  serverUrl: string;

  @Field(() => String, { nullable: true })
  publicFunctionDomain: string | null;

  @Field(() => Boolean)
  analyticsEnabled: boolean;

  @Field(() => Support)
  support: Support;

  @Field(() => Boolean)
  isAttachmentPreviewEnabled: boolean;

  @Field(() => Sentry)
  sentry: Sentry;

  @Field(() => Captcha)
  captcha: Captcha;

  @Field(() => ApiConfig)
  api: ApiConfig;

  onboarding: OnboardingConfig | null;

  @Field(() => Boolean)
  canManageFeatureFlags: boolean;

  @Field(() => [PublicFeatureFlag])
  publicFeatureFlags: PublicFeatureFlag[];

  // Always true; kept because removing a field breaks the public API contract.
  @Field(() => Boolean)
  isCookieSessionEnabled: boolean;

  @Field(() => Boolean)
  isMicrosoftMessagingEnabled: boolean;

  @Field(() => Boolean)
  isMicrosoftCalendarEnabled: boolean;

  @Field(() => Boolean)
  isGoogleMessagingEnabled: boolean;

  @Field(() => Boolean)
  isGoogleCalendarEnabled: boolean;

  @Field(() => Boolean)
  isConfigVariablesInDbEnabled: boolean;

  @Field(() => Boolean)
  isImapSmtpCaldavEnabled: boolean;

  @Field(() => Boolean)
  isEmailingDomainInDemoMode: boolean;

  @Field(() => Boolean)
  allowRequestsToTwentyIcons: boolean;

  @Field(() => String, { nullable: true })
  calendarBookingPageId?: string;

  @Field(() => Boolean)
  isCompanyEnrichmentEnabled: boolean;

  @Field(() => Boolean)
  isCloudflareIntegrationEnabled: boolean;

  @Field(() => Boolean)
  isClickHouseConfigured: boolean;

  @Field(() => Boolean)
  isWorkspaceSchemaDDLLocked: boolean;

  @Field(() => Boolean)
  isOnboardingAiChatEnabled: boolean;

  @Field(() => String)
  enterpriseInstanceType: string;

  @Field(() => ClientConfigMaintenanceMode, { nullable: true })
  maintenance?: ClientConfigMaintenanceMode;

  @Field(() => String)
  webPushVapidPublicKey: string;
}
