import { isNonEmptyString } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';

const isSupportedTimeZone = (timeZone: string): boolean => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });

    return true;
  } catch {
    return false;
  }
};

export const findWorkspaceMemberTimeZone = async ({
  client,
  workspaceMemberId,
}: {
  client: Pick<CoreApiClient, 'query'>;
  workspaceMemberId: string;
}): Promise<string | undefined> => {
  const queryResult = await client.query({
    workspaceMembers: {
      __args: {
        filter: { id: { eq: workspaceMemberId } },
        first: 1,
      },
      edges: { node: { id: true, timeZone: true } },
    },
  });

  const timeZone = queryResult.workspaceMembers?.edges?.[0]?.node?.timeZone;

  if (
    !isNonEmptyString(timeZone) ||
    timeZone === 'system' ||
    !isSupportedTimeZone(timeZone)
  ) {
    return undefined;
  }

  return timeZone;
};
