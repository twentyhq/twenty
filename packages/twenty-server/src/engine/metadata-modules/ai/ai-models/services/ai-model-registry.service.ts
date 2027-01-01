import { Injectable, Logger } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { type LanguageModel, type TranscriptionModel } from 'ai';
import { isNonEmptyString } from '@sniptt/guards';
import {
  AUTO_SELECT_WORKSPACE_DEFAULT_MODEL_ID,
  DEFAULT_AI_AGENT_MODEL_TIER,
  getAiModelTierFromModelId,
  type AiModelEffort,
  type AiModelTier,
  type AiSdkPackage,
  AI_MODEL_EFFORT_LABELS,
  isAiModelCompliantWithDataPolicy,
  parseAiModelVariantId,
  type AiDataPolicy,
} from 'twenty-shared/ai';

import { MAX_SEATS_WITHOUT_ENTERPRISE_KEY } from 'src/engine/core-modules/enterprise/constants/max-seats-without-organization-key.constant';
import { CustomAiProviderAccessService } from 'src/engine/core-modules/enterprise/services/custom-ai-provider-access.service';
import { ConfigVariablesGroup } from 'src/engine/core-modules/twenty-config/enums/config-variables-group.enum';
import { ConfigGroupHashService } from 'src/engine/core-modules/twenty-config/services/config-group-hash.service';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { AiModelPreferencesService } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-preferences.service';
import { ProviderConfigService } from 'src/engine/metadata-modules/ai/ai-models/services/provider-config.service';
import {
  SdkProviderFactoryService,
  type AiSdkProviderInstance,
} from 'src/engine/metadata-modules/ai/ai-models/services/sdk-provider-factory.service';
import { type AiModelConfig } from 'src/engine/metadata-modules/ai/ai-models/types/ai-model-config.type';
import { type AiEvaluationModelConfig } from 'src/engine/metadata-modules/ai/ai-models/types/ai-evaluation-model-config.type';
import { type AiEvaluationModel } from 'src/engine/metadata-modules/ai/ai-models/types/ai-evaluation-model.type';
import { type AiTranscriptionModelConfig } from 'src/engine/metadata-modules/ai/ai-models/types/ai-transcription-model-config.type';
import { type AiProviderConfig } from 'src/engine/metadata-modules/ai/ai-models/types/ai-provider-config.type';
import { type AiProviderModelConfig } from 'src/engine/metadata-modules/ai/ai-models/types/ai-provider-model-config.type';
import { type AiProvidersConfig } from 'src/engine/metadata-modules/ai/ai-models/types/ai-providers-config.type';
import { DEFAULT_CONTEXT_WINDOW_TOKENS } from 'src/engine/metadata-modules/ai/ai-models/types/default-context-window-tokens.constant';
import {
  isAutoSelectModelId,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import { DEFAULT_MAX_OUTPUT_TOKENS } from 'src/engine/metadata-modules/ai/ai-models/types/default-max-output-tokens.constant';
import { buildCompositeModelId } from 'src/engine/metadata-modules/ai/ai-models/utils/composite-model-id.util';
import { getAiModelTiersByDistance } from 'src/engine/metadata-modules/ai/ai-models/utils/get-ai-model-tiers-by-distance.util';
import { getAvailableEfforts } from 'src/engine/metadata-modules/ai/ai-models/utils/get-available-efforts.util';
import { getPositiveTokenLimitOrDefault } from 'src/engine/metadata-modules/ai/ai-models/utils/get-positive-token-limit-or-default.util';
import { inferModelFamily } from 'src/engine/metadata-modules/ai/ai-models/utils/infer-model-family.util';
import { isPremiumAiModel } from 'src/engine/metadata-modules/ai/ai-models/utils/is-premium-ai-model.util';
import { isProviderConfigured } from 'src/engine/metadata-modules/ai/ai-models/utils/is-provider-configured.util';
import { NO_AI_DATA_POLICY } from 'src/engine/metadata-modules/ai/ai-models/constants/no-ai-data-policy.constant';
import { type WorkspaceAiModelSettings } from 'src/engine/metadata-modules/ai/ai-models/types/workspace-ai-model-settings.type';

export interface RegisteredAiModel {
  modelId: string;
  sdkPackage: AiSdkPackage;
  model: LanguageModel;
  supportsReasoning?: boolean;
  effort?: AiModelEffort;
  providerName?: string;
  modelsDevName?: string;
}

export type RegisteredAiTranscriptionModel = {
  modelId: string;
  sdkPackage: AiSdkPackage;
  model: TranscriptionModel;
  providerName: string;
};

export type RegisteredAiEvaluationModel = {
  modelId: string;
  sdkPackage: AiSdkPackage;
  model: AiEvaluationModel;
  providerName: string;
};

@Injectable()
export class AiModelRegistryService {
  private readonly logger = new Logger(AiModelRegistryService.name);
  private modelRegistry: Map<string, RegisteredAiModel> = new Map();
  private modelConfigCache: Map<string, AiModelConfig> = new Map();
  // separate so transcription models never reach the chat picker or token costing
  private transcriptionRegistry: Map<string, RegisteredAiTranscriptionModel> =
    new Map();
  private transcriptionConfigCache: Map<string, AiTranscriptionModelConfig> =
    new Map();
  // separate for the same reason: evaluation models cannot answer a chat turn
  private evaluationRegistry: Map<string, RegisteredAiEvaluationModel> =
    new Map();
  private evaluationConfigCache: Map<string, AiEvaluationModelConfig> =
    new Map();
  private providerModelDefCache: Map<
    string,
    { providerName: string; modelDef: AiProviderModelConfig }
  > = new Map();
  private currentConfigHash: string | null = null;
  private areCustomProvidersRegistered = true;

  constructor(
    private readonly providerConfigService: ProviderConfigService,
    private readonly sdkProviderFactory: SdkProviderFactoryService,
    private readonly preferencesService: AiModelPreferencesService,
    private readonly configGroupHashService: ConfigGroupHashService,
    private readonly customAiProviderAccessService: CustomAiProviderAccessService,
  ) {}

  // rebuilt lazily when the LLM config hash changes; seats are not in that hash, so the custom-provider entitlement
  // is compared too and an instance past the threshold loses its custom models on the next read
  private ensureFresh(): void {
    const configHash = this.configGroupHashService.computeHash(
      ConfigVariablesGroup.LLM,
    );
    const areCustomProvidersAllowed =
      this.customAiProviderAccessService.getCachedHasAccess();

    if (
      configHash === this.currentConfigHash &&
      areCustomProvidersAllowed === this.areCustomProvidersRegistered
    ) {
      return;
    }

    this.buildModelRegistry(areCustomProvidersAllowed);
    this.currentConfigHash = configHash;
    this.areCustomProvidersRegistered = areCustomProvidersAllowed;
  }

  private buildModelRegistry(areCustomProvidersAllowed: boolean): void {
    this.modelRegistry.clear();
    this.sdkProviderFactory.clearCache();
    this.modelConfigCache.clear();
    this.transcriptionRegistry.clear();
    this.transcriptionConfigCache.clear();
    this.evaluationRegistry.clear();
    this.evaluationConfigCache.clear();
    this.providerModelDefCache.clear();

    const providers = this.providerConfigService.getResolvedProviders({
      includeCustomProviders: areCustomProvidersAllowed,
    });

    this.registerModelsFromProviders(providers);
    this.registerSupportedVariants();
  }

  private registerModelsFromProviders(providers: AiProvidersConfig): void {
    for (const [providerKey, config] of Object.entries(providers)) {
      if (!config.npm) {
        this.logger.warn(
          `Skipping provider "${providerKey}": missing npm field`,
        );
        continue;
      }

      const models = config.models ?? [];

      if (models.length === 0) {
        continue;
      }

      const sdkInstance = isProviderConfigured(config)
        ? this.sdkProviderFactory.createProvider(providerKey, config)
        : undefined;

      for (const modelDef of models) {
        const compositeId = buildCompositeModelId(providerKey, modelDef.name);

        if (modelDef.kind === 'transcription') {
          this.registerTranscriptionModel({
            compositeId,
            providerKey,
            config,
            modelDef,
            sdkInstance,
          });

          continue;
        }

        if (modelDef.kind === 'evaluation') {
          this.registerEvaluationModel({
            compositeId,
            providerKey,
            config,
            modelDef,
            sdkInstance,
          });

          continue;
        }

        this.modelConfigCache.set(
          compositeId,
          this.toAiModelConfig(compositeId, config, modelDef),
        );

        this.providerModelDefCache.set(compositeId, {
          providerName: providerKey,
          modelDef,
        });

        const createModel = sdkInstance?.createModel;

        if (isDefined(createModel)) {
          this.modelRegistry.set(compositeId, {
            modelId: compositeId,
            sdkPackage: config.npm,
            model: createModel(modelDef.name),
            supportsReasoning: modelDef.supportsReasoning,
            providerName: providerKey,
            modelsDevName: config.name,
          });
        }
      }
    }
  }

  private registerSupportedVariants(): void {
    // the client must resolve every selectable effort before a pin is saved
    for (const modelConfig of Array.from(this.modelConfigCache.values())) {
      for (const effort of getAvailableEfforts(modelConfig)) {
        this.registerVariant(`${modelConfig.modelId}@${effort}`);
      }
    }
  }

  private registerVariant(variantId: string): void {
    const variant = this.resolveConfiguredVariant(variantId);

    if (!isDefined(variant)) {
      return;
    }

    const { baseConfig, effort } = variant;

    this.modelConfigCache.set(variantId, {
      ...baseConfig,
      modelId: variantId,
      label: `${baseConfig.label} (${AI_MODEL_EFFORT_LABELS[effort]})`,
      effort,
      // a reading is only valid at its own effort, never inherit the base model's
      benchmark: baseConfig.benchmarkByEffort?.[effort],
    });

    const baseModelDef = this.providerModelDefCache.get(baseConfig.modelId);

    if (isDefined(baseModelDef)) {
      this.providerModelDefCache.set(variantId, baseModelDef);
    }

    const baseModel = this.modelRegistry.get(baseConfig.modelId);

    if (isDefined(baseModel)) {
      this.modelRegistry.set(variantId, {
        ...baseModel,
        modelId: variantId,
        effort,
      });
    }
  }

  private resolveConfiguredVariant(
    variantId: string,
  ): { baseConfig: AiModelConfig; effort: AiModelEffort } | undefined {
    if (this.modelConfigCache.has(variantId)) {
      return undefined;
    }

    const { modelId, effort } = parseAiModelVariantId(variantId);

    if (!isDefined(effort)) {
      return undefined;
    }

    const baseConfig = this.modelConfigCache.get(modelId);

    if (!isDefined(baseConfig)) {
      return undefined;
    }

    if (!getAvailableEfforts(baseConfig).includes(effort)) {
      return undefined;
    }

    return { baseConfig, effort };
  }

  private registerTranscriptionModel({
    compositeId,
    providerKey,
    config,
    modelDef,
    sdkInstance,
  }: {
    compositeId: string;
    providerKey: string;
    config: AiProviderConfig;
    modelDef: AiProviderModelConfig;
    sdkInstance: AiSdkProviderInstance | undefined;
  }): void {
    // an omitted price would bill nothing while the provider charges; an explicit 0 is allowed
    if (!isDefined(modelDef.costPerMinute)) {
      this.logger.error(
        `Skipping transcription model "${compositeId}": costPerMinute is required`,
      );

      return;
    }

    this.transcriptionConfigCache.set(compositeId, {
      modelId: compositeId,
      sdkPackage: config.npm,
      label: modelDef.label,
      description: modelDef.description ?? compositeId,
      dataResidency: modelDef.dataResidency ?? config.dataResidency,
      zeroDataRetention: modelDef.zeroDataRetention,
      costPerMinute: modelDef.costPerMinute,
      isDeprecated: modelDef.isDeprecated,
    });

    if (!sdkInstance) {
      return;
    }

    const createTranscriptionModel = sdkInstance.createTranscriptionModel;

    if (!isDefined(createTranscriptionModel)) {
      this.logger.warn(
        `Skipping transcription model "${compositeId}": ${config.npm} exposes no transcription API`,
      );

      return;
    }

    this.transcriptionRegistry.set(compositeId, {
      modelId: compositeId,
      sdkPackage: config.npm,
      model: createTranscriptionModel(modelDef.name),
      providerName: providerKey,
    });
  }

  getTranscriptionModel(
    modelId: string,
  ): RegisteredAiTranscriptionModel | undefined {
    this.ensureFresh();

    return this.transcriptionRegistry.get(modelId);
  }

  getAvailableTranscriptionModels(): RegisteredAiTranscriptionModel[] {
    this.ensureFresh();

    return Array.from(this.transcriptionRegistry.values());
  }

  getDefaultTranscriptionModel(): RegisteredAiTranscriptionModel | undefined {
    return this.getAvailableTranscriptionModels().find(
      (model) => !this.getTranscriptionModelConfig(model.modelId)?.isDeprecated,
    );
  }

  getTranscriptionModelConfig(
    modelId: string,
  ): AiTranscriptionModelConfig | undefined {
    this.ensureFresh();

    return this.transcriptionConfigCache.get(modelId);
  }

  // same rule as getDefaultTranscriptionModel, or a deprecated-only registry would advertise unresolvable dictation
  hasTranscriptionModel(): boolean {
    return isDefined(this.getDefaultTranscriptionModel());
  }

  private registerEvaluationModel({
    compositeId,
    providerKey,
    config,
    modelDef,
    sdkInstance,
  }: {
    compositeId: string;
    providerKey: string;
    config: AiProviderConfig;
    modelDef: AiProviderModelConfig;
    sdkInstance: AiSdkProviderInstance | undefined;
  }): void {
    const { supportedQuestionTypes } = modelDef;

    // custom providers merged at runtime bypass the schema, and a model without question types would accept
    // every node and fail at the provider
    if (!isNonEmptyArray(supportedQuestionTypes)) {
      this.logger.error(
        `Skipping evaluation model "${compositeId}": supportedQuestionTypes is required`,
      );

      return;
    }

    if (
      !isDefined(modelDef.inputCostPerMillionTokens) ||
      !isDefined(modelDef.outputCostPerMillionTokens)
    ) {
      this.logger.error(
        `Skipping evaluation model "${compositeId}": token costs are required`,
      );

      return;
    }

    this.evaluationConfigCache.set(compositeId, {
      modelId: compositeId,
      providerName: providerKey,
      name: modelDef.name,
      sdkPackage: config.npm,
      label: modelDef.label,
      description: modelDef.description ?? compositeId,
      inputCostPerMillionTokens: modelDef.inputCostPerMillionTokens,
      outputCostPerMillionTokens: modelDef.outputCostPerMillionTokens,
      supportedQuestionTypes: [...supportedQuestionTypes],
      maxCriteriaPerQuestion: modelDef.maxCriteriaPerQuestion,
      maxScoreLevels: modelDef.maxScoreLevels,
      medianLatencyMs: modelDef.medianLatencyMs,
      dataResidency: modelDef.dataResidency ?? config.dataResidency,
      zeroDataRetention: modelDef.zeroDataRetention,
      isDeprecated: modelDef.isDeprecated,
    });

    const createEvaluationModel = sdkInstance?.createEvaluationModel;

    if (!isDefined(createEvaluationModel)) {
      return;
    }

    this.evaluationRegistry.set(compositeId, {
      modelId: compositeId,
      sdkPackage: config.npm,
      model: createEvaluationModel(modelDef.name),
      providerName: providerKey,
    });
  }

  getEvaluationModel(modelId: string): RegisteredAiEvaluationModel | undefined {
    this.ensureFresh();

    return this.evaluationRegistry.get(modelId);
  }

  getEvaluationModelConfig(
    modelId: string,
  ): AiEvaluationModelConfig | undefined {
    this.ensureFresh();

    return this.evaluationConfigCache.get(modelId);
  }

  getAvailableEvaluationModelConfigs(): AiEvaluationModelConfig[] {
    this.ensureFresh();

    return Array.from(this.evaluationConfigCache.values());
  }

  private toAiModelConfig(
    compositeId: string,
    providerConfig: AiProviderConfig,
    modelDef: AiProviderModelConfig,
  ): AiModelConfig {
    return {
      modelId: compositeId,
      label: modelDef.label,
      sdkPackage: providerConfig.npm,
      description: modelDef.description ?? compositeId,
      modelFamily:
        modelDef.modelFamily ??
        inferModelFamily(providerConfig.name ?? '', modelDef.name),
      // one Bedrock provider serves both eu.* and global.* models, so the model value wins
      dataResidency: modelDef.dataResidency ?? providerConfig.dataResidency,
      zeroDataRetention: modelDef.zeroDataRetention,
      inputCostPerMillionTokens: modelDef.inputCostPerMillionTokens ?? 0,
      outputCostPerMillionTokens: modelDef.outputCostPerMillionTokens ?? 0,
      cachedInputCostPerMillionTokens: modelDef.cachedInputCostPerMillionTokens,
      cacheCreationCostPerMillionTokens:
        modelDef.cacheCreationCostPerMillionTokens,
      longContextCost: modelDef.longContextCost,
      contextWindowTokens: getPositiveTokenLimitOrDefault(
        modelDef.contextWindowTokens,
        DEFAULT_CONTEXT_WINDOW_TOKENS,
      ),
      maxOutputTokens: getPositiveTokenLimitOrDefault(
        modelDef.maxOutputTokens,
        DEFAULT_MAX_OUTPUT_TOKENS,
      ),
      modalities: modelDef.modalities,
      supportsReasoning: modelDef.supportsReasoning,
      efforts: modelDef.efforts,
      benchmark: modelDef.benchmark,
      benchmarkByEffort: modelDef.benchmarkByEffort,
      isDeprecated: modelDef.isDeprecated,
    };
  }

  getModel(modelId: string): RegisteredAiModel | undefined {
    this.ensureFresh();
    this.registerVariant(modelId);

    return this.modelRegistry.get(modelId);
  }

  getAvailableModels(): RegisteredAiModel[] {
    this.ensureFresh();

    return Array.from(this.modelRegistry.values());
  }

  getModelConfig(modelId: string): AiModelConfig | undefined {
    this.ensureFresh();
    this.registerVariant(modelId);

    return this.modelConfigCache.get(modelId);
  }

  private isModelCompliantWithDataPolicy({
    modelId,
    aiDataPolicy,
  }: {
    modelId: string;
    aiDataPolicy: AiDataPolicy;
  }): boolean {
    return isAiModelCompliantWithDataPolicy({
      model: this.getModelConfig(modelId) ?? {},
      aiDataPolicy,
    });
  }

  private isPremiumModel(modelId: string): boolean {
    const modelConfig = this.getModelConfig(modelId);

    return isDefined(modelConfig) && isPremiumAiModel(modelConfig);
  }

  private isModelUsable({
    modelId,
    aiDataPolicy,
    arePremiumModelsAllowed,
  }: {
    modelId: string;
    aiDataPolicy: AiDataPolicy;
    arePremiumModelsAllowed: boolean;
  }): boolean {
    return (
      this.isModelAdminAllowed(modelId) &&
      this.isModelCompliantWithDataPolicy({ modelId, aiDataPolicy }) &&
      (arePremiumModelsAllowed || !this.isPremiumModel(modelId))
    );
  }

  private getFirstAvailableModelFromList({
    modelIds,
    aiDataPolicy,
    arePremiumModelsAllowed,
  }: {
    modelIds: string[];
    aiDataPolicy: AiDataPolicy;
    arePremiumModelsAllowed: boolean;
  }): RegisteredAiModel | undefined {
    for (const modelId of modelIds) {
      const model = this.getModel(modelId);

      if (
        isDefined(model) &&
        this.isModelUsable({ modelId, aiDataPolicy, arePremiumModelsAllowed })
      ) {
        return model;
      }
    }

    return undefined;
  }

  findDefaultModelForTier({
    tier,
    aiDataPolicy,
    arePremiumModelsAllowed = true,
  }: {
    tier: AiModelTier;
    aiDataPolicy: AiDataPolicy;
    arePremiumModelsAllowed?: boolean;
  }): RegisteredAiModel | undefined {
    for (const candidateTier of getAiModelTiersByDistance(tier)) {
      const model = this.getFirstAvailableModelFromList({
        modelIds:
          this.preferencesService.getDefaultModelIdsForTier(candidateTier),
        aiDataPolicy,
        arePremiumModelsAllowed,
      });

      if (isDefined(model)) {
        return model;
      }
    }

    const allowedModels = this.getAvailableModels().filter((model) =>
      this.isModelUsable({
        modelId: model.modelId,
        aiDataPolicy,
        arePremiumModelsAllowed,
      }),
    );

    return (
      allowedModels.find(
        (model) => !this.getModelConfig(model.modelId)?.isDeprecated,
      ) ?? allowedModels[0]
    );
  }

  findInstanceDefaultModelForTier(
    tier: AiModelTier,
  ): RegisteredAiModel | undefined {
    return this.findDefaultModelForTier({
      tier,
      aiDataPolicy: NO_AI_DATA_POLICY,
    });
  }

  private getDefaultModelForTier({
    tier,
    aiDataPolicy,
    arePremiumModelsAllowed,
  }: {
    tier: AiModelTier;
    aiDataPolicy: AiDataPolicy;
    arePremiumModelsAllowed: boolean;
  }): RegisteredAiModel {
    const model = this.findDefaultModelForTier({
      tier,
      aiDataPolicy,
      arePremiumModelsAllowed,
    });

    if (isDefined(model)) {
      return model;
    }

    if (isDefined(this.findDefaultModelForTier({ tier, aiDataPolicy }))) {
      throw new AiException(
        'Only premium AI models are available, and they require a payment method.',
        AiExceptionCode.PREMIUM_MODEL_REQUIRES_PAYMENT_METHOD,
      );
    }

    if (isDefined(this.findInstanceDefaultModelForTier(tier))) {
      throw new AiException(
        'No AI model meets the workspace data policy.',
        AiExceptionCode.MODEL_NOT_ALLOWED_BY_DATA_POLICY,
      );
    }

    throw new AiException(
      'No AI models are available. Configure at least one AI provider.',
      AiExceptionCode.API_KEY_NOT_CONFIGURED,
    );
  }

  private resolveModelForTier(
    tier: AiModelTier,
    workspaceSettings?: WorkspaceAiModelSettings,
  ): RegisteredAiModel {
    const aiDataPolicy =
      workspaceSettings?.effectiveAiDataPolicy ?? NO_AI_DATA_POLICY;
    const arePremiumModelsAllowed =
      workspaceSettings?.arePremiumModelsAllowed ?? true;
    const pinnedModelId =
      isDefined(workspaceSettings) &&
      !workspaceSettings.isAutoModelSelectionEnabled
        ? workspaceSettings.aiModelIdByTier[tier]
        : undefined;

    if (
      isDefined(pinnedModelId) &&
      this.isModelUsable({
        modelId: pinnedModelId,
        aiDataPolicy,
        arePremiumModelsAllowed,
      })
    ) {
      const pinnedModel = this.getModel(pinnedModelId);

      if (isDefined(pinnedModel)) {
        return pinnedModel;
      }
    }

    return this.getDefaultModelForTier({
      tier,
      aiDataPolicy,
      arePremiumModelsAllowed,
    });
  }

  private resolveAutoSelectModel(
    modelId: string,
    workspaceSettings?: WorkspaceAiModelSettings,
  ): RegisteredAiModel | undefined {
    const tier =
      modelId === AUTO_SELECT_WORKSPACE_DEFAULT_MODEL_ID
        ? (workspaceSettings?.aiAgentModelTier ?? DEFAULT_AI_AGENT_MODEL_TIER)
        : getAiModelTierFromModelId(modelId);

    if (!isDefined(tier)) {
      return undefined;
    }

    return this.resolveModelForTier(tier, workspaceSettings);
  }

  getEffectiveModelConfig(
    modelId: string,
    workspaceSettings?: WorkspaceAiModelSettings,
  ): AiModelConfig {
    this.ensureFresh();

    const autoSelectedModel = this.resolveAutoSelectModel(
      modelId,
      workspaceSettings,
    );

    if (isDefined(autoSelectedModel)) {
      return (
        this.modelConfigCache.get(autoSelectedModel.modelId) ??
        this.createDefaultConfigForCustomModel(autoSelectedModel)
      );
    }

    const config = this.modelConfigCache.get(modelId);

    if (config) {
      return config;
    }

    const registeredModel = this.getModel(modelId);

    if (registeredModel) {
      return this.createDefaultConfigForCustomModel(registeredModel);
    }

    throw new AiException(
      this.buildModelNotFoundMessage(modelId),
      AiExceptionCode.AGENT_EXECUTION_FAILED,
    );
  }

  // a model dropped past the complimentary threshold would otherwise look like a typo
  private buildModelNotFoundMessage(modelId: string): string {
    const message = `Model with ID ${modelId} not found`;

    if (this.areCustomProvidersRegistered) {
      return message;
    }

    const [providerName] = modelId.split('/');
    const isCustomProviderModel =
      isNonEmptyString(providerName) &&
      !this.providerConfigService.getCatalogProviderNames().has(providerName);

    if (!isCustomProviderModel) {
      return message;
    }

    return `${message}. Custom AI providers require a valid enterprise key above ${MAX_SEATS_WITHOUT_ENTERPRISE_KEY} seats.`;
  }

  private createDefaultConfigForCustomModel(
    registeredModel: RegisteredAiModel,
  ): AiModelConfig {
    return {
      modelId: registeredModel.modelId,
      label: registeredModel.modelId,
      description: `Custom model: ${registeredModel.modelId}`,
      modelFamily: inferModelFamily(
        registeredModel.modelsDevName ?? '',
        registeredModel.modelId,
      ),
      sdkPackage: registeredModel.sdkPackage,
      inputCostPerMillionTokens: 0,
      outputCostPerMillionTokens: 0,
      contextWindowTokens: DEFAULT_CONTEXT_WINDOW_TOKENS,
      maxOutputTokens: DEFAULT_MAX_OUTPUT_TOKENS,
    };
  }

  isModelAdminAllowed(modelId: string): boolean {
    if (isAutoSelectModelId(modelId)) {
      return true;
    }

    const disabledModels = this.preferencesService.getDisabledModelIds();
    // Disabling a model disables every effort it can be pinned at.
    const { modelId: baseModelId } = parseAiModelVariantId(modelId);

    return (
      !disabledModels.includes(modelId) && !disabledModels.includes(baseModelId)
    );
  }

  // catalog membership, not registration: a provider key added later makes the stored id work
  validateModelAvailabilityOrThrow({
    modelId,
    aiDataPolicy,
  }: {
    modelId: string;
    aiDataPolicy: AiDataPolicy;
  }): void {
    if (!this.isModelAdminAllowed(modelId)) {
      throw new AiException(
        'The selected model has been disabled by the administrator.',
        AiExceptionCode.AGENT_EXECUTION_FAILED,
        {
          userFriendlyMessage: msg`The selected model has been disabled by the administrator.`,
        },
      );
    }

    if (isAutoSelectModelId(modelId)) {
      return;
    }

    if (!isDefined(this.getModelConfig(modelId))) {
      throw new AiException(
        this.buildModelNotFoundMessage(modelId),
        AiExceptionCode.AGENT_EXECUTION_FAILED,
      );
    }

    this.assertModelIsCompliantWithDataPolicy({ modelId, aiDataPolicy });
  }

  private assertModelIsCompliantWithDataPolicy({
    modelId,
    aiDataPolicy,
  }: {
    modelId: string;
    aiDataPolicy: AiDataPolicy;
  }): void {
    if (!this.isModelCompliantWithDataPolicy({ modelId, aiDataPolicy })) {
      throw new AiException(
        `Model ${modelId} does not meet the workspace data policy`,
        AiExceptionCode.MODEL_NOT_ALLOWED_BY_DATA_POLICY,
        {
          userFriendlyMessage: msg`The selected model is not allowed by this workspace's privacy settings.`,
        },
      );
    }
  }

  // a tier is always accepted here: it falls back to a model the workspace can use
  assertPremiumModelAllowedOrThrow({
    modelId,
    arePremiumModelsAllowed,
  }: {
    modelId: string;
    arePremiumModelsAllowed: boolean;
  }): void {
    if (
      arePremiumModelsAllowed ||
      isAutoSelectModelId(modelId) ||
      !this.isPremiumModel(modelId)
    ) {
      return;
    }

    throw new AiException(
      `Model ${modelId} is not included in a free trial without a credit card. Add a card or pick another model.`,
      AiExceptionCode.PREMIUM_MODEL_REQUIRES_PAYMENT_METHOD,
    );
  }

  getAdminFilteredModels(): RegisteredAiModel[] {
    return this.getAvailableModels().filter((model) =>
      this.isModelAdminAllowed(model.modelId),
    );
  }

  getAllModelsWithStatus(): Array<{
    modelConfig: AiModelConfig;
    isAvailable: boolean;
    isAdminEnabled: boolean;
    providerName?: string;
    name?: string;
  }> {
    this.ensureFresh();

    // Effort variants share the base model's management and deletion target.
    return Array.from(this.modelConfigCache.values())
      .filter((modelConfig) => !isDefined(modelConfig.effort))
      .map((modelConfig) => {
        const registered = this.modelRegistry.get(modelConfig.modelId);
        const cached = this.providerModelDefCache.get(modelConfig.modelId);

        return {
          modelConfig,
          isAvailable: !!registered,
          isAdminEnabled: this.isModelAdminAllowed(modelConfig.modelId),
          providerName: registered?.providerName ?? cached?.providerName,
          name: cached?.modelDef.name,
        };
      });
  }

  // evaluation models are cached apart, so the admin panel asks for them separately
  getAllEvaluationModelsWithStatus(): Array<{
    modelConfig: AiEvaluationModelConfig;
    isAvailable: boolean;
    isAdminEnabled: boolean;
  }> {
    this.ensureFresh();

    return Array.from(this.evaluationConfigCache.values()).map(
      (modelConfig) => ({
        modelConfig,
        isAvailable: isDefined(
          this.evaluationRegistry.get(modelConfig.modelId),
        ),
        isAdminEnabled: this.isModelAdminAllowed(modelConfig.modelId),
      }),
    );
  }

  async setModelAdminEnabled(modelId: string, enabled: boolean): Promise<void> {
    this.validateModelIsKnown(modelId);
    await this.preferencesService.setModelAdminEnabled(modelId, enabled);
  }

  async setModelsAdminEnabled(
    modelIds: string[],
    enabled: boolean,
  ): Promise<void> {
    modelIds.forEach((id) => this.validateModelIsKnown(id));
    await this.preferencesService.setModelsAdminEnabled(modelIds, enabled);
  }

  async setDefaultModel(tier: AiModelTier, modelId: string): Promise<void> {
    this.validateLanguageModelIsKnown(modelId);
    await this.preferencesService.setDefaultModel(tier, modelId);
  }

  private validateLanguageModelIsKnown(modelId: string): void {
    this.ensureFresh();

    if (
      !this.providerModelDefCache.has(modelId) &&
      !isDefined(this.resolveConfiguredVariant(modelId))
    ) {
      throw new AiException(
        `Cannot update model "${modelId}": not found in registry`,
        AiExceptionCode.AGENT_EXECUTION_FAILED,
      );
    }
  }

  // covers every model kind, unlike tier defaults which only language models serve
  private validateModelIsKnown(modelId: string): void {
    this.ensureFresh();

    if (this.evaluationConfigCache.has(modelId)) {
      return;
    }

    this.validateLanguageModelIsKnown(modelId);
  }

  getResolvedProvidersForAdmin(): AiProvidersConfig {
    return this.providerConfigService.getResolvedProviders();
  }

  getCatalogProviderNames(): Set<string> {
    return this.providerConfigService.getCatalogProviderNames();
  }

  resolveModelForAgent(
    agent: { modelId: string } | null,
    workspaceSettings: WorkspaceAiModelSettings,
  ): RegisteredAiModel {
    const aiModel = this.getEffectiveModelConfig(
      agent?.modelId ?? AUTO_SELECT_WORKSPACE_DEFAULT_MODEL_ID,
      workspaceSettings,
    );

    this.assertPremiumModelAllowedOrThrow({
      modelId: aiModel.modelId,
      arePremiumModelsAllowed: workspaceSettings.arePremiumModelsAllowed,
    });

    const registeredModel = this.getModel(aiModel.modelId);

    if (!registeredModel) {
      throw new AiException(
        `Model ${aiModel.modelId} not found in registry. Check that the corresponding AI provider is configured.`,
        AiExceptionCode.API_KEY_NOT_CONFIGURED,
      );
    }

    this.assertModelIsCompliantWithDataPolicy({
      modelId: registeredModel.modelId,
      aiDataPolicy: workspaceSettings.effectiveAiDataPolicy,
    });

    return registeredModel;
  }
}
