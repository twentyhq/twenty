import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const currentPageLayoutPathnameState = createAtomState<string>({
  key: 'currentPageLayoutPathnameState',
  defaultValue: '',
});
