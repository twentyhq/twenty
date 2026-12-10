import { isNonEmptyString } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

export const findWorkspaceMemberIdByEmailOrThrow = async ({
  coreApiClient,
  email,
}: {
  coreApiClient: Pick<CoreApiClient, 'query'>;
  email: string | null;
}): Promise<string | null> => {
  if (!isNonEmptyString(email)) {
    return null;
  }

  const { workspaceMembers } = await coreApiClient.query({
    workspaceMembers: {
      __args: {
        filter: {
          userEmail: { ilike: email.trim().replace(/[\\%_]/g, '\\$&') },
        },
        first: 1,
      },
      edges: { node: { id: true } },
    },
  });

  if (!isDefined(workspaceMembers)) {
    throw new Error('Workspace members query returned no connection');
  }

  return workspaceMembers.edges[0]?.node.id ?? null;
};
