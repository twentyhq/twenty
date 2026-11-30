import { isNonEmptyString } from '@sniptt/guards';
import { listConnections } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_PROVIDER_NAME } from 'src/constants/linkedin-provider-name.constant';
import { getLinkedinSettings } from 'src/logic-functions/utils/get-linkedin-settings.util';

// A member's request only uses their own LinkedIn accounts; workflows have no member and use any
export const findLinkedinEnrichmentAccountIds = async ({
  userWorkspaceId,
}: {
  userWorkspaceId: string | null;
}): Promise<string[]> => {
  const connections = (
    await listConnections({ providerName: LINKEDIN_PROVIDER_NAME })
  )
    .filter(
      (connection) =>
        !isDefined(userWorkspaceId) ||
        connection.userWorkspaceId === userWorkspaceId,
    )
    .sort(
      (first, second) =>
        first.name.localeCompare(second.name) ||
        first.id.localeCompare(second.id),
    );

  const unipileAccountIds: string[] = [];

  for (const connection of connections) {
    const { isPersonEnrichmentEnabled } = await getLinkedinSettings(
      connection.id,
    );

    if (
      isPersonEnrichmentEnabled &&
      isNonEmptyString(connection.externalAccountId)
    ) {
      unipileAccountIds.push(connection.externalAccountId);
    }
  }

  return unipileAccountIds;
};
