import { type Manifest, type TriggerManifest } from 'twenty-shared/application';

export const getTriggerTargetName = ({
  triggerManifest: {
    agentUniversalIdentifier,
    logicFunctionUniversalIdentifier,
  },
  manifest: { agents = [], logicFunctions = [] },
}: {
  triggerManifest: TriggerManifest;
  manifest: Partial<Pick<Manifest, 'agents' | 'logicFunctions'>>;
}): string | null =>
  agents.find(
    ({ universalIdentifier }) =>
      universalIdentifier === agentUniversalIdentifier,
  )?.name ??
  logicFunctions.find(
    ({ universalIdentifier }) =>
      universalIdentifier === logicFunctionUniversalIdentifier,
  )?.name ??
  null;
