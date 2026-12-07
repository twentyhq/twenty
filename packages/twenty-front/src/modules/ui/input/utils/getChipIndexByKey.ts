import { isDefined } from 'twenty-shared/utils';

type GetChipIndexByKeyArgs = {
  chipKeys: string[];
  chipKey: string | undefined;
};

export const getChipIndexByKey = ({
  chipKeys,
  chipKey,
}: GetChipIndexByKeyArgs): number | null => {
  if (!isDefined(chipKey)) {
    return null;
  }

  const chipIndex = chipKeys.indexOf(chipKey);

  return chipIndex === -1 ? null : chipIndex;
};
