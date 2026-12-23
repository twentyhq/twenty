import { type SpeedLimitDefaultDefinition } from 'src/engine/core-modules/usage-limit/types/speed-limit-default-definition.type';
import { type Spender } from 'src/engine/core-modules/usage-limit/types/spender.type';
import { type UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';

export const findSpeedLimitDefaultDefinitionsForSpenders = ({
  speedLimitDefaultDefinitions,
  spenders,
  operationType,
}: {
  speedLimitDefaultDefinitions: SpeedLimitDefaultDefinition[];
  spenders: Spender[];
  operationType: UsageOperationType;
}): SpeedLimitDefaultDefinition[] =>
  speedLimitDefaultDefinitions.filter(
    (speedLimitDefaultDefinition) =>
      speedLimitDefaultDefinition.operationType === operationType &&
      spenders.some(
        ({ spenderType }) =>
          spenderType === speedLimitDefaultDefinition.spenderType,
      ),
  );
