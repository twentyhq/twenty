import { type useRender } from '@base-ui/react/use-render';

import { type ChipProps } from '@ui/primitives/data-display/Chip/types/ChipProps';

export type ChipsComboboxChipProps = Omit<
  useRender.ComponentProps<'div'>,
  'color'
> &
  Pick<ChipProps, 'startElement' | 'maxWidth'> & {
    chipKey: string;
    removeLabel?: string;
    isInvalid?: boolean;
    selectOnClick?: boolean;
  };
