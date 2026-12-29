import { randomUUID } from 'node:crypto';

import {
  type TriggerManifestDefinition,
  type TriggerManifestTarget,
} from 'twenty-shared/application';

import { printTypescriptValue } from '@/app/pull/print-typescript-value';

export const getTriggerBaseFile = ({
  target,
  definition: { type, settings },
  universalIdentifier = randomUUID(),
}: {
  target: TriggerManifestTarget;
  definition: TriggerManifestDefinition;
  universalIdentifier?: string;
}) => `import { defineTrigger } from 'twenty-sdk/define';

export default defineTrigger(${printTypescriptValue({
  value: { universalIdentifier, ...target, type, settings },
})});
`;
