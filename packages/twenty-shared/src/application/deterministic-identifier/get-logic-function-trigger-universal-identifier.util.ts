import { computeDeterministicUuid } from '@/application/deterministic-identifier/compute-deterministic-uuid.util';
import { type TriggerType } from '@/application/triggerType';

export const getLogicFunctionTriggerUniversalIdentifier = ({
  applicationUniversalIdentifier,
  logicFunctionUniversalIdentifier,
  triggerType,
}: {
  applicationUniversalIdentifier: string;
  logicFunctionUniversalIdentifier: string;
  triggerType: TriggerType;
}): string =>
  computeDeterministicUuid({
    entityNamespace: 'trigger',
    value: `${logicFunctionUniversalIdentifier}:${triggerType}`,
    applicationUniversalIdentifier,
  });
