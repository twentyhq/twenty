import { type AiChatFormContextRegistration } from '@/ai-chat/types/AiChatFormContextRegistration';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const aiChatFormContextRegistrationsState = createAtomState<
  Record<string, AiChatFormContextRegistration>
>({
  key: 'ai-chat/aiChatFormContextRegistrationsState',
  defaultValue: {},
});
