import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { isNonEmptyString } from '@sniptt/guards';
import { isNonEmptyArray } from 'twenty-shared/utils';

// Past events can hold values of options removed since, which would otherwise render as nothing.
export const getTimelineSelectOptionsWithRemovedValues = ({
  options,
  diffValue,
}: {
  options: FieldMetadataItemOption[];
  diffValue: unknown;
}): FieldMetadataItemOption[] => {
  const diffValues = Array.isArray(diffValue) ? diffValue : [diffValue];
  const optionValues = new Set(options.map((option) => option.value));

  const removedValues = [
    ...new Set(
      diffValues.filter(
        (value): value is string =>
          isNonEmptyString(value) && !optionValues.has(value),
      ),
    ),
  ];

  if (!isNonEmptyArray(removedValues)) {
    return options;
  }

  const removedValueOptions: FieldMetadataItemOption[] = removedValues.map(
    (value, index) => ({
      id: `removed-option-${value}`,
      label: value,
      value,
      position: options.length + index,
      color: 'gray',
    }),
  );

  return [...options, ...removedValueOptions];
};
