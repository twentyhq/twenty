import { type EnumFieldMetadataType, type FromTo } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { splitEntitiesByRemovalStrategy } from 'src/engine/metadata-modules/flat-entity/utils/split-entities-by-removal-strategy.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { compareTwoFlatFieldMetadataEnumOptions } from 'src/engine/metadata-modules/flat-field-metadata/utils/compare-two-flat-field-metadata-enum-options.util';
import { computeSelectFilterValueAfterOptionsUpdate } from 'src/engine/metadata-modules/flat-field-metadata/utils/compute-select-filter-value-after-options-update.util';
import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';
import { isFlatEntityActive } from 'src/engine/metadata-modules/overrides/utils/is-flat-entity-active.util';
import { mapAuthoredOverrideEntries } from 'src/engine/metadata-modules/overrides/utils/map-authored-override-entries.util';
import { readAuthoredOverrideProperty } from 'src/engine/metadata-modules/overrides/utils/read-authored-override-property.util';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';

type RecomputeViewFiltersOnFlatFieldMetadataOptionsUpdateArgs = {
  fromFlatFieldMetadata: FlatFieldMetadata<EnumFieldMetadataType>;
  workspaceCustomApplicationUniversalIdentifier: string;
} & FromTo<FlatFieldMetadata<EnumFieldMetadataType>['options'], 'options'> &
  Pick<AllFlatEntityMaps, 'flatViewFilterMaps'>;

export type FlatViewFiltersToDeleteAndUpdate = {
  flatViewFiltersToDelete: FlatViewFilter[];
  flatViewFiltersToUpdate: FlatViewFilter[];
};

const replaceViewFilterValue = ({
  viewFilter,
  value,
}: {
  viewFilter: FlatViewFilter;
  value: string[];
}): FlatViewFilter => {
  const { overrides, universalOverrides } = viewFilter;
  const replaceEntryValue = <TEntry extends { value?: unknown }>(
    entry: TEntry,
  ): TEntry => ('value' in entry ? { ...entry, value } : entry);
  const isValueOverridden = isDefined(
    readAuthoredOverrideProperty({
      metadataName: 'viewFilter',
      overrides,
      path: ['value'],
      authorContext: {
        ownerApplicationUniversalIdentifier:
          viewFilter.applicationUniversalIdentifier,
      },
    }),
  );

  if (!isValueOverridden) {
    return { ...viewFilter, value };
  }

  return {
    ...viewFilter,
    overrides: isDefined(overrides)
      ? mapAuthoredOverrideEntries({
          metadataName: 'viewFilter',
          overrides,
          mapEntry: replaceEntryValue,
        })
      : null,
    universalOverrides: isDefined(universalOverrides)
      ? mapAuthoredOverrideEntries({
          metadataName: 'viewFilter',
          overrides: universalOverrides,
          mapEntry: replaceEntryValue,
        })
      : null,
  };
};

export const recomputeViewFiltersOnFlatFieldMetadataOptionsUpdate = ({
  flatViewFilterMaps,
  fromFlatFieldMetadata,
  fromOptions,
  toOptions,
  workspaceCustomApplicationUniversalIdentifier,
}: RecomputeViewFiltersOnFlatFieldMetadataOptionsUpdateArgs): FlatViewFiltersToDeleteAndUpdate => {
  const flatViewFiltersToCreateAndUpdate: FlatViewFiltersToDeleteAndUpdate = {
    flatViewFiltersToDelete: [],
    flatViewFiltersToUpdate: [],
  };

  const {
    deleted: deletedFieldMetadataOptions,
    updated: updatedFieldMetadataOptions,
  } = compareTwoFlatFieldMetadataEnumOptions({
    compareLabel: false,
    fromOptions,
    toOptions,
  });

  if (
    deletedFieldMetadataOptions.length === 0 &&
    updatedFieldMetadataOptions.length === 0
  ) {
    return flatViewFiltersToCreateAndUpdate;
  }

  const flatViewFiltersToRemove: FlatViewFilter[] = [];

  for (const viewFilter of Object.values(
    flatViewFilterMaps.byUniversalIdentifier,
  )) {
    if (
      !isDefined(viewFilter) ||
      !isFlatEntityActive({
        metadataName: 'viewFilter',
        flatEntity: viewFilter,
      })
    ) {
      continue;
    }

    const effectiveViewFilter = resolveEffectiveFlatEntity({
      metadataName: 'viewFilter',
      flatEntity: viewFilter,
    });

    const filteredFieldMetadataId =
      effectiveViewFilter.relationTargetFieldMetadataId ??
      effectiveViewFilter.fieldMetadataId;

    if (filteredFieldMetadataId !== fromFlatFieldMetadata.id) {
      continue;
    }

    const optionValues = computeSelectFilterValueAfterOptionsUpdate({
      operand: effectiveViewFilter.operand,
      subFieldName: effectiveViewFilter.subFieldName,
      value: effectiveViewFilter.value,
      fromOptions,
      deletedOptions: deletedFieldMetadataOptions,
      updatedOptions: updatedFieldMetadataOptions,
    });

    if (!isDefined(optionValues)) {
      continue;
    }

    if (optionValues.length === 0) {
      flatViewFiltersToRemove.push(viewFilter);
      continue;
    }

    flatViewFiltersToCreateAndUpdate.flatViewFiltersToUpdate.push(
      replaceViewFilterValue({ viewFilter, value: optionValues }),
    );
  }

  const { toHardDelete, toDeactivate } = splitEntitiesByRemovalStrategy({
    metadataName: 'viewFilter',
    entitiesToRemove: flatViewFiltersToRemove,
    workspaceCustomApplicationUniversalIdentifier,
    now: new Date().toISOString(),
  });

  return {
    flatViewFiltersToDelete: toHardDelete,
    flatViewFiltersToUpdate: [
      ...flatViewFiltersToCreateAndUpdate.flatViewFiltersToUpdate,
      ...toDeactivate,
    ],
  };
};
