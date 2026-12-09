import { isNonEmptyString } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';

export const findWorkspaceMemberIdByEmail = async ({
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

  return workspaceMembers?.edges?.[0]?.node?.id ?? null;
};
