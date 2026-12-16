import { isDefined, isFieldMetadataOptionActive } from 'twenty-shared/utils';

import { computeOptionValueFromLabel } from '@/object-metadata/utils/computeOptionValueFromLabel';
import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { createSelectOptionLookup } from '@/settings/data-model/fields/forms/select/utils/createSelectOptionLookup';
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
  const unlistedOptions = createSelectOptionLookup(currentOptions);

  for (const label of parsedBulkTextOptions) {
    const matchingOption = unlistedOptions.find({
      label,
      value: computeOptionValueFromLabel(label),
    });

    if (!isDefined(matchingOption)) {
      listedOptions.push(generateNewSelectOption(listedOptions, label));
      continue;
    }

    unlistedOptions.remove(matchingOption);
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
