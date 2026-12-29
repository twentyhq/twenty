import { Injectable } from '@nestjs/common';

import { fastDeepEqual, isDefined } from 'twenty-shared/utils';

import { findFlatTriggersOfTarget } from 'src/engine/metadata-modules/flat-trigger/utils/find-flat-triggers-of-target.util';
import { deriveUniversalFlatTriggersFromAgent } from 'src/engine/metadata-modules/flat-trigger/utils/derive-universal-flat-triggers-from-agent.util';
import { buildFlatTriggerDerivationLookupForSideEffect } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/build-flat-trigger-derivation-lookup-for-side-effect.util';
import { buildTriggerCompanionSideEffects } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/build-trigger-companion-side-effects.util';
import {
  type BuildSideEffectsArgs,
  MetadataSideEffectHandler,
} from 'src/engine/metadata-modules/metadata-side-effect/interfaces/base-metadata-side-effect-handler.service';
import { type MetadataSideEffectResult } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-result.type';
import { validateAgentTriggers } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-agent-triggers.util';

const TRIGGER_AUTHORING_PROPERTIES = ['triggers'] as const;

@Injectable()
export class AgentTriggersOnUpdateSideEffectHandlerService extends MetadataSideEffectHandler(
  {
    operation: 'update',
    metadataName: 'agent',
    name: 'agentTriggersOnUpdate',
    description:
      'When the triggers a agent declares change, create, update and delete its trigger rows to match. Any other update leaves them untouched, so it cannot fail on a trigger it did not change.',
  },
) {
  buildSideEffects({
    flatEntity: universalFlatAgent,
    allFlatEntityOperationRecordByMetadataName,
    relatedFlatEntityMaps,
  }: BuildSideEffectsArgs<'agent'>): MetadataSideEffectResult {
    const existingAgent =
      relatedFlatEntityMaps.flatAgentMaps.byUniversalIdentifier[
        universalFlatAgent.universalIdentifier
      ];

    if (
      !isDefined(existingAgent) ||
      TRIGGER_AUTHORING_PROPERTIES.every((property) =>
        fastDeepEqual(existingAgent[property], universalFlatAgent[property]),
      ) ||
      // The agent is validated after its side effects: invalid triggers fail there, on the agent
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
      existingFlatTriggers: findFlatTriggersOfTarget({
        flatTriggerMaps: relatedFlatEntityMaps.flatTriggerMaps,
        targetUniversalForeignKey: 'agentUniversalIdentifier',
        targetUniversalIdentifier: universalFlatAgent.universalIdentifier,
      }),
    });
  }
}
