import { isNonEmptyString } from '@sniptt/guards';
import {
  kv,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { findOwnLinkedinConnections } from 'src/logic-functions/utils/find-own-linkedin-connections.util';
import { getLinkedinConnectionKvKey } from 'src/logic-functions/utils/get-linkedin-connection-kv-key.util';
import { listUnipileSalesLists } from 'src/unipile/utils/list-unipile-sales-lists.util';

// The workflow editor reruns the options on every input change
const LINKEDIN_SALES_LIST_OPTIONS_CACHE_MILLISECONDS = 5 * 60 * 1000;

type LinkedinSalesListOption = { value: string; label: string };

type CachedLinkedinSalesListOptions = {
  fetchedAtMs: number;
  options: LinkedinSalesListOption[];
};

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

  const cacheKey = getLinkedinConnectionKvKey({
    kind: `sales-${kind}-list-options`,
    connectedAccountId: connection.id,
  });
  const cached = await kv.get<CachedLinkedinSalesListOptions>(cacheKey);

  if (
    isDefined(cached) &&
    cached.fetchedAtMs >
      Date.now() - LINKEDIN_SALES_LIST_OPTIONS_CACHE_MILLISECONDS
  ) {
    return cached.options;
  }

  const lists = await listUnipileSalesLists({
    accountId: unipileAccountId,
    kind,
    deadlineAtMs,
  });
  const options = lists.map(({ id, name }) => ({ value: id, label: name }));

  await kv.set(cacheKey, { fetchedAtMs: Date.now(), options });

  return options;
};
