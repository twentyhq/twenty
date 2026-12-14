import { type useRender } from '@base-ui/react/use-render';

import { type ChipsComboboxSelection } from './ChipsComboboxSelection';

export type ChipsComboboxRootProps = useRender.ComponentProps<'div'> & {
  chipKeys: string[];
  onRemoveChips?: (chipKeys: string[]) => void;
  selection?: ChipsComboboxSelection | null;
  onSelectionChange?: (selection: ChipsComboboxSelection | null) => void;
  getSelectionAnnouncement?: (selectedChipKeys: string[]) => string;
  getRemovalAnnouncement?: (removedChipKeys: string[]) => string;
  disabled?: boolean;
  readOnly?: boolean;
};
