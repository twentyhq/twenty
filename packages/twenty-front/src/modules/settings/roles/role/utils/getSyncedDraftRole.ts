import { type RoleManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const getSyncedDraftRole = ({
  draftRole,
  initialDraftRole,
  savedRole,
}: {
  draftRole: RoleManifest;
  initialDraftRole: RoleManifest | undefined;
  savedRole: RoleManifest;
}): RoleManifest => {
  const isUninitialized =
    draftRole.universalIdentifier !== savedRole.universalIdentifier;
  const hasNoUnsavedChanges =
    isDefined(initialDraftRole) && isDeeplyEqual(draftRole, initialDraftRole);

  return isUninitialized || hasNoUnsavedChanges ? savedRole : draftRole;
};
