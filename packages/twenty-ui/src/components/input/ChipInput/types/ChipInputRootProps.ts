import { type useRender } from '@base-ui/react/use-render';

export type ChipInputRootProps = useRender.ComponentProps<'div'> & {
  chipKeys: string[];
  onRemoveChips: (chipKeys: string[]) => void;
  getSelectionAnnouncement?: (selectedChipKeys: string[]) => string;
  getRemovalAnnouncement?: (removedChipKeys: string[]) => string;
  disabled?: boolean;
  readOnly?: boolean;
};
