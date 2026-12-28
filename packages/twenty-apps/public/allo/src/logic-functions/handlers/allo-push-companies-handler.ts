import { randomUUID } from 'node:crypto';

import { isNonEmptyArray } from '@sniptt/guards';
import {
  type DatabaseEventBatchPayload,
  type ObjectRecordUpdateEvent,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import {
  buildAlloCompany,
  type PushableCompanyRecord,
} from 'src/logic-functions/utils/build-allo-company.util';
import { enqueueAlloPushCompaniesJobsOrThrow } from 'src/logic-functions/utils/enqueue-allo-push-companies-jobs-or-throw.util';
import { listOneAlloConnectionPerTeamOrThrow } from 'src/logic-functions/utils/list-one-allo-connection-per-team-or-throw.util';
import { resolveAlloSettings } from 'src/utils/resolve-allo-settings.util';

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
  if (!resolveAlloSettings(process.env).isContactSyncEnabled) {
    return { scheduledCompanyCount: 0 };
  }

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

  const connections = await listOneAlloConnectionPerTeamOrThrow();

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
