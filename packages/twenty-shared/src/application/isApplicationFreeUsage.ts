import { isNonEmptyString } from '@sniptt/guards';

import { type ApplicationFreeUsage } from '@/application/applicationFreeUsageType';
import { isApplicationFreeUsageCreditsMicro } from '@/application/isApplicationFreeUsageCreditsMicro';
import { isApplicationFreeUsagePeriod } from '@/application/isApplicationFreeUsagePeriod';
import { isApplicationFreeUsageScope } from '@/application/isApplicationFreeUsageScope';
import { isUsageOperationTypeValue } from '@/application/usageOperationTypesType';
import { isPlainObject } from '@/utils/typeguard/isPlainObject';
import { isDefined } from '@/utils/validation/isDefined';

export const isApplicationFreeUsage = (
  value: unknown,
): value is ApplicationFreeUsage => {
  if (!isPlainObject(value)) {
    return false;
  }

  const { key, label, creditsMicro, per, period, operationTypes, planKeys } =
    value;

  return (
    isNonEmptyString(key) &&
    isNonEmptyString(label) &&
    isApplicationFreeUsageCreditsMicro(creditsMicro) &&
    isApplicationFreeUsageScope(per) &&
    isApplicationFreeUsagePeriod(period) &&
    (!isDefined(operationTypes) ||
      (Array.isArray(operationTypes) &&
        operationTypes.length > 0 &&
        operationTypes.every(isUsageOperationTypeValue))) &&
    (!isDefined(planKeys) ||
      (Array.isArray(planKeys) &&
        planKeys.length > 0 &&
        planKeys.every(isNonEmptyString)))
  );
};
