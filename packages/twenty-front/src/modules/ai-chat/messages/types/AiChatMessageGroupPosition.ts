import { type ExtendedUIMessage } from 'twenty-shared/ai';

export type AiChatMessageGroupPosition = {
  continuationGroup?: { messages: ExtendedUIMessage[]; isStreaming: boolean };
  isGroupedWithPrevious: boolean;
  isGroupedWithNext: boolean;
  isTimeSharedWithNext: boolean;
  isFirstOfDay: boolean;
  isFollowedByNewDay: boolean;
};
