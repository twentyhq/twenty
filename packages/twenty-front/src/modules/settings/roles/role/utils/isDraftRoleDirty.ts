import { type RoleManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { getRoleManifestToSave } from '@/settings/roles/role/utils/getRoleManifestToSave';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const isDraftRoleDirty = ({
  draftRole,
  savedRole,
}: {
  draftRole: RoleManifest;
  savedRole: RoleManifest | undefined;
}): boolean =>
  !isDefined(savedRole) ||
  !isDeeplyEqual(
    getRoleManifestToSave(draftRole),
    getRoleManifestToSave(savedRole),
  );
