import { Injectable } from '@nestjs/common';

import { fastDeepEqual, isDefined } from 'twenty-shared/utils';

import { findFlatTriggersOfTarget } from 'src/engine/metadata-modules/flat-trigger/utils/find-flat-triggers-of-target.util';
import { deriveUniversalFlatTriggersFromLogicFunction } from 'src/engine/metadata-modules/flat-trigger/utils/derive-universal-flat-triggers-from-logic-function.util';
import { buildFlatTriggerDerivationLookupForSideEffect } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/build-flat-trigger-derivation-lookup-for-side-effect.util';
import { buildTriggerCompanionSideEffects } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/build-trigger-companion-side-effects.util';
import {
  type BuildSideEffectsArgs,
  MetadataSideEffectHandler,
} from 'src/engine/metadata-modules/metadata-side-effect/interfaces/base-metadata-side-effect-handler.service';
import { type MetadataSideEffectResult } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-result.type';

const TRIGGER_AUTHORING_PROPERTIES = [
  'cronTriggerSettings',
  'databaseEventTriggerSettings',
  'appEventTriggerSettings',
  'httpRouteTriggerSettings',
  'deletedAt',
] as const;

@Injectable()
export class LogicFunctionTriggersOnUpdateSideEffectHandlerService extends MetadataSideEffectHandler(
  {
    operation: 'update',
    metadataName: 'logicFunction',
    name: 'logicFunctionTriggersOnUpdate',
    description:
      'When the triggers a logic function declares change, create, update and delete its trigger rows to match. Any other update leaves them untouched, so it cannot fail on a trigger it did not change.',
  },
) {
  buildSideEffects({
    flatEntity: universalFlatLogicFunction,
    allFlatEntityOperationRecordByMetadataName,
    relatedFlatEntityMaps,
  }: BuildSideEffectsArgs<'logicFunction'>): MetadataSideEffectResult {
    const existingLogicFunction =
      relatedFlatEntityMaps.flatLogicFunctionMaps.byUniversalIdentifier[
        universalFlatLogicFunction.universalIdentifier
      ];

    if (
      !isDefined(existingLogicFunction) ||
      TRIGGER_AUTHORING_PROPERTIES.every((property) =>
        fastDeepEqual(
          existingLogicFunction[property],
          universalFlatLogicFunction[property],
        ),
      )
    ) {
      return { status: 'noop' };
    }

    return buildTriggerCompanionSideEffects({
      derivedFlatTriggers: deriveUniversalFlatTriggersFromLogicFunction({
        universalFlatLogicFunction,
        lookup: buildFlatTriggerDerivationLookupForSideEffect({
          relatedFlatEntityMaps,
          allFlatEntityOperationRecordByMetadataName,
        }),
      }),
      existingFlatTriggers: findFlatTriggersOfTarget({
        flatTriggerMaps: relatedFlatEntityMaps.flatTriggerMaps,
        targetUniversalForeignKey: 'logicFunctionUniversalIdentifier',
        targetUniversalIdentifier:
          universalFlatLogicFunction.universalIdentifier,
      }),
    });
  }
}
