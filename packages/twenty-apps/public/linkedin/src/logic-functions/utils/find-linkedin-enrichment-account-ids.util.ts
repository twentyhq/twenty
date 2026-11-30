import { isNonEmptyString } from '@sniptt/guards';
import { type AppConnection, listConnections } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_PROVIDER_NAME } from 'src/constants/linkedin-provider-name.constant';
import { type LinkedinEnrichmentAccountScope } from 'src/logic-functions/types/linkedin-enrichment-account-scope.type';
import { compareLinkedinConnections } from 'src/logic-functions/utils/compare-linkedin-connections.util';
import { findOwnLinkedinConnections } from 'src/logic-functions/utils/find-own-linkedin-connections.util';
import { getLinkedinSettings } from 'src/logic-functions/utils/get-linkedin-settings.util';

const listScopedLinkedinConnections = async (
  accountScope: LinkedinEnrichmentAccountScope,
): Promise<AppConnection[]> => {
  if (accountScope.kind === 'MEMBER') {
    const { connections } = await findOwnLinkedinConnections({
      context: { userWorkspaceId: accountScope.userWorkspaceId },
    });

    return connections;
  }

  return (await listConnections({ providerName: LINKEDIN_PROVIDER_NAME })).sort(
    compareLinkedinConnections,
  );
};

export const findLinkedinEnrichmentAccountIds = async (
  accountScope: LinkedinEnrichmentAccountScope,
): Promise<string[]> => {
  const unipileAccountIds: string[] = [];

  for (const connection of await listScopedLinkedinConnections(accountScope)) {
    if (
      isDefined(connection.authFailedAt) ||
      !isNonEmptyString(connection.externalAccountId)
    ) {
      continue;
    }

    const { isPersonEnrichmentEnabled } = await getLinkedinSettings(
      connection.id,
    );

    if (isPersonEnrichmentEnabled) {
      unipileAccountIds.push(connection.externalAccountId);
    }
  }

  return unipileAccountIds;
};
