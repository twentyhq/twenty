import { AgentChatThreadConversationType } from 'twenty-shared/ai';
import { type RecordGqlOperationFilter } from 'twenty-shared/types';
import { escapeForIlike, isNonEmptyArray } from 'twenty-shared/utils';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';

import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';
import { filterBySearchQuery } from '~/utils/filterBySearchQuery';

export const getAiChatThreadSearchFilter = ({
  searchTerm,
  workspaceMembers,
  currentWorkspaceMemberId,
}: {
  searchTerm: string;
  workspaceMembers: readonly Pick<
    PartialWorkspaceMember,
    'id' | 'name' | 'userEmail'
  >[];
  currentWorkspaceMemberId: string | undefined;
}): RecordGqlOperationFilter => {
  const titleFilter = {
    title: { ilike: `%${escapeForIlike(searchTerm)}%` },
  };

  const matchingWorkspaceMemberIds = filterBySearchQuery({
    items: workspaceMembers.filter(({ id }) => id !== currentWorkspaceMemberId),
    searchQuery: searchTerm,
    getSearchableValues: (workspaceMember) => [
      getWorkspaceMemberNameOrEmail(workspaceMember),
    ],
  }).map(({ id }) => id);
  const standardConversationFilter = {
    and: [
      {
        not: {
          conversationType: {
            eq: AgentChatThreadConversationType.DIRECT_MESSAGE,
          },
        },
      },
      titleFilter,
    ],
  };

  if (!isNonEmptyArray(matchingWorkspaceMemberIds)) {
    return standardConversationFilter;
  }

  return {
    or: [
      standardConversationFilter,
      {
        and: [
          {
            conversationType: {
              eq: AgentChatThreadConversationType.DIRECT_MESSAGE,
            },
          },
          {
            or: [
              {
                directMessageFirstWorkspaceMemberId: {
                  in: matchingWorkspaceMemberIds,
                },
              },
              {
                directMessageSecondWorkspaceMemberId: {
                  in: matchingWorkspaceMemberIds,
                },
              },
            ],
          },
        ],
      },
    ],
  };
};
