import { isDefined } from 'twenty-shared/utils';

import { getIconPickerSearchScore } from '@/ui/input/utils/getIconPickerSearchScore';

export const getIconPickerMatchingIconKeys = ({
  iconKeys,
  search,
  selectedIconKey,
}: {
  iconKeys: string[];
  search: string;
  selectedIconKey?: string;
}) => {
  const matchingIconKeys = iconKeys
    .map((iconKey) => ({
      iconKey,
      score: getIconPickerSearchScore({ iconKey, search }),
    }))
    .filter(({ score }) => score > 0)
    .sort((first, second) => second.score - first.score)
    .map(({ iconKey }) => iconKey);

  if (
    !isDefined(selectedIconKey) ||
    !matchingIconKeys.includes(selectedIconKey)
  ) {
    return matchingIconKeys;
  }

  return [
    selectedIconKey,
    ...matchingIconKeys.filter((iconKey) => iconKey !== selectedIconKey),
  ];
};
