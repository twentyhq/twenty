import { type AiModelTier } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { aiChatUserSelectedModelTierState } from '@/ai-chat/states/aiChatUserSelectedModelTierState';
import { type AiChatModelPreselection } from '@/ai-chat/types/AiChatModelPreselection';
import { useWorkspaceAiModelTiers } from '@/ai/hooks/useWorkspaceAiModelTiers';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';

const TIER_BY_PRESELECTION: Record<AiChatModelPreselection, AiModelTier> = {
  FAST: 'fast',
  SMART: 'smart',
};

export const useApplyAiChatModelPreselection = () => {
  const setAiChatUserSelectedModelTier = useSetAtomState(
    aiChatUserSelectedModelTierState,
  );
  const { chatTier } = useWorkspaceAiModelTiers();

  const applyAiChatModelPreselection = (model?: AiChatModelPreselection) => {
    if (!isDefined(model)) {
      return;
    }

    const tier = TIER_BY_PRESELECTION[model];

    setAiChatUserSelectedModelTier(tier === chatTier ? null : tier);
  };

  return { applyAiChatModelPreselection };
};
