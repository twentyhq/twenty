import {
  arrayOfStringsOrVariablesSchema,
  isDefined,
} from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { type MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';
import { type FlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter.type';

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
  const isOptionOfField = (
    option: MetadataUniversalFlatEntity<'fieldMetadataOption'> | undefined,
  ): option is MetadataUniversalFlatEntity<'fieldMetadataOption'> =>
    isDefined(option) &&
    option.fieldMetadataUniversalIdentifier ===
      fieldMetadataUniversalIdentifier;

  const renamedValues = new Map<string, string>();

  for (const updatedOption of Object.values(
    optionOperations?.flatEntityToUpdate ?? {},
  ).filter(isOptionOfField)) {
    const existingOption =
      flatFieldMetadataOptionMaps.byUniversalIdentifier[
        updatedOption.universalIdentifier
      ];

    if (
      isDefined(existingOption) &&
      existingOption.value !== updatedOption.value
    ) {
      renamedValues.set(existingOption.value, updatedOption.value);
    }
  }

  const deletedValues = new Set(
    Object.values(optionOperations?.flatEntityToDelete ?? {})
      .filter(isOptionOfField)
      .map(
        (deletedOption) =>
          flatFieldMetadataOptionMaps.byUniversalIdentifier[
            deletedOption.universalIdentifier
          ]?.value ?? deletedOption.value,
      ),
  );

  if (renamedValues.size === 0 && deletedValues.size === 0) {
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

      const chosenOptions = arrayOfStringsOrVariablesSchema.safeParse(
        defaultValue.value,
      ).data;

      if (!isDefined(chosenOptions)) {
        return [];
      }

      const keptOptions = chosenOptions
        .filter(
          (option: string) =>
            option === NO_VALUE_OPTION || !deletedValues.has(option),
        )
        .map((option: string) => renamedValues.get(option) ?? option);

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
