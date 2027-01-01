import { isDefined } from 'twenty-shared/utils';
import { inboxRecentThreadIdsState } from '@/inbox/states/inboxRecentThreadIdsState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { permissionFlagMapSelector } from '@/settings/roles/states/permissionFlagMapSelector';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const inboxRecentThreadsLoadingSelector = createAtomSelector<boolean>({
  key: 'inboxRecentThreadsLoadingSelector',
  get: ({ get }) =>
    !isDefined(get(inboxRecentThreadIdsState)) &&
    get(permissionFlagMapSelector)[PermissionFlagType.AI] &&
    get(currentWorkspaceState)?.activationStatus !==
      WorkspaceActivationStatus.SUSPENDED,
});
