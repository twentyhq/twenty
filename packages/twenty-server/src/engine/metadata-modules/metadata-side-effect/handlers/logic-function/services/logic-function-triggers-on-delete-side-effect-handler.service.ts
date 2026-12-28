import { Injectable } from '@nestjs/common';

import { findFlatTriggersOfTarget } from 'src/engine/metadata-modules/flat-trigger/utils/find-flat-triggers-of-target.util';
import { buildTriggerCompanionSideEffects } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/build-trigger-companion-side-effects.util';
import {
  type BuildSideEffectsArgs,
  MetadataSideEffectHandler,
} from 'src/engine/metadata-modules/metadata-side-effect/interfaces/base-metadata-side-effect-handler.service';
import { type MetadataSideEffectResult } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-result.type';

@Injectable()
export class LogicFunctionTriggersOnDeleteSideEffectHandlerService extends MetadataSideEffectHandler(
  {
    operation: 'delete',
    metadataName: 'logicFunction',
    name: 'logicFunctionTriggersOnDelete',
    description:
      'Delete the trigger rows of a deleted logic function, so the migration and its events account for them instead of leaving them to the database cascade.',
  },
) {
  buildSideEffects({
    flatEntity: universalFlatLogicFunction,
    relatedFlatEntityMaps,
  }: BuildSideEffectsArgs<'logicFunction'>): MetadataSideEffectResult {
    return buildTriggerCompanionSideEffects({
      derivedFlatTriggers: [],
      existingFlatTriggers: findFlatTriggersOfTarget({
        flatTriggerMaps: relatedFlatEntityMaps.flatTriggerMaps,
        targetUniversalForeignKey: 'logicFunctionUniversalIdentifier',
        targetUniversalIdentifier:
          universalFlatLogicFunction.universalIdentifier,
      }),
    });
  }
}
