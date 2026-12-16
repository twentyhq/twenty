import { Injectable } from '@nestjs/common';

import { fromArrayToUniqueKeyRecord } from 'twenty-shared/utils';

import { getPageLayoutFiltersToUpdateForFieldMetadataOptionChanges } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata-option/utils/get-page-layout-filters-to-update-for-field-metadata-option-changes.util';
import {
  type BuildSideEffectsArgs,
  MetadataSideEffectHandler,
} from 'src/engine/metadata-modules/metadata-side-effect/interfaces/base-metadata-side-effect-handler.service';
import { type MetadataSideEffectResult } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-result.type';

@Injectable()
export class FieldMetadataOptionPageLayoutFiltersOnUpdateSideEffectHandlerService extends MetadataSideEffectHandler(
  {
    operation: 'update',
    metadataName: 'fieldMetadataOption',
    name: 'fieldMetadataOptionPageLayoutFiltersOnUpdate',
    description:
      "When a select option's value changes, rewrite it in the default value of every page layout filter whose source field owns the option. Runs for every write path, so app and standard syncs follow renames like the field update API does.",
  },
) {
  buildSideEffects({
    flatEntity: flatFieldMetadataOption,
    allFlatEntityOperationRecordByMetadataName,
    relatedFlatEntityMaps,
  }: BuildSideEffectsArgs<'fieldMetadataOption'>): MetadataSideEffectResult {
    const flatPageLayoutFiltersToUpdate =
      getPageLayoutFiltersToUpdateForFieldMetadataOptionChanges({
        fieldMetadataUniversalIdentifier:
          flatFieldMetadataOption.fieldMetadataUniversalIdentifier,
        allFlatEntityOperationRecordByMetadataName,
        relatedFlatEntityMaps,
      });

    if (flatPageLayoutFiltersToUpdate.length === 0) {
      return { status: 'noop' };
    }

    return {
      status: 'success',
      operations: {
        pageLayoutFilter: {
          flatEntityToUpdate: fromArrayToUniqueKeyRecord({
            array: flatPageLayoutFiltersToUpdate,
            uniqueKey: 'universalIdentifier',
          }),
        },
      },
    };
  }
}
