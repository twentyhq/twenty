import { type EnumFieldMetadataType, type FromTo } from 'twenty-shared/types';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { resolveFlatFieldMetadataOptions } from 'src/engine/metadata-modules/flat-field-metadata-option/utils/resolve-flat-field-metadata-options.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { recomputePageLayoutFiltersOnFlatFieldMetadataOptionsUpdate } from 'src/engine/metadata-modules/flat-field-metadata/utils/recompute-page-layout-filters-on-flat-field-metadata-options-update.util';
import { recomputeViewFieldRelationScopesOnFlatFieldMetadataOptionsUpdate } from 'src/engine/metadata-modules/flat-field-metadata/utils/recompute-view-field-relation-scopes-on-flat-field-metadata-options-update.util';
import {
  type FlatViewFiltersToDeleteAndUpdate,
  recomputeViewFiltersOnFlatFieldMetadataOptionsUpdate,
} from 'src/engine/metadata-modules/flat-field-metadata/utils/recompute-view-filters-on-flat-field-metadata-options-update.util';
import { recomputeViewGroupsOnEnumFlatFieldMetadataIsNullableUpdate } from 'src/engine/metadata-modules/flat-field-metadata/utils/recompute-view-groups-on-enum-flat-field-metadata-is-nullable-update.util';
import {
  type FlatViewGroupsToDeleteUpdateAndCreate,
  recomputeViewGroupsOnFlatFieldMetadataOptionsUpdate,
} from 'src/engine/metadata-modules/flat-field-metadata/utils/recompute-view-groups-on-flat-field-metadata-options-update.util';
import { type FlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter.type';
import { type FlatViewField } from 'src/engine/metadata-modules/flat-view-field/types/flat-view-field.type';

type HandleEnumFlatFieldMetadataOptionsUpdateSideEffectsArgs = FromTo<
  FlatFieldMetadata<EnumFieldMetadataType>,
  'flatFieldMetadata'
> &
  Pick<
    AllFlatEntityMaps,
    | 'flatViewFilterMaps'
    | 'flatViewFieldMaps'
    | 'flatViewGroupMaps'
    | 'flatViewMaps'
    | 'flatFieldMetadataOptionMaps'
    | 'flatPageLayoutFilterMaps'
  >;

type EnumFieldMetadataSideEffectResult = FlatViewGroupsToDeleteUpdateAndCreate &
  FlatViewFiltersToDeleteAndUpdate & {
    flatViewFieldsToUpdate: FlatViewField[];
    flatPageLayoutFiltersToUpdate: FlatPageLayoutFilter[];
  };

const EMPTY_ENUM_FIELD_METADATA_SIDE_EFFECT_RESULT: EnumFieldMetadataSideEffectResult =
  {
    flatViewFiltersToDelete: [],
    flatViewFiltersToUpdate: [],
    flatViewFieldsToUpdate: [],
    flatPageLayoutFiltersToUpdate: [],
    flatViewGroupsToCreate: [],
    flatViewGroupsToDelete: [],
    flatViewGroupsToUpdate: [],
  };

export const handleEnumFlatFieldMetadataUpdateSideEffects = ({
  fromFlatFieldMetadata,
  toFlatFieldMetadata,
  flatViewFilterMaps,
  flatViewFieldMaps,
  flatViewGroupMaps,
  flatViewMaps,
  flatFieldMetadataOptionMaps,
  flatPageLayoutFilterMaps,
}: HandleEnumFlatFieldMetadataOptionsUpdateSideEffectsArgs): EnumFieldMetadataSideEffectResult => {
  const sideEffectResult = structuredClone(
    EMPTY_ENUM_FIELD_METADATA_SIDE_EFFECT_RESULT,
  );

  const fromOptions = (resolveFlatFieldMetadataOptions({
    flatFieldMetadata: fromFlatFieldMetadata,
    flatFieldMetadataOptionMaps,
  }) ?? []) as FlatFieldMetadata<EnumFieldMetadataType>['options'];
  // An update without options keeps the stored copy by reference, which may be stale.
  const toOptions =
    toFlatFieldMetadata.options === fromFlatFieldMetadata.options
      ? fromOptions
      : toFlatFieldMetadata.options;

  if (JSON.stringify(fromOptions) !== JSON.stringify(toOptions)) {
    const { flatViewFiltersToDelete, flatViewFiltersToUpdate } =
      recomputeViewFiltersOnFlatFieldMetadataOptionsUpdate({
        flatViewFilterMaps,
        fromFlatFieldMetadata,
        fromOptions,
        toOptions,
      });

    sideEffectResult.flatViewFiltersToDelete.push(...flatViewFiltersToDelete);
    sideEffectResult.flatViewFiltersToUpdate.push(...flatViewFiltersToUpdate);

    sideEffectResult.flatViewFieldsToUpdate.push(
      ...recomputeViewFieldRelationScopesOnFlatFieldMetadataOptionsUpdate({
        flatViewFieldMaps,
        fromFlatFieldMetadata,
        fromOptions,
        toOptions,
      }),
    );

    sideEffectResult.flatPageLayoutFiltersToUpdate.push(
      ...recomputePageLayoutFiltersOnFlatFieldMetadataOptionsUpdate({
        flatPageLayoutFilterMaps,
        fromFlatFieldMetadata,
        fromOptions,
        toOptions,
      }),
    );

    const {
      flatViewGroupsToCreate,
      flatViewGroupsToDelete,
      flatViewGroupsToUpdate,
    } = recomputeViewGroupsOnFlatFieldMetadataOptionsUpdate({
      flatViewMaps,
      flatViewGroupMaps,
      fromFlatFieldMetadata,
      fromOptions,
      toOptions,
    });

    sideEffectResult.flatViewGroupsToCreate.push(...flatViewGroupsToCreate);
    sideEffectResult.flatViewGroupsToDelete.push(...flatViewGroupsToDelete);
    sideEffectResult.flatViewGroupsToUpdate.push(...flatViewGroupsToUpdate);
  }

  if (fromFlatFieldMetadata.isNullable !== toFlatFieldMetadata.isNullable) {
    const { flatViewGroupsToCreate, flatViewGroupsToDelete } =
      recomputeViewGroupsOnEnumFlatFieldMetadataIsNullableUpdate({
        flatViewMaps,
        flatViewGroupMaps,
        fromFlatFieldMetadata,
        toFlatFieldMetadata,
      });

    sideEffectResult.flatViewGroupsToCreate.push(...flatViewGroupsToCreate);
    sideEffectResult.flatViewGroupsToDelete.push(...flatViewGroupsToDelete);
  }

  return sideEffectResult;
};
