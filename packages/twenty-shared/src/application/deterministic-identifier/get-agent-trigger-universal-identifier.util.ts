import { computeDeterministicUuid } from '@/application/deterministic-identifier/compute-deterministic-uuid.util';

export const getAgentTriggerUniversalIdentifier = ({
  applicationUniversalIdentifier,
  agentUniversalIdentifier,
  agentTriggerId,
}: {
  applicationUniversalIdentifier: string;
  agentUniversalIdentifier: string;
  agentTriggerId: string;
}): string =>
  computeDeterministicUuid({
    entityNamespace: 'trigger',
    value: `${agentUniversalIdentifier}:${agentTriggerId}`,
    applicationUniversalIdentifier,
  });
