import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const currentWorkspacePathnameState = createAtomState<string>({
  key: 'currentWorkspacePathnameState',
  defaultValue: '',
});
