import { isNonEmptyString } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { TEAMS_PERSONAL_CONVERSATION_TYPE } from 'src/features/chat/logic-functions/constants/teams-personal-conversation-type';
import { TEAMS_USER_LINK_SOURCE } from 'src/features/chat/logic-functions/constants/teams-user-link-source';
import { createTeamsUserLink } from 'src/features/chat/logic-functions/data/create-teams-user-link';
import { findTeamsUserLinkWorkspaceMemberId } from 'src/features/chat/logic-functions/data/find-teams-user-link-workspace-member-id';
import { findWorkspaceMemberIdByEmail } from 'src/features/chat/logic-functions/data/find-workspace-member-id-by-email';
import { fetchCurrentWorkspaceIdOrThrow } from 'src/features/chat/logic-functions/utils/fetch-current-workspace-id-or-throw';
import { getTeamsConversationMember } from 'src/features/chat/logic-functions/utils/get-teams-conversation-member';
import { isTeamsTenantHeldByWorkspace } from 'src/features/chat/logic-functions/utils/is-teams-tenant-held-by-workspace';
import { normalizeTeamsServiceUrl } from 'src/features/chat/logic-functions/utils/normalize-teams-service-url';

const findLinkedWorkspaceMemberId = async ({
  client,
  teamsTenantId,
  teamsUserAadObjectId,
}: {
  client: Pick<CoreApiClient, 'query'>;
  teamsTenantId: string;
  teamsUserAadObjectId: string | undefined;
}): Promise<string | undefined> =>
  isNonEmptyString(teamsUserAadObjectId)
    ? await findTeamsUserLinkWorkspaceMemberId({
        client,
        teamsTenantId,
        teamsUserAadObjectId,
      })
    : undefined;

// An external sender in a shared channel arrives under the host tenant; they
// can only be trusted when their home tenant is connected to this workspace too
const isSenderTenantTrusted = async ({
  senderTenantId,
  teamsTenantId,
}: {
  senderTenantId: string;
  teamsTenantId: string;
}): Promise<boolean> =>
  senderTenantId === teamsTenantId ||
  (await isTeamsTenantHeldByWorkspace({
    tenantId: senderTenantId,
    workspaceId: await fetchCurrentWorkspaceIdOrThrow(),
  }));

export const resolveTeamsSenderWorkspaceMemberId = async ({
  client,
  serviceUrl,
  conversationId,
  conversationType,
  teamsUserId,
  teamsUserAadObjectId,
  teamsTenantId,
  accessToken,
}: {
  client: Pick<CoreApiClient, 'query' | 'mutation'>;
  serviceUrl: string;
  conversationId: string;
  conversationType: string;
  teamsUserId: string;
  teamsUserAadObjectId: string | undefined;
  teamsTenantId: string;
  accessToken: string;
}): Promise<string | undefined> => {
  const linkedWorkspaceMemberId = await findLinkedWorkspaceMemberId({
    client,
    teamsTenantId,
    teamsUserAadObjectId,
  });

  if (isDefined(linkedWorkspaceMemberId)) {
    return linkedWorkspaceMemberId;
  }

  const member = await getTeamsConversationMember({
    serviceUrl,
    conversationId,
    memberId: teamsUserId,
    accessToken,
  });

  const senderTenantId = member.tenantId;

  if (
    !isNonEmptyString(senderTenantId) ||
    !(await isSenderTenantTrusted({ senderTenantId, teamsTenantId }))
  ) {
    return undefined;
  }

  if (senderTenantId !== teamsTenantId) {
    const externalLinkedWorkspaceMemberId = await findLinkedWorkspaceMemberId({
      client,
      teamsTenantId: senderTenantId,
      teamsUserAadObjectId,
    });

    if (isDefined(externalLinkedWorkspaceMemberId)) {
      return externalLinkedWorkspaceMemberId;
    }
  }

  const email = [member.email, member.userPrincipalName].find(isNonEmptyString);

  if (!isDefined(email)) {
    return undefined;
  }

  const workspaceMemberId = await findWorkspaceMemberIdByEmail({
    client,
    email,
  });

  if (isDefined(workspaceMemberId) && isNonEmptyString(teamsUserAadObjectId)) {
    await createTeamsUserLink({
      client,
      name: member.name,
      email,
      teamsTenantId: senderTenantId,
      teamsUserAadObjectId,
      workspaceMemberId,
      source: TEAMS_USER_LINK_SOURCE.AUTO,
      ...(conversationType === TEAMS_PERSONAL_CONVERSATION_TYPE
        ? {
            personalServiceUrl: normalizeTeamsServiceUrl(serviceUrl),
            personalConversationId: conversationId,
          }
        : {}),
    }).catch((error: unknown) =>
      console.warn(
        `[teams] could not save the user link for ${teamsUserAadObjectId}`,
        error,
      ),
    );
  }

  return workspaceMemberId;
};
