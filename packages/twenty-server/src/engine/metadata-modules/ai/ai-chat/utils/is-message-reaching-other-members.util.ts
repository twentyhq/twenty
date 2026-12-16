import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type InboxMemberMessageSendArguments } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-member-message-send-arguments.type';

export const isMessageReachingOtherMembers = ({
  target,
  addressing,
}: Pick<InboxMemberMessageSendArguments, 'target' | 'addressing'>): boolean =>
  isDefined(target.channelId) ||
  isNonEmptyArray(addressing.mentionedWorkspaceMemberIds) ||
  isNonEmptyArray(addressing.initialRecipientWorkspaceMemberIds);
