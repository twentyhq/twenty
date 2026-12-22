import { isDefined } from 'twenty-shared/utils';

import { type NumericConfigVariableKey } from 'src/engine/core-modules/twenty-config/types/numeric-config-variable-key.type';
import { type OptionalNumericConfigVariableKey } from 'src/engine/core-modules/twenty-config/types/optional-numeric-config-variable-key.type';
import { type UsageLimitDefaultDefinition } from 'src/engine/core-modules/usage-limit/types/usage-limit-default-definition.type';
import { type UsageLimitScope } from 'src/engine/core-modules/usage-limit/utils/build-usage-limit-scope.util';
import { findUsageLimitDefaults } from 'src/engine/core-modules/usage-limit/utils/find-usage-limit-defaults.util';
import { getUsageLimitDefaultOperationTypes } from 'src/engine/core-modules/usage-limit/utils/get-usage-limit-default-operation-types.util';
import { getUsageLimitDefaultOverrideOperationType } from 'src/engine/core-modules/usage-limit/utils/get-usage-limit-default-override-operation-type.util';
import { isCrossWorkspaceSpeedLimitDefault } from 'src/engine/core-modules/usage-limit/utils/is-cross-workspace-speed-limit-default.util';
import { UsageResourceType } from 'src/engine/core-modules/usage/enums/usage-resource-type.enum';

export type UsageLimitDefaultScope = UsageLimitScope & {
  isOverridable: boolean;
  limitValue: number | null;
};

type GetConfigValue = (key: NumericConfigVariableKey) => number;

type GetDefaultLimitValue = (
  limitValueConfigVariable: OptionalNumericConfigVariableKey,
) => number | null;

const isPerSpenderOverridableDefault = (
  usageLimitDefault: UsageLimitDefaultDefinition,
): boolean =>
  usageLimitDefault.limitKind === 'quota' &&
  usageLimitDefault.isPerSpender &&
  usageLimitDefault.isOverridable;

const buildPeriodCount = ({
  usageLimitDefault,
  getConfigValue,
}: {
  usageLimitDefault: UsageLimitDefaultDefinition;
  getConfigValue: GetConfigValue;
}): number =>
  usageLimitDefault.limitKind === 'speed'
    ? Math.ceil(getConfigValue(usageLimitDefault.windowMsConfigVariable) / 1000)
    : usageLimitDefault.periodCount;

export const buildUsageLimitDefaultScopes = ({
  getConfigValue,
  getDefaultLimitValue,
}: {
  getConfigValue: GetConfigValue;
  getDefaultLimitValue: GetDefaultLimitValue;
}): UsageLimitDefaultScope[] =>
  Object.values(UsageResourceType).flatMap((resourceType) =>
    findUsageLimitDefaults({ resourceType }).flatMap((usageLimitDefault) => {
      const limitValue = isCrossWorkspaceSpeedLimitDefault(usageLimitDefault)
        ? getConfigValue(usageLimitDefault.limitValueConfigVariable)
        : getDefaultLimitValue(usageLimitDefault.limitValueConfigVariable);
      const operationType = getUsageLimitDefaultOverrideOperationType(
        getUsageLimitDefaultOperationTypes(usageLimitDefault),
      );

      return isDefined(limitValue) ||
        isPerSpenderOverridableDefault(usageLimitDefault)
        ? [
            {
              resourceType: usageLimitDefault.resourceType,
              operationType,
              spenderType: usageLimitDefault.spenderType,
              spenderId: usageLimitDefault.spenderId,
              limitKind: usageLimitDefault.limitKind,
              unit: usageLimitDefault.unit,
              periodUnit: usageLimitDefault.periodUnit,
              periodCount: buildPeriodCount({
                usageLimitDefault,
                getConfigValue,
              }),
              limitValue,
              isOverridable: usageLimitDefault.isOverridable,
            },
          ]
        : [];
    }),
  );
