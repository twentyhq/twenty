import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const isSettingsOpenedFromNavigationMenuState = createAtomState<boolean>(
  {
    key: 'isSettingsOpenedFromNavigationMenuState',
    defaultValue: false,
  },
);
