import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type RawDimensionValue } from '@/page-layout/widgets/graph/types/RawDimensionValue';
import { determineChartItemColor } from '@/page-layout/widgets/graph/utils/determineChartItemColor';
import { determineGraphColorMode } from '@/page-layout/widgets/graph/utils/determineGraphColorMode';
import { parseGraphColor } from '@/page-layout/widgets/graph/utils/parseGraphColor';
import { isString } from '@sniptt/guards';
import { FieldMetadataType } from 'twenty-shared/types';

export const getGraphChartColors = ({
  color,
  colorFieldMetadataItem,
  formattedToRawLookup,
}: {
  color: string | null | undefined;
  colorFieldMetadataItem: FieldMetadataItem | undefined;
  formattedToRawLookup: Map<string, RawDimensionValue>;
}) => {
  const configurationColor = parseGraphColor(color);

  const selectFieldOptions =
    colorFieldMetadataItem?.type === FieldMetadataType.SELECT ||
    colorFieldMetadataItem?.type === FieldMetadataType.MULTI_SELECT
      ? colorFieldMetadataItem.options
      : null;

  return {
    colorMode: determineGraphColorMode({
      configurationColor,
      selectFieldOptions,
    }),
    getItemColor: (key: string) => {
      const rawValue = formattedToRawLookup.get(key);

      return determineChartItemColor({
        configurationColor,
        selectOptions: selectFieldOptions,
        rawValue: isString(rawValue) ? rawValue : undefined,
      });
    },
  };
};
