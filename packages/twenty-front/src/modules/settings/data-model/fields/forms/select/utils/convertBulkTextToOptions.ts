import { isDefined, isFieldMetadataOptionActive } from 'twenty-shared/utils';

import { computeOptionValueFromLabel } from '@/object-metadata/utils/computeOptionValueFromLabel';
import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { findMatchingSelectOption } from '@/settings/data-model/fields/forms/select/utils/findMatchingSelectOption';
import { generateNewSelectOption } from '@/settings/data-model/fields/forms/select/utils/generateNewSelectOption';
import { parseSelectOptionLabelsFromText } from '@/settings/data-model/fields/forms/select/utils/parseSelectOptionLabelsFromText';

export const convertBulkTextToOptions = ({
  text,
  currentOptions,
  nonRemovableOptionIds = new Set(),
}: {
  text: string;
  currentOptions: FieldMetadataItemOption[];
  nonRemovableOptionIds?: ReadonlySet<string>;
}): FieldMetadataItemOption[] => {
  const parsedBulkTextOptions = parseSelectOptionLabelsFromText(text).filter(
    (line, index, lines) =>
      lines.findIndex(
        (otherLine) => otherLine.toLowerCase() === line.toLowerCase(),
      ) === index,
  );

  const listedOptions: FieldMetadataItemOption[] = [];

  for (const label of parsedBulkTextOptions) {
    const unlistedOptions = currentOptions.filter(
      (option) => !listedOptions.some(({ id }) => id === option.id),
    );
    const matchingOption = findMatchingSelectOption({
      options: unlistedOptions,
      label,
      value: computeOptionValueFromLabel(label),
    });

    if (!isDefined(matchingOption)) {
      listedOptions.push(generateNewSelectOption(listedOptions, label));
      continue;
    }

    const { isActive: _isActive, ...activeOption } = matchingOption;

    listedOptions.push(
      activeOption.label.toLowerCase() === label.toLowerCase()
        ? activeOption
        : { ...activeOption, label },
    );
  }

  const listedOptionIds = new Set(listedOptions.map(({ id }) => id));
  // The text lists only active options, so unlisted ones that cannot be dropped stay inactive.
  const unlistedInactiveOptions = currentOptions
    .filter(
      (option) =>
        !listedOptionIds.has(option.id) &&
        (!isFieldMetadataOptionActive(option) ||
          nonRemovableOptionIds.has(option.id)),
    )
    .map((option) => ({ ...option, isActive: false }));

  return [...listedOptions, ...unlistedInactiveOptions].map(
    (option, position) => ({ ...option, position }),
  );
};
