import { AgentChatThreadConversationType } from 'twenty-shared/ai';
import { type RecordGqlOperationFilter } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { AgentChatInboxAction } from '~/generated-metadata/graphql';

const NOT_DIRECT_MESSAGE_FILTER: RecordGqlOperationFilter = {
  conversationType: { neq: AgentChatThreadConversationType.DIRECT_MESSAGE },
};

export const getAiChatThreadSelectAllActionFilter = ({
  action,
  currentWorkspaceMemberId,
}: {
  action: AgentChatInboxAction | 'assign';
  currentWorkspaceMemberId: string | undefined;
}): RecordGqlOperationFilter => {
  if (action === AgentChatInboxAction.SUBSCRIBE) {
    return NOT_DIRECT_MESSAGE_FILTER;
  }

  if (action !== AgentChatInboxAction.UNSUBSCRIBE) {
    return {};
  }

  if (!isDefined(currentWorkspaceMemberId)) {
    return { ...NOT_DIRECT_MESSAGE_FILTER, assigneeId: { is: 'NULL' } };
  }

  return {
    ...NOT_DIRECT_MESSAGE_FILTER,
    or: [
      { assigneeId: { is: 'NULL' } },
      { assigneeId: { neq: currentWorkspaceMemberId } },
    ],
  };
};
