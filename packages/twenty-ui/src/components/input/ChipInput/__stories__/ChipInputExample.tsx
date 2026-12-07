import { useState } from 'react';

import { Avatar } from '@ui/primitives/data-display/Avatar/Avatar';

import { ChipInput } from '../ChipInput';
import { type ChipInputExampleChip } from './ChipInputExampleChip';

const DEFAULT_CHIPS: ChipInputExampleChip[] = [
  { key: 'jane', label: 'Jane Austen' },
  { key: 'phil', label: 'Phil Schiler' },
  { key: 'jony', label: 'Jony Ive' },
];

type ChipInputExampleProps = {
  initialChips?: ChipInputExampleChip[];
  disabled?: boolean;
  isReadOnly?: boolean;
  onRemoveChips?: (chipKeys: string[]) => void;
};

export const ChipInputExample = ({
  initialChips = DEFAULT_CHIPS,
  disabled = false,
  isReadOnly = false,
  onRemoveChips,
}: ChipInputExampleProps) => {
  const [chips, setChips] = useState(initialChips);

  const getLabels = (chipKeys: string[]) =>
    chips
      .filter(({ key }) => chipKeys.includes(key))
      .map(({ label }) => label)
      .join(', ');

  return (
    <ChipInput.Root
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
        <ChipInput.Chip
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
        </ChipInput.Chip>
      ))}
      {!isReadOnly && (
        <ChipInput.Input aria-label="Add people" placeholder="Add people" />
      )}
    </ChipInput.Root>
  );
};
