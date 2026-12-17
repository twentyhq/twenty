import {
  type ApplicationFreeUsage,
  isApplicationFreeUsage,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';

// The manifest reaches the server as untrusted jsonb, so malformed entries are skipped rather than trusted
export const findAppFreeUsage = ({
  freeUsageEntries,
  operationType,
  planKey,
}: {
  freeUsageEntries: unknown;
  operationType: UsageOperationType;
  planKey: string | null;
}): ApplicationFreeUsage | undefined =>
  (Array.isArray(freeUsageEntries) ? freeUsageEntries : [])
    .filter(isApplicationFreeUsage)
    .find(
      ({ operationTypes, planKeys }) =>
        (!isDefined(operationTypes) ||
          operationTypes.some(
            (freeOperationType) => freeOperationType === operationType,
          )) &&
        (!isDefined(planKeys) ||
          (isDefined(planKey) && planKeys.includes(planKey))),
    );
