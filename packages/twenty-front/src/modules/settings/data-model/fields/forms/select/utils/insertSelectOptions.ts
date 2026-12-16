import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { splitSelectOptionsByIsActive } from '@/settings/data-model/fields/forms/select/utils/splitSelectOptionsByIsActive';

export const insertSelectOptions = ({
  options,
  newOptions,
  afterOptionId,
}: {
  options: FieldMetadataItemOption[];
  newOptions: FieldMetadataItemOption[];
  afterOptionId?: string;
}): FieldMetadataItemOption[] => {
  const { activeOptions, inactiveOptions } =
    splitSelectOptionsByIsActive(options);
  const afterOptionIndex = activeOptions.findIndex(
    ({ id }) => id === afterOptionId,
  );
  const insertionIndex =
    afterOptionIndex === -1 ? activeOptions.length : afterOptionIndex + 1;

  return [
    ...activeOptions.slice(0, insertionIndex),
    ...newOptions,
    ...activeOptions.slice(insertionIndex),
    ...inactiveOptions,
  ].map((option, position) => ({ ...option, position }));
};
