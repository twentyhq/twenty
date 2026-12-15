import { type SettingsFormAiListItem } from 'twenty-shared/ai';
import { isDefined, isTagColor } from 'twenty-shared/utils';

import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { convertBulkTextToOptions } from '@/settings/data-model/fields/forms/select/utils/convertBulkTextToOptions';
import { keepDefaultSelectOptionsActive } from '@/settings/data-model/fields/forms/select/utils/keepDefaultSelectOptionsActive';

export const convertSettingsFormAiListToSelectOptions = ({
  items,
  currentOptions,
  nonRemovableOptionIds,
  isDefaultOptionValue,
}: {
  items: SettingsFormAiListItem[];
  currentOptions: FieldMetadataItemOption[];
  nonRemovableOptionIds?: ReadonlySet<string>;
  isDefaultOptionValue: (
    optionValue: FieldMetadataItemOption['value'],
  ) => boolean;
}): FieldMetadataItemOption[] => {
  const renamedOptions = currentOptions.map((option) => {
    const item = items.find(({ value }) => value === option.value);

    return isDefined(item) ? { ...option, label: item.label.trim() } : option;
  });

  return keepDefaultSelectOptionsActive({
    options: convertBulkTextToOptions({
      text: items.map(({ label }) => label).join('\n'),
      currentOptions: renamedOptions,
      nonRemovableOptionIds,
    }),
    isDefaultOptionValue,
  }).map((option) => {
    const color = items.find(
      ({ label }) => label.trim().toLowerCase() === option.label.toLowerCase(),
    )?.color;

    return isTagColor(color) ? { ...option, color } : option;
  });
};
