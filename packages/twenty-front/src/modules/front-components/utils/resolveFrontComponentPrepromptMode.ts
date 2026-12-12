import { type AiChatPrepromptMode } from '@/ai-chat/types/AiChatPrepromptMode';

export const resolveFrontComponentPrepromptMode = ({
  requestedMode,
  isUserActive,
}: {
  requestedMode?: AiChatPrepromptMode;
  isUserActive: boolean;
}): AiChatPrepromptMode =>
  requestedMode === 'SEND' && isUserActive ? 'SEND' : 'PREFILL';
