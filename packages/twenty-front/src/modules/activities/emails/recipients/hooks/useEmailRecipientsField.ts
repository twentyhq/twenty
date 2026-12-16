import { useMemo, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { type ChipsComboboxSelection } from 'twenty-ui/primitives/input';

import { type EmailRecipient } from '@/activities/emails/recipients/types/EmailRecipient';
import { formatEmailRecipient } from '@/activities/emails/recipients/utils/formatEmailRecipient';
import { getEmailRecipientKey } from '@/activities/emails/recipients/utils/getEmailRecipientKey';
import { mergeEmailRecipients } from '@/activities/emails/recipients/utils/mergeEmailRecipients';
import { parseEmailRecipients } from '@/activities/emails/recipients/utils/parseEmailRecipients';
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
  const [chipSelection, setChipSelection] =
    useState<ChipsComboboxSelection | null>(null);
  const [chipFlash, setChipFlash] = useState<ChipFlash | null>(null);

  const isEditing = editingIndex !== null;

  const recipientKeys = useMemo(
    () =>
      recipients.map((recipient) => getEmailRecipientKey(recipient.address)),
    [recipients],
  );

  const selectedChipIndices = useMemo(() => {
    const selectedKeys = new Set(chipSelection?.keys);

    return recipientKeys.reduce<number[]>((indices, recipientKey, index) => {
      if (selectedKeys.has(recipientKey)) {
        indices.push(index);
      }

      return indices;
    }, []);
  }, [chipSelection, recipientKeys]);

  const focusedChipIndex = isDefined(chipSelection)
    ? recipientKeys.indexOf(chipSelection.focusKey)
    : -1;
  const selectionFocusIndex = focusedChipIndex === -1 ? null : focusedChipIndex;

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
    setChipSelection(null);
  };

  const cancelEditing = () => {
    setEditingIndex(null);
    setInputValue('');
  };

  const removeRecipientsByKeys = (removedRecipientKeys: string[]) => {
    const removedKeys = new Set(removedRecipientKeys);

    onChange(
      recipients.filter((_recipient, index) => {
        const recipientKey = recipientKeys[index];

        return !isDefined(recipientKey) || !removedKeys.has(recipientKey);
      }),
    );

    if (isDefined(editingIndex)) {
      const removedBeforeEditedChip = recipientKeys
        .slice(0, editingIndex)
        .filter((recipientKey) => removedKeys.has(recipientKey)).length;

      setEditingIndex(editingIndex - removedBeforeEditedChip);
    }
  };

  const removeRecipientAtIndex = (chipIndex: number) => {
    const recipientKey = recipientKeys[chipIndex];

    if (isDefined(recipientKey)) {
      removeRecipientsByKeys([recipientKey]);
    }

    setChipSelection(null);
  };

  return {
    inputValue,
    setInputValue,
    editingIndex,
    isEditing,
    recipientKeys,
    chipSelection,
    setChipSelection,
    selectedChipIndices,
    selectionFocusIndex,
    chipFlash,
    commitInput,
    addRecipient,
    addRecipients,
    beginEditingChip,
    cancelEditing,
    removeRecipientAtIndex,
    removeRecipientsByKeys,
  };
};
