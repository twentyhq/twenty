import { Injectable } from '@nestjs/common';

import { deriveUniversalFlatTriggersFromAgent } from 'src/engine/metadata-modules/flat-trigger/utils/derive-universal-flat-triggers-from-agent.util';
import { buildFlatTriggerDerivationLookupForSideEffect } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/build-flat-trigger-derivation-lookup-for-side-effect.util';
import { buildTriggerCompanionSideEffects } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/build-trigger-companion-side-effects.util';
import {
  type BuildSideEffectsArgs,
  MetadataSideEffectHandler,
} from 'src/engine/metadata-modules/metadata-side-effect/interfaces/base-metadata-side-effect-handler.service';
import { type MetadataSideEffectResult } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-result.type';
import { validateAgentTriggers } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-agent-triggers.util';

@Injectable()
export class AgentTriggersOnCreateSideEffectHandlerService extends MetadataSideEffectHandler(
  {
    operation: 'create',
    metadataName: 'agent',
    name: 'agentTriggersOnCreate',
    description:
      'Create the trigger rows of a new agent from the triggers it declares.',
  },
) {
  buildSideEffects({
    flatEntity: universalFlatAgent,
    allFlatEntityOperationRecordByMetadataName,
    relatedFlatEntityMaps,
  }: BuildSideEffectsArgs<'agent'>): MetadataSideEffectResult {
    // The agent is validated after its side effects: invalid triggers fail there, on the agent
    if (
      validateAgentTriggers({ triggers: universalFlatAgent.triggers }).length >
      0
    ) {
      return { status: 'noop' };
    }

    return buildTriggerCompanionSideEffects({
      derivedFlatTriggers: deriveUniversalFlatTriggersFromAgent({
        universalFlatAgent,
        lookup: buildFlatTriggerDerivationLookupForSideEffect({
          relatedFlatEntityMaps,
          allFlatEntityOperationRecordByMetadataName,
        }),
      }),
      existingFlatTriggers: [],
    });
  }
}
