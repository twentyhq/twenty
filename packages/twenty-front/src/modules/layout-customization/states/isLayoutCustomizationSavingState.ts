import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const isLayoutCustomizationSavingState = createAtomState<boolean>({
  key: 'isLayoutCustomizationSavingState',
  defaultValue: false,
});
