import { type InboxMessageReactionSummary } from 'twenty-shared/ai';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

export const setAiChatMessageReaction = ({
  reactions,
  emoji,
  workspaceMemberId,
  isReacted,
}: {
  reactions: InboxMessageReactionSummary[];
  emoji: string;
  workspaceMemberId: string;
  isReacted: boolean;
}): InboxMessageReactionSummary[] => {
  const existingReaction = reactions.find(
    (reaction) => reaction.emoji === emoji,
  );

  if (!isDefined(existingReaction)) {
    return isReacted
      ? [
          ...reactions,
          {
            emoji,
            workspaceMemberIds: [workspaceMemberId],
            agentIds: [],
            hasAssistantReacted: false,
          },
        ]
      : reactions;
  }

  if (
    existingReaction.workspaceMemberIds.includes(workspaceMemberId) ===
    isReacted
  ) {
    return reactions;
  }

  return reactions
    .map((reaction) =>
      reaction.emoji !== emoji
        ? reaction
        : {
            ...reaction,
            workspaceMemberIds: isReacted
              ? [...reaction.workspaceMemberIds, workspaceMemberId]
              : reaction.workspaceMemberIds.filter(
                  (id) => id !== workspaceMemberId,
                ),
          },
    )
    .filter(
      (reaction) =>
        isNonEmptyArray(reaction.workspaceMemberIds) ||
        isNonEmptyArray(reaction.agentIds) ||
        reaction.hasAssistantReacted,
    );
};
