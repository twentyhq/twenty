import { isWorkspaceUiScale } from 'twenty-shared/workspace';

import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const persistedWorkspaceUiScaleState = createAtomState<string | null>({
  key: 'persistedWorkspaceUiScaleState',
  defaultValue: null,
  useLocalStorage: true,
  localStorageOptions: { getOnInit: true },
  validateInitFn: (uiScale) => isWorkspaceUiScale(uiScale),
});
