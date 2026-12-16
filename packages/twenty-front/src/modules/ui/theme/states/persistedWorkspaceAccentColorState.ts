import {
  isWorkspaceAccentColor,
  type WorkspaceAccentColor,
} from 'twenty-shared/workspace';

import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const persistedWorkspaceAccentColorState =
  createAtomState<WorkspaceAccentColor | null>({
    key: 'persistedWorkspaceAccentColorState',
    defaultValue: null,
    useLocalStorage: true,
    localStorageOptions: { getOnInit: true },
    validateInitFn: (accentColor) => isWorkspaceAccentColor(accentColor),
  });
