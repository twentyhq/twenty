import { Injectable } from '@nestjs/common';

import { deriveUniversalFlatTriggersFromLogicFunction } from 'src/engine/metadata-modules/flat-trigger/utils/derive-universal-flat-triggers-from-logic-function.util';
import { buildFlatTriggerDerivationLookupForSideEffect } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/build-flat-trigger-derivation-lookup-for-side-effect.util';
import { buildTriggerCompanionSideEffects } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/build-trigger-companion-side-effects.util';
import {
  type BuildSideEffectsArgs,
  MetadataSideEffectHandler,
} from 'src/engine/metadata-modules/metadata-side-effect/interfaces/base-metadata-side-effect-handler.service';
import { type MetadataSideEffectResult } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-result.type';

@Injectable()
export class LogicFunctionTriggersOnCreateSideEffectHandlerService extends MetadataSideEffectHandler(
  {
    operation: 'create',
    metadataName: 'logicFunction',
    name: 'logicFunctionTriggersOnCreate',
    description:
      'Create the trigger rows of a new logic function from the triggers it declares.',
  },
) {
  buildSideEffects({
    flatEntity: universalFlatLogicFunction,
    allFlatEntityOperationRecordByMetadataName,
    relatedFlatEntityMaps,
  }: BuildSideEffectsArgs<'logicFunction'>): MetadataSideEffectResult {
    return buildTriggerCompanionSideEffects({
      derivedFlatTriggers: deriveUniversalFlatTriggersFromLogicFunction({
        universalFlatLogicFunction,
        lookup: buildFlatTriggerDerivationLookupForSideEffect({
          relatedFlatEntityMaps,
          allFlatEntityOperationRecordByMetadataName,
        }),
      }),
      existingFlatTriggers: [],
    });
  }
}
