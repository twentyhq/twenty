import { useState } from 'react';

import { Avatar } from '@ui/primitives/data-display/Avatar/Avatar';

import { ChipsCombobox } from '../ChipsCombobox';
import { type ChipsComboboxExampleChip } from './ChipsComboboxExampleChip';

const DEFAULT_CHIPS: ChipsComboboxExampleChip[] = [
  { key: 'jane', label: 'Jane Austen' },
  { key: 'phil', label: 'Phil Schiler' },
  { key: 'jony', label: 'Jony Ive' },
];

type ChipsComboboxExampleProps = {
  initialChips?: ChipsComboboxExampleChip[];
  disabled?: boolean;
  isReadOnly?: boolean;
  onRemoveChips?: (chipKeys: string[]) => void;
};

export const ChipsComboboxExample = ({
  initialChips = DEFAULT_CHIPS,
  disabled = false,
  isReadOnly = false,
  onRemoveChips,
}: ChipsComboboxExampleProps) => {
  const [chips, setChips] = useState(initialChips);

  const getLabels = (chipKeys: string[]) =>
    chips
      .filter(({ key }) => chipKeys.includes(key))
      .map(({ label }) => label)
      .join(', ');

  return (
    <ChipsCombobox.Root
      aria-label="Recipients"
      chipKeys={chips.map(({ key }) => key)}
      disabled={disabled}
      readOnly={isReadOnly}
      onRemoveChips={(removedChipKeys) => {
        setChips((currentChips) =>
          currentChips.filter(({ key }) => !removedChipKeys.includes(key)),
        );
        onRemoveChips?.(removedChipKeys);
      }}
      getSelectionAnnouncement={(selectedChipKeys) =>
        `${getLabels(selectedChipKeys)} selected. Press Backspace to remove.`
      }
      getRemovalAnnouncement={(removedChipKeys) =>
        `${getLabels(removedChipKeys)} removed.`
      }
    >
      {chips.map(({ key, label, isInvalid }) => (
        <ChipsCombobox.Chip
          key={key}
          chipKey={key}
          isInvalid={isInvalid}
          removeLabel={`Remove ${label}`}
          startElement={
            isInvalid ? undefined : (
              <Avatar name={label} colorSeed={key} size="sm" shape="circle" />
            )
          }
        >
          {label}
        </ChipsCombobox.Chip>
      ))}
      {!isReadOnly && (
        <ChipsCombobox.Input aria-label="Add people" placeholder="Add people" />
      )}
    </ChipsCombobox.Root>
  );
};
