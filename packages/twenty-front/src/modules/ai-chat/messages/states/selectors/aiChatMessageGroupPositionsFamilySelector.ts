import { isNonEmptyArray } from 'twenty-shared/utils';

import { AGENT_MESSAGE_ROLE } from '@/ai-chat/messages/constants/AgentMessageRole';
import { aiChatLastReplyMessageIdFamilySelector } from '@/ai-chat/messages/states/selectors/aiChatLastReplyMessageIdFamilySelector';
import { aiChatThreadIsStreamingFamilySelector } from '@/ai-chat/states/selectors/aiChatThreadIsStreamingFamilySelector';
import { aiChatFirstUnreadMessageIdFamilySelector } from '@/ai-chat/messages/states/selectors/aiChatFirstUnreadMessageIdFamilySelector';
import { type AiChatMessageGroupPosition } from '@/ai-chat/messages/types/AiChatMessageGroupPosition';
import { areAiChatMessagesGrouped } from '@/ai-chat/messages/utils/areAiChatMessagesGrouped';
import { getChatMessageDayKey } from '@/chat/utils/getChatMessageDayKey';
import { getIsFirstChatMessageOfDayByIndex } from '@/chat/utils/getIsFirstChatMessageOfDayByIndex';
import { isAiChatMessageTimeSharedWithNext } from '@/ai-chat/messages/utils/isAiChatMessageTimeSharedWithNext';
import { isHiddenAiChatMessage } from '@/ai-chat/messages/utils/isHiddenAiChatMessage';
import { aiChatThreadDisplayedMessagesFamilyState } from '@/ai-chat/states/display/aiChatThreadDisplayedMessagesFamilyState';
import { workspaceMemberFormatPreferencesState } from '@/localization/states/workspaceMemberFormatPreferencesState';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

export const aiChatMessageGroupPositionsFamilySelector =
  createAtomFamilySelector<Map<string, AiChatMessageGroupPosition>, string>({
    key: 'aiChatMessageGroupPositionsFamilySelector',
    get:
      (threadId) =>
      ({ get }) => {
        const messages = get(aiChatThreadDisplayedMessagesFamilyState, {
          threadId,
        }).filter((message) => !isHiddenAiChatMessage(message));
        const firstUnreadMessageId = get(
          aiChatFirstUnreadMessageIdFamilySelector,
          threadId,
        );
        const { timeZone } = get(workspaceMemberFormatPreferencesState);
        const dayKeys = messages.map((message) =>
          getChatMessageDayKey({
            createdAt: message.metadata?.createdAt,
            timeZone,
          }),
        );
        const isFirstOfDayByIndex = getIsFirstChatMessageOfDayByIndex(dayKeys);
        const isGroupedWithPreviousByIndex = messages.map(
          (message, index) =>
            index > 0 &&
            !isFirstOfDayByIndex[index] &&
            message.id !== firstUnreadMessageId &&
            areAiChatMessagesGrouped({
              previousMessage: messages[index - 1],
              message,
            }),
        );

        return new Map(
          messages.map((message, index) => {
            const isGroupedWithNext =
              isGroupedWithPreviousByIndex[index + 1] ?? false;

            const isReplyHead =
              message.role === AGENT_MESSAGE_ROLE.ASSISTANT &&
              !isGroupedWithPreviousByIndex[index];
            const nextGroupStartIndex = isReplyHead
              ? isGroupedWithPreviousByIndex.indexOf(false, index + 1)
              : -1;
            const continuationMessages = isReplyHead
              ? messages.slice(
                  index + 1,
                  nextGroupStartIndex === -1 ? undefined : nextGroupStartIndex,
                )
              : [];
            const continuationGroup = isNonEmptyArray(continuationMessages)
              ? {
                  messages: continuationMessages,
                  isStreaming:
                    continuationMessages.at(-1)?.id ===
                      get(aiChatLastReplyMessageIdFamilySelector, threadId) &&
                    get(aiChatThreadIsStreamingFamilySelector, { threadId }),
                }
              : undefined;

            return [
              message.id,
              {
                continuationGroup,
                isGroupedWithPrevious: isGroupedWithPreviousByIndex[index],
                isFirstOfDay: isFirstOfDayByIndex[index],
                isFollowedByNewDay: isFirstOfDayByIndex[index + 1] ?? false,
                isGroupedWithNext,
                isTimeSharedWithNext:
                  isGroupedWithNext &&
                  isAiChatMessageTimeSharedWithNext({
                    message,
                    nextMessage: messages[index + 1],
                  }),
              },
            ];
          }),
        );
      },
  });
