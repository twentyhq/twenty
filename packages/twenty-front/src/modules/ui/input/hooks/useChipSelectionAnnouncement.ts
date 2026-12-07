import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { type ChipSelection } from '@/ui/input/types/ChipSelection';

type UseChipSelectionAnnouncementArgs = {
  getChipLabel: (chipKey: string) => string;
};

export const useChipSelectionAnnouncement = ({
  getChipLabel,
}: UseChipSelectionAnnouncementArgs) => {
  const { t } = useLingui();
  const [chipSelectionAnnouncement, setChipSelectionAnnouncement] =
    useState('');

  const describeChips = (chipKeys: string[]) => {
    const count = chipKeys.length;

    return count === 1 ? getChipLabel(chipKeys[0]) : t`${count} recipients`;
  };

  const describeSelection = (chipSelection: ChipSelection | null) => {
    if (!isDefined(chipSelection)) {
      return '';
    }

    const selectedChips = describeChips(chipSelection.keys);

    return t`${selectedChips} selected. Press Backspace to remove.`;
  };

  const announceChipSelection = (chipSelection: ChipSelection | null) => {
    setChipSelectionAnnouncement(describeSelection(chipSelection));
  };

  const announceChipRemoval = ({
    removedChipKeys,
    nextChipSelection,
  }: {
    removedChipKeys: string[];
    nextChipSelection: ChipSelection | null;
  }) => {
    const removedChips = describeChips(removedChipKeys);

    setChipSelectionAnnouncement(
      [t`${removedChips} removed.`, describeSelection(nextChipSelection)]
        .filter(isNonEmptyString)
        .join(' '),
    );
  };

  return {
    chipSelectionAnnouncement,
    announceChipSelection,
    announceChipRemoval,
  };
};
