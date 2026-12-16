import { type SettingsFormAiListItem } from 'twenty-shared/ai';
import { isTagColor } from 'twenty-shared/utils';

import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { convertBulkTextToOptions } from '@/settings/data-model/fields/forms/select/utils/convertBulkTextToOptions';

export const convertSettingsFormAiListToSelectOptions = ({
  items,
  currentOptions,
}: {
  items: SettingsFormAiListItem[];
  currentOptions: FieldMetadataItemOption[];
}): FieldMetadataItemOption[] =>
  convertBulkTextToOptions({
    text: items.map(({ label }) => label).join('\n'),
    currentOptions,
  }).map((option) => {
    const color = items.find(
      ({ label }) => label.trim().toLowerCase() === option.label.toLowerCase(),
    )?.color;

    return isTagColor(color) ? { ...option, color } : option;
  });
