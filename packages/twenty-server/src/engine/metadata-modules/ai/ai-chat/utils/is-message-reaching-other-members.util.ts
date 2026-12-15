import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type AgentChatMemberMessageSendArguments } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-member-message-send-arguments.type';

export const isMessageReachingOtherMembers = ({
  target,
  addressing,
}: Pick<
  AgentChatMemberMessageSendArguments,
  'target' | 'addressing'
>): boolean =>
  isDefined(target.channelId) ||
  isNonEmptyArray(addressing.mentionedWorkspaceMemberIds) ||
  isNonEmptyArray(addressing.initialRecipientWorkspaceMemberIds);
