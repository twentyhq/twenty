import { useLingui } from '@lingui/react/macro';

type UseRecipientChipAnnouncementsArgs = {
  getChipLabel: (chipKey: string) => string;
};

export const useRecipientChipAnnouncements = ({
  getChipLabel,
}: UseRecipientChipAnnouncementsArgs) => {
  const { t } = useLingui();

  const describeChips = (chipKeys: string[]) => {
    const count = chipKeys.length;

    return count === 1 ? getChipLabel(chipKeys[0]) : t`${count} recipients`;
  };

  const getSelectionAnnouncement = (selectedChipKeys: string[]) => {
    const selectedChips = describeChips(selectedChipKeys);

    return t`${selectedChips} selected. Press Backspace to remove.`;
  };

  const getRemovalAnnouncement = (removedChipKeys: string[]) => {
    const removedChips = describeChips(removedChipKeys);

    return t`${removedChips} removed.`;
  };

  return { getSelectionAnnouncement, getRemovalAnnouncement };
};
