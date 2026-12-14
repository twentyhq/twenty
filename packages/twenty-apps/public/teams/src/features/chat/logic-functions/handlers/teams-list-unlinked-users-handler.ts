import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';

import { listLinkedTeamsUserAadObjectIdsOrThrow } from 'src/features/chat/logic-functions/data/list-linked-teams-user-aad-object-ids';
import {
  type GraphUser,
  type LinkableGraphUser,
} from 'src/features/chat/logic-functions/types/graph-user.type';
import { type TeamsUnlinkedUsersResult } from 'src/features/chat/logic-functions/types/teams-user-search-option.type';
import { collectGraphUsers } from 'src/features/chat/logic-functions/utils/collect-graph-users';
import { currentUserHasRolesPermission } from 'src/features/chat/logic-functions/utils/current-user-has-roles-permission';
import { getTeamsWorkspaceGraphAccess } from 'src/features/chat/logic-functions/utils/get-teams-workspace-graph-access';
import { isLinkableGraphUser } from 'src/features/chat/logic-functions/utils/is-linkable-graph-user';
import { readTeamsDirectoryMatchRunOutcome } from 'src/features/chat/logic-functions/utils/read-teams-directory-match-run-outcome';
import { toTeamsGraphUsersErrorMessage } from 'src/features/chat/logic-functions/utils/to-teams-graph-users-error-message';
import { toTeamsUserSearchOption } from 'src/features/chat/logic-functions/utils/to-teams-user-search-option';
import { type GraphCollectionPage } from 'src/features/transcripts/logic-functions/types/graph-collection-page.type';
import { fetchGraphJson } from 'src/features/transcripts/logic-functions/utils/fetch-graph-json';

const MAX_UNLINKED_RESULTS = 20;
const MAX_UNLINKED_USERS_GRAPH_PAGES = 5;
const UNLINKED_USERS_GRAPH_URL =
  'users?$select=id,displayName,mail,userPrincipalName&$top=200';

const collectUnlinkedGraphUsers = async ({
  accessToken,
  teamsTenantId,
}: {
  accessToken: string;
  teamsTenantId: string;
}): Promise<{ users: LinkableGraphUser[]; isTruncated: boolean }> => {
  const [linkedAadObjectIds, firstPage] = await Promise.all([
    listLinkedTeamsUserAadObjectIdsOrThrow({
      client: new CoreApiClient({ runAs: 'application' }),
      teamsTenantId,
    }),
    fetchGraphJson<GraphCollectionPage<GraphUser>>({
      accessToken,
      url: UNLINKED_USERS_GRAPH_URL,
    }),
  ]);

  const firstPageUsersById = new Map(
    (firstPage.value ?? [])
      .filter(isLinkableGraphUser)
      .filter((user) => !linkedAadObjectIds.has(user.id))
      .map((user) => [user.id, user]),
  );
  const firstPageUsers = [...firstPageUsersById.values()];
  const nextUrl = firstPage['@odata.nextLink'];

  if (
    firstPageUsers.length >= MAX_UNLINKED_RESULTS ||
    !isNonEmptyString(nextUrl)
  ) {
    return {
      users: firstPageUsers.slice(0, MAX_UNLINKED_RESULTS),
      isTruncated:
        firstPageUsers.length > MAX_UNLINKED_RESULTS ||
        isNonEmptyString(nextUrl),
    };
  }

  const remainingPages = await collectGraphUsers({
    accessToken,
    url: nextUrl,
    shouldCollectUser: (user) =>
      !linkedAadObjectIds.has(user.id) && !firstPageUsersById.has(user.id),
    maxUsers: MAX_UNLINKED_RESULTS - firstPageUsers.length,
    maxPages: MAX_UNLINKED_USERS_GRAPH_PAGES - 1,
  });

  return {
    users: [...firstPageUsers, ...remainingPages.users],
    isTruncated: remainingPages.isTruncated,
  };
};

export const teamsListUnlinkedUsersHandler =
  async (): Promise<TeamsUnlinkedUsersResult> => {
    const [hasRolesPermission, graphAccess, lastMatchRunOutcome] =
      await Promise.all([
        currentUserHasRolesPermission(),
        getTeamsWorkspaceGraphAccess(),
        readTeamsDirectoryMatchRunOutcome(),
      ]);

    if (!hasRolesPermission) {
      return {
        success: false,
        message: 'Not allowed',
        error:
          'Only members with the roles permission can list unlinked Teams users.',
      };
    }

    if (!graphAccess.success) {
      return {
        success: false,
        message: 'Microsoft Teams is not connected',
        error: graphAccess.error,
      };
    }

    try {
      const { users, isTruncated } = await collectUnlinkedGraphUsers({
        accessToken: graphAccess.accessToken,
        teamsTenantId: graphAccess.tenantId,
      });

      return {
        success: true,
        teamsUsers: users.map(toTeamsUserSearchOption),
        hasMore: isTruncated,
        hasAutoMatchFailed: lastMatchRunOutcome?.isSuccessful === false,
      };
    } catch (error) {
      return {
        success: false,
        message: 'Could not list unlinked Teams users',
        error: toTeamsGraphUsersErrorMessage(error),
      };
    }
  };
