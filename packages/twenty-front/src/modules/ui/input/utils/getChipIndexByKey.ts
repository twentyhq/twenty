import { isDefined } from 'twenty-shared/utils';

export const getChipIndexByKey = (
  chipKeys: string[],
  chipKey: string | undefined,
): number | null => {
  if (!isDefined(chipKey)) {
    return null;
  }

  const chipIndex = chipKeys.indexOf(chipKey);

  return chipIndex === -1 ? null : chipIndex;
};
