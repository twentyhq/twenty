import { isNonEmptyString } from '@sniptt/guards';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { findOwnLinkedinConnections } from 'src/logic-functions/utils/find-own-linkedin-connections.util';
import { getCachedLinkedinOptions } from 'src/logic-functions/utils/get-cached-linkedin-options.util';
import { getLinkedinConnectionKvKey } from 'src/logic-functions/utils/get-linkedin-connection-kv-key.util';
import { listUnipileSalesLists } from 'src/unipile/utils/list-unipile-sales-lists.util';

type LinkedinSalesListOption = { value: string; label: string };

export const listLinkedinSalesListOptions = async ({
  connectedAccountId,
  context,
  kind,
  deadlineAtMs,
}: {
  connectedAccountId: unknown;
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>;
  kind: 'lead' | 'account';
  deadlineAtMs: number;
}): Promise<LinkedinSalesListOption[]> => {
  const { connections } = await findOwnLinkedinConnections({ context });
  const connection = connections.find(({ id }) => id === connectedAccountId);
  const unipileAccountId = connection?.externalAccountId;

  if (!isDefined(connection) || !isNonEmptyString(unipileAccountId)) {
    return [];
  }

  return getCachedLinkedinOptions({
    cacheKey: getLinkedinConnectionKvKey({
      kind: `sales-${kind}-list-options`,
      connectedAccountId: connection.id,
    }),
    fetchOptions: async () => {
      const lists = await listUnipileSalesLists({
        accountId: unipileAccountId,
        kind,
        deadlineAtMs,
      });

      return lists.map(({ id, name }) => ({ value: id, label: name }));
    },
  });
};
