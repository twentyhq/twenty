import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const unauthorizedApplicationIdsSelector = createAtomSelector<
  Set<string>
>({
  key: 'unauthorizedApplicationIdsSelector',
  get: ({ get }) =>
    new Set(get(currentUserWorkspaceState)?.unauthorizedApplicationIds ?? []),
});
