import { type Manifest, type TriggerManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

const hasUniversalIdentifier = (
  entities: { universalIdentifier: string }[],
  universalIdentifier: string | undefined,
): boolean =>
  entities.some((entity) => entity.universalIdentifier === universalIdentifier);

const isTargetDeclared = (
  { logicFunctions, agents }: Pick<Manifest, 'logicFunctions' | 'agents'>,
  trigger: TriggerManifest,
): boolean =>
  isDefined(trigger.agentUniversalIdentifier)
    ? hasUniversalIdentifier(agents, trigger.agentUniversalIdentifier)
    : hasUniversalIdentifier(
        logicFunctions,
        trigger.logicFunctionUniversalIdentifier,
      );

export const validateTriggers = (
  manifest: Pick<Manifest, 'triggers' | 'logicFunctions' | 'agents'>,
): string[] =>
  (manifest.triggers ?? [])
    .filter((trigger) => !isTargetDeclared(manifest, trigger))
    .map(
      ({ universalIdentifier }) =>
        `Trigger "${universalIdentifier}" runs a logic function or agent this app does not declare.`,
    );
