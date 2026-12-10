import { type EnumFieldMetadataType } from 'twenty-shared/types';
import {
  arrayOfStringsOrVariablesSchema,
  isDefined,
} from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { type MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { computeSelectFilterValueAfterOptionsUpdate } from 'src/engine/metadata-modules/flat-field-metadata/utils/compute-select-filter-value-after-options-update.util';
import { type FlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter.type';

type EnumFieldMetadataOption =
  FlatFieldMetadata<EnumFieldMetadataType>['options'][number];

const NO_VALUE_OPTION = '';

// Reads every option change of the field in the migration, so each triggering option yields the same result.
export const getPageLayoutFiltersToUpdateForFieldMetadataOptionChanges = ({
  fieldMetadataUniversalIdentifier,
  allFlatEntityOperationRecordByMetadataName,
  relatedFlatEntityMaps: {
    flatFieldMetadataOptionMaps,
    flatPageLayoutFilterMaps,
  },
}: {
  fieldMetadataUniversalIdentifier: string;
  allFlatEntityOperationRecordByMetadataName: AllFlatEntityOperationRecordByMetadataName;
  relatedFlatEntityMaps: Pick<
    AllFlatEntityMaps,
    'flatFieldMetadataOptionMaps' | 'flatPageLayoutFilterMaps'
  >;
}): MetadataUniversalFlatEntity<'pageLayoutFilter'>[] => {
  // Deleting the field deletes its filters through the database cascade.
  if (
    isDefined(
      allFlatEntityOperationRecordByMetadataName.fieldMetadata
        ?.flatEntityToDelete[fieldMetadataUniversalIdentifier],
    )
  ) {
    return [];
  }

  const optionOperations =
    allFlatEntityOperationRecordByMetadataName.fieldMetadataOption;
  const isOptionOfField = <
    TOption extends { fieldMetadataUniversalIdentifier: string },
  >(
    option: TOption | undefined,
  ): option is TOption =>
    isDefined(option) &&
    option.fieldMetadataUniversalIdentifier ===
      fieldMetadataUniversalIdentifier;
  const toEnumOption = (
    option: MetadataUniversalFlatEntity<'fieldMetadataOption'>,
  ): EnumFieldMetadataOption => ({
    id: option.universalIdentifier,
    value: option.value,
    label: option.label,
    position: option.position,
  });

  const fromOptions = Object.values(
    flatFieldMetadataOptionMaps.byUniversalIdentifier,
  )
    .filter(isOptionOfField)
    .map(toEnumOption);
  const findFromOption = (universalIdentifier: string) => {
    const existingOption =
      flatFieldMetadataOptionMaps.byUniversalIdentifier[universalIdentifier];

    return isOptionOfField(existingOption)
      ? toEnumOption(existingOption)
      : undefined;
  };

  const updatedOptions = Object.values(
    optionOperations?.flatEntityToUpdate ?? {},
  )
    .filter(isOptionOfField)
    .flatMap((updatedOption) => {
      const fromOption = findFromOption(updatedOption.universalIdentifier);

      return isDefined(fromOption) && fromOption.value !== updatedOption.value
        ? [{ from: fromOption, to: toEnumOption(updatedOption) }]
        : [];
    });
  const deletedOptions = Object.values(
    optionOperations?.flatEntityToDelete ?? {},
  )
    .filter(isOptionOfField)
    .map((deletedOption) => findFromOption(deletedOption.universalIdentifier))
    .filter(isDefined);

  if (updatedOptions.length === 0 && deletedOptions.length === 0) {
    return [];
  }

  const pageLayoutFilterToDeleteRecord =
    allFlatEntityOperationRecordByMetadataName.pageLayoutFilter
      ?.flatEntityToDelete ?? {};

  return Object.values(flatPageLayoutFilterMaps.byUniversalIdentifier)
    .filter(isDefined)
    .filter(
      (flatPageLayoutFilter) =>
        flatPageLayoutFilter.fieldMetadataUniversalIdentifier ===
          fieldMetadataUniversalIdentifier &&
        !isDefined(flatPageLayoutFilter.deletedAt) &&
        !isDefined(
          pageLayoutFilterToDeleteRecord[
            flatPageLayoutFilter.universalIdentifier
          ],
        ),
    )
    .flatMap<FlatPageLayoutFilter>((flatPageLayoutFilter) => {
      const { defaultValue } = flatPageLayoutFilter;

      if (!isDefined(defaultValue)) {
        return [];
      }

      const optionValues = computeSelectFilterValueAfterOptionsUpdate({
        operand: defaultValue.operand,
        value: defaultValue.value,
        fromOptions,
        deletedOptions,
        updatedOptions,
      });

      if (!isDefined(optionValues)) {
        return [];
      }

      // The shared view filter rule drops "No value", which page filters keep.
      const keptOptions = arrayOfStringsOrVariablesSchema
        .safeParse(defaultValue.value)
        .data?.includes(NO_VALUE_OPTION)
        ? [NO_VALUE_OPTION, ...optionValues]
        : optionValues;

      if (keptOptions.length === 0) {
        return [{ ...flatPageLayoutFilter, defaultValue: null }];
      }

      const value = JSON.stringify(keptOptions);

      return value === defaultValue.value
        ? []
        : [
            {
              ...flatPageLayoutFilter,
              defaultValue: { ...defaultValue, value },
            },
          ];
    });
};
