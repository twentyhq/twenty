import { type AiDataPolicy, type AiModelTier } from 'twenty-shared/ai';

export type WorkspaceAiModelSettings = {
  effectiveAiDataPolicy: AiDataPolicy;
  arePremiumModelsAllowed: boolean;
  isAutoModelSelectionEnabled: boolean;
  aiModelIdByTier: Partial<Record<AiModelTier, string>>;
  aiChatModelTier: AiModelTier;
  aiAgentModelTier: AiModelTier;
};
