import { type ExtendedUIMessagePart } from 'twenty-shared/ai';
import { getAiChatMessageDisplayParts } from '@/ai-chat/messages/utils/getAiChatMessageDisplayParts';
import { useFrontComponentIdByToolName } from '@/ai-chat/tool-calls/hooks/useFrontComponentIdByToolName';

export const useSplitAiChatMessageParts = () => {
  const frontComponentIdByToolName = useFrontComponentIdByToolName();

  return (messageParts: ExtendedUIMessagePart[]) =>
    getAiChatMessageDisplayParts({
      messageParts,
      frontComponentIdByToolName,
    });
};
