import { type ExtendedUIMessagePart } from 'twenty-shared/ai';
import { getAiChatMessageDisplayParts } from '@/ai-chat/messages/utils/getAiChatMessageDisplayParts';
import { useFrontComponentIdByToolName } from '@/ai-chat/tool-calls/hooks/useFrontComponentIdByToolName';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const useSplitAiChatMessageParts = () => {
  const frontComponentIdByToolName = useFrontComponentIdByToolName();
  const isFrontComponentPreviewEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_COMPONENT_BUILDER_ENABLED,
  );

  return (messageParts: ExtendedUIMessagePart[]) =>
    getAiChatMessageDisplayParts({
      messageParts,
      frontComponentIdByToolName,
      isFrontComponentPreviewEnabled,
    });
};
