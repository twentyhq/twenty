import { type AiChatPendingRecordApproval } from '@/ai-chat/tool-calls/types/AiChatPendingRecordApproval';
import { type AiChatRequestCard } from '@/ai-chat/tool-calls/types/AiChatRequestCard';

export type AiChatPendingRequestNavigation = {
  isReviewingRecordApprovals: boolean;
  recordApprovals: AiChatPendingRecordApproval[];
  requestCards: AiChatRequestCard[];
  currentIndex: number;
  cardCount: number;
  selectCard: (index: number) => void;
  isAnsweringRecordApprovals: boolean;
  isLastRequestOfQueuedBatch: boolean;
};
