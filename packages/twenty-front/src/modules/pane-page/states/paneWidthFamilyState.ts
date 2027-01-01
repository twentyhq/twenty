import { type PanePosition } from '@/pane-page/types/PanePosition';
import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const paneWidthFamilyState = createAtomFamilyState<
  number | null,
  PanePosition
>({
  key: 'pane-page/paneWidthFamilyState',
  defaultValue: null,
});
