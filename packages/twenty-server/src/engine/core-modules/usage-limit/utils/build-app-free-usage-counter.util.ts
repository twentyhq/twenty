import { isNonEmptyString } from '@sniptt/guards';
import { type ApplicationFreeUsage } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { PERIOD_UNIT_BY_APPLICATION_FREE_USAGE_PERIOD } from 'src/engine/core-modules/usage-limit/constants/period-unit-by-application-free-usage-period.constant';
import { type AppFreeUsageQuotaCounter } from 'src/engine/core-modules/usage-limit/types/app-free-usage-quota-counter.type';
import { type UsagePeriod } from 'src/engine/core-modules/usage-limit/types/usage-period.type';
import { buildQuotaCounterKey } from 'src/engine/core-modules/usage-limit/utils/build-quota-counter-key.util';
import { UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';
import { UsageResourceType } from 'src/engine/core-modules/usage/enums/usage-resource-type.enum';
import { UsageUnit } from 'src/engine/core-modules/usage/enums/usage-unit.enum';

type AppFreeUsageSpender = Pick<
  AppFreeUsageQuotaCounter,
  'spenderType' | 'spenderId' | 'applicationId'
>;

const buildAppFreeUsageSpender = ({
  freeUsage,
  applicationId,
  userWorkspaceId,
}: {
  freeUsage: ApplicationFreeUsage;
  applicationId: string;
  userWorkspaceId: string | null | undefined;
}): AppFreeUsageSpender | null => {
  if (freeUsage.per === 'workspace') {
    return { spenderType: 'application', spenderId: applicationId };
  }

  if (!isNonEmptyString(userWorkspaceId)) {
    return null;
  }

  return {
    spenderType: 'userWorkspace',
    spenderId: userWorkspaceId,
    applicationId,
  };
};

export const buildAppFreeUsageCounter = ({
  workspaceId,
  applicationId,
  userWorkspaceId,
  freeUsage,
  period,
}: {
  workspaceId: string;
  applicationId: string;
  userWorkspaceId: string | null | undefined;
  freeUsage: ApplicationFreeUsage;
  period: UsagePeriod;
}): AppFreeUsageQuotaCounter | null => {
  const spender = buildAppFreeUsageSpender({
    freeUsage,
    applicationId,
    userWorkspaceId,
  });

  if (!isDefined(spender)) {
    return null;
  }

  const [firstOperationType, ...otherOperationTypes] = (
    freeUsage.operationTypes ?? []
  ).map((operationType) => UsageOperationType[operationType]);

  const counter: Omit<AppFreeUsageQuotaCounter, 'key'> = {
    kind: 'appFreeUsage',
    limitValue: freeUsage.creditsMicro,
    unit: UsageUnit.USER_CREDIT,
    resourceType: UsageResourceType.APP,
    periodUnit: PERIOD_UNIT_BY_APPLICATION_FREE_USAGE_PERIOD[freeUsage.period],
    periodStart: period.periodStart,
    periodEnd: period.periodEnd,
    operationTypes: isDefined(firstOperationType)
      ? [firstOperationType, ...otherOperationTypes]
      : [UsageOperationType.ALL],
    ...spender,
  };

  return { ...counter, key: buildQuotaCounterKey({ workspaceId, counter }) };
};
