import { randomUUID } from 'node:crypto';

import { isNonEmptyArray } from '@sniptt/guards';
import {
  type DatabaseEventBatchPayload,
  listConnections,
  type ObjectRecordUpdateEvent,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_CONNECTION_PROVIDER_NAME } from 'src/constants/allo-connection-provider-name.constant';
import {
  buildAlloCompany,
  type PushableCompanyRecord,
} from 'src/logic-functions/utils/build-allo-company.util';
import { enqueueAlloPushCompaniesJobsOrThrow } from 'src/logic-functions/utils/enqueue-allo-push-companies-jobs-or-throw.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

export const alloPushCompaniesHandler = async (
  batch: Pick<
    DatabaseEventBatchPayload<{
      properties: Pick<
        ObjectRecordUpdateEvent<PushableCompanyRecord>['properties'],
        'after'
      >;
    }>,
    'events'
  >,
): Promise<{ scheduledCompanyCount: number }> => {
  const companyIds = [
    ...new Set(
      batch.events
        .map((event) => event.properties.after)
        .filter((company) => isDefined(buildAlloCompany(company)))
        .map(({ id }) => id),
    ),
  ];

  if (!isNonEmptyArray(companyIds)) {
    return { scheduledCompanyCount: 0 };
  }

  const connections = await listConnections({
    providerName: ALLO_CONNECTION_PROVIDER_NAME,
  }).catch((error: unknown) => {
    throw new RetryableLogicFunctionError(
      `[allo] Could not list the Allo connections: ${toErrorMessage(error)}`,
    );
  });

  for (const { id } of connections) {
    await enqueueAlloPushCompaniesJobsOrThrow({
      chainId: randomUUID(),
      connectedAccountId: id,
      companyIds,
      attempt: 1,
    });
  }

  return { scheduledCompanyCount: companyIds.length };
};
