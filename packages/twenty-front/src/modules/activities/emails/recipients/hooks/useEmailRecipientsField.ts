import { useMemo, useState } from 'react';

import { type EmailRecipient } from '@/activities/emails/recipients/types/EmailRecipient';
import { formatEmailRecipient } from '@/activities/emails/recipients/utils/formatEmailRecipient';
import { getEmailRecipientKey } from '@/activities/emails/recipients/utils/getEmailRecipientKey';
import { mergeEmailRecipients } from '@/activities/emails/recipients/utils/mergeEmailRecipients';
import { parseEmailRecipients } from '@/activities/emails/recipients/utils/parseEmailRecipients';
import { useChipSelection } from '@/ui/input/hooks/useChipSelection';
import { useChipSelectionKeyDown } from '@/ui/input/hooks/useChipSelectionKeyDown';
import { useChipSelectionNavigation } from '@/ui/input/hooks/useChipSelectionNavigation';
import { toSpliced } from '~/utils/array/toSpliced';

type UseEmailRecipientsFieldArgs = {
  recipients: EmailRecipient[];
  onChange: (recipients: EmailRecipient[]) => void;
};

type ChipFlash = {
  chipKey: string;
  nonce: number;
};

export const useEmailRecipientsField = ({
  recipients,
  onChange,
}: UseEmailRecipientsFieldArgs) => {
  const [inputValue, setInputValue] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [chipFlash, setChipFlash] = useState<ChipFlash | null>(null);

  const isEditing = editingIndex !== null;

  const recipientKeys = useMemo(
    () =>
      recipients.map((recipient) => getEmailRecipientKey(recipient.address)),
    [recipients],
  );

  const {
    chipSelectionAnnouncement,
    selectedChipIndices,
    selectionFocusIndex,
    selectionAnchorIndex,
    clearChipSelection,
    selectChipRange,
    selectChipAtIndex,
    extendChipSelectionToIndex,
    toggleChipSelectionAtIndex,
    removeSelectedChips,
  } = useChipSelection({
    chipKeys: recipientKeys,
    getChipLabel: (chipKey) => {
      const recipient = recipients[recipientKeys.indexOf(chipKey)];

      return recipient?.displayName ?? recipient?.address ?? chipKey;
    },
    onRemoveChipIndices: (chipIndices) => {
      const removedIndices = new Set(chipIndices);

      onChange(
        recipients.filter((_recipient, index) => !removedIndices.has(index)),
      );
    },
  });

  const { moveChipSelection, extendChipSelection } = useChipSelectionNavigation(
    {
      chipKeys: recipientKeys,
      selectionFocusIndex,
      selectionAnchorIndex,
      selectChipRange,
      clearChipSelection,
    },
  );

  const { handleChipSelectionKeyDown } = useChipSelectionKeyDown({
    chipKeys: recipientKeys,
    selectedChipIndices,
    selectionFocusIndex,
    clearChipSelection,
    removeSelectedChips,
    moveChipSelection,
    extendChipSelection,
  });

  const flashChip = (chipKey: string) => {
    setChipFlash((previousFlash) => ({
      chipKey,
      nonce: (previousFlash?.nonce ?? 0) + 1,
    }));
  };

  const addRecipients = (
    addedRecipients: EmailRecipient[],
    replacedIndex: number | null,
  ) => {
    const baseRecipients =
      replacedIndex === null
        ? recipients
        : toSpliced(recipients, replacedIndex, 1);

    const { mergedRecipients, duplicateKeys } = mergeEmailRecipients(
      baseRecipients,
      addedRecipients,
      replacedIndex ?? baseRecipients.length,
    );

    onChange(mergedRecipients);

    const firstDuplicateKey = duplicateKeys[0];
    if (firstDuplicateKey !== undefined) {
      flashChip(firstDuplicateKey);
    }
  };

  const commitRecipients = (committedRecipients: EmailRecipient[]) => {
    if (editingIndex !== null && committedRecipients.length === 0) {
      onChange(toSpliced(recipients, editingIndex, 1));
    } else if (committedRecipients.length > 0) {
      addRecipients(committedRecipients, editingIndex);
    }

    setEditingIndex(null);
    setInputValue('');
  };

  const commitInput = () => {
    commitRecipients(parseEmailRecipients(inputValue));
  };

  const addRecipient = (recipient: EmailRecipient) => {
    commitRecipients([recipient]);
  };

  const beginEditingChip = (chipIndex: number) => {
    setEditingIndex(chipIndex);
    setInputValue(formatEmailRecipient(recipients[chipIndex]));
    clearChipSelection();
  };

  const cancelEditing = () => {
    setEditingIndex(null);
    setInputValue('');
  };

  const removeRecipientAtIndex = (chipIndex: number) => {
    onChange(toSpliced(recipients, chipIndex, 1));
    clearChipSelection();

    if (editingIndex !== null && chipIndex < editingIndex) {
      setEditingIndex(editingIndex - 1);
    }
  };

  return {
    inputValue,
    setInputValue,
    editingIndex,
    isEditing,
    selectedChipIndices,
    selectionFocusIndex,
    chipFlash,
    chipSelectionAnnouncement,
    commitInput,
    addRecipient,
    addRecipients,
    beginEditingChip,
    cancelEditing,
    removeRecipientAtIndex,
    removeSelectedRecipients: removeSelectedChips,
    clearChipSelection,
    selectChipAtIndex,
    extendChipSelectionToIndex,
    toggleChipSelectionAtIndex,
    moveChipSelection,
    extendChipSelection,
    handleChipSelectionKeyDown,
  };
};
