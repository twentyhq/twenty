import { type EnumFieldMetadataType, type FromTo } from 'twenty-shared/types';
import {
  arrayOfStringsOrVariablesSchema,
  isDefined,
} from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { compareTwoFlatFieldMetadataEnumOptions } from 'src/engine/metadata-modules/flat-field-metadata/utils/compare-two-flat-field-metadata-enum-options.util';
import { computeSelectFilterValueAfterOptionsUpdate } from 'src/engine/metadata-modules/flat-field-metadata/utils/compute-select-filter-value-after-options-update.util';
import { type FlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter.type';

type RecomputePageLayoutFiltersOnFlatFieldMetadataOptionsUpdateArgs = {
  fromFlatFieldMetadata: Pick<FlatFieldMetadata<EnumFieldMetadataType>, 'id'>;
} & FromTo<FlatFieldMetadata<EnumFieldMetadataType>['options'], 'options'> &
  Pick<AllFlatEntityMaps, 'flatPageLayoutFilterMaps'>;

const NO_VALUE_OPTION = '';

export const recomputePageLayoutFiltersOnFlatFieldMetadataOptionsUpdate = ({
  flatPageLayoutFilterMaps,
  fromFlatFieldMetadata,
  fromOptions,
  toOptions,
}: RecomputePageLayoutFiltersOnFlatFieldMetadataOptionsUpdateArgs): FlatPageLayoutFilter[] => {
  const { deleted: deletedOptions, updated: updatedOptions } =
    compareTwoFlatFieldMetadataEnumOptions({
      compareLabel: false,
      fromOptions,
      toOptions,
    });

  if (deletedOptions.length === 0 && updatedOptions.length === 0) {
    return [];
  }

  return Object.values(flatPageLayoutFilterMaps.byUniversalIdentifier)
    .filter(isDefined)
    .filter(
      (flatPageLayoutFilter) =>
        flatPageLayoutFilter.fieldMetadataId === fromFlatFieldMetadata.id &&
        !isDefined(flatPageLayoutFilter.deletedAt),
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

      const parsedValue = arrayOfStringsOrVariablesSchema.safeParse(
        defaultValue.value,
      );
      const keptValues =
        parsedValue.success && parsedValue.data.includes(NO_VALUE_OPTION)
          ? [NO_VALUE_OPTION, ...optionValues]
          : optionValues;

      if (keptValues.length === 0) {
        return [{ ...flatPageLayoutFilter, defaultValue: null }];
      }

      const value = JSON.stringify(keptValues);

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
