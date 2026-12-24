import { type FieldMetadataType } from 'twenty-shared/types';

import { type FlatFieldMetadataValidationError } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata-validation-error.type';
import { type AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';
import { type UniversalFlatEntityUpdate } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-update.type';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';
import { type UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';

export type FlatFieldMetadataTypeValidationArgs<T extends FieldMetadataType> =
  Omit<
    UniversalFlatEntityValidationArgs<'fieldMetadata'> & {
      update?: UniversalFlatEntityUpdate<'fieldMetadata'>;
    },
    'flatEntityToValidate' | 'optimisticFlatEntityMapsAndRelatedFlatEntityMaps'
  > & {
    flatEntityToValidate: UniversalFlatFieldMetadata<T>;
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: Pick<
      AllUniversalFlatEntityMaps,
      'flatFieldMetadataMaps' | 'flatObjectMetadataMaps'
    >;
  };

export type FlatFieldMetadataTypeValidator = {
  [T in FieldMetadataType]: (
    args: FlatFieldMetadataTypeValidationArgs<T>,
  ) => FlatFieldMetadataValidationError[];
};
