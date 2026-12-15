import { isNonEmptyString } from '@sniptt/guards';
import {
  type ExtendedUIMessage,
  isSilentAgentChatMessageParts,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { AGENT_MESSAGE_ROLE } from '@/ai-chat/messages/constants/AgentMessageRole';
import { isHiddenReasoningPart } from '@/ai-chat/thinking-steps/utils/isHiddenReasoningPart';

const isEmptyFinishedReply = ({
  metadata,
  parts,
}: Pick<ExtendedUIMessage, 'metadata' | 'parts'>): boolean =>
  isDefined(metadata?.finishedAt) &&
  parts.every(
    (part) =>
      part.type === 'step-start' ||
      part.type === 'data-thread-title' ||
      isHiddenReasoningPart(part) ||
      (part.type === 'text' && !isNonEmptyString(part.text.trim())),
  );

export const isSilentAiChatMessage = (message: ExtendedUIMessage): boolean =>
  message.role === AGENT_MESSAGE_ROLE.ASSISTANT &&
  (isSilentAgentChatMessageParts(message.parts) ||
    isEmptyFinishedReply(message));
