import { type useRender } from '@base-ui/react/use-render';

import { type ChipInputSelection } from './ChipInputSelection';

export type ChipInputRootProps = useRender.ComponentProps<'div'> & {
  chipKeys: string[];
  onRemoveChips?: (chipKeys: string[]) => void;
  selection?: ChipInputSelection | null;
  onSelectionChange?: (selection: ChipInputSelection | null) => void;
  getSelectionAnnouncement?: (selectedChipKeys: string[]) => string;
  getRemovalAnnouncement?: (removedChipKeys: string[]) => string;
  disabled?: boolean;
  readOnly?: boolean;
};
