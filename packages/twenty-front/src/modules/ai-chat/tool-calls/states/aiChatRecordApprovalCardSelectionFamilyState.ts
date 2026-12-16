import { type AiChatRecordApprovalCardSelection } from '@/ai-chat/tool-calls/types/AiChatRecordApprovalCardSelection';
import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const aiChatRecordApprovalCardSelectionFamilyState =
  createAtomFamilyState<
    AiChatRecordApprovalCardSelection,
    { threadId: string }
  >({
    key: 'aiChatRecordApprovalCardSelectionFamilyState',
    defaultValue: { index: 0, pendingToolCallIdsWhenPicked: [] },
  });
