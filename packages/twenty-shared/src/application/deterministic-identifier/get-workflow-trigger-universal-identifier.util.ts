import { computeDeterministicUuid } from '@/application/deterministic-identifier/compute-deterministic-uuid.util';
import { type TriggerType } from '@/application/triggerType';

export const getWorkflowTriggerUniversalIdentifier = ({
  applicationUniversalIdentifier,
  workflowUniversalIdentifier,
  triggerType,
}: {
  applicationUniversalIdentifier: string;
  workflowUniversalIdentifier: string;
  triggerType: TriggerType;
}): string =>
  computeDeterministicUuid({
    entityNamespace: 'trigger',
    value: `${workflowUniversalIdentifier}:${triggerType}`,
    applicationUniversalIdentifier,
  });
