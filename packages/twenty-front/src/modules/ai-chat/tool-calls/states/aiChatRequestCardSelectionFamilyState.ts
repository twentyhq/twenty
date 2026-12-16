import { type AiChatToolCallRequestSelection } from '@/ai-chat/tool-calls/types/AiChatToolCallRequestSelection';
import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const aiChatRequestCardSelectionFamilyState = createAtomFamilyState<
  AiChatToolCallRequestSelection,
  { threadId: string }
>({
  key: 'aiChatRequestCardSelectionFamilyState',
  defaultValue: { toolCallId: null, isAnsweredWhenPicked: false },
});
