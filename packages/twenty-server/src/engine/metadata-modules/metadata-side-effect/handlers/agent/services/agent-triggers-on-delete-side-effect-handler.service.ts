import { Injectable } from '@nestjs/common';

import { findFlatTriggersOfTarget } from 'src/engine/metadata-modules/flat-trigger/utils/find-flat-triggers-of-target.util';
import { buildTriggerCompanionSideEffects } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/build-trigger-companion-side-effects.util';
import {
  type BuildSideEffectsArgs,
  MetadataSideEffectHandler,
} from 'src/engine/metadata-modules/metadata-side-effect/interfaces/base-metadata-side-effect-handler.service';
import { type MetadataSideEffectResult } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-result.type';

@Injectable()
export class AgentTriggersOnDeleteSideEffectHandlerService extends MetadataSideEffectHandler(
  {
    operation: 'delete',
    metadataName: 'agent',
    name: 'agentTriggersOnDelete',
    description:
      'Delete the trigger rows of a deleted agent, so the migration and its events account for them instead of leaving them to the database cascade.',
  },
) {
  buildSideEffects({
    flatEntity: universalFlatAgent,
    relatedFlatEntityMaps,
  }: BuildSideEffectsArgs<'agent'>): MetadataSideEffectResult {
    return buildTriggerCompanionSideEffects({
      derivedFlatTriggers: [],
      existingFlatTriggers: findFlatTriggersOfTarget({
        flatTriggerMaps: relatedFlatEntityMaps.flatTriggerMaps,
        targetUniversalForeignKey: 'agentUniversalIdentifier',
        targetUniversalIdentifier: universalFlatAgent.universalIdentifier,
      }),
    });
  }
}
