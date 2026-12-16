import { isDefined } from 'twenty-shared/utils';

import { type PaneContextValue } from '@/pane-page/types/PaneContextValue';

export const isOutsideFocusedPane = (pane: PaneContextValue | null) =>
  isDefined(pane) && !pane.isFocused();
