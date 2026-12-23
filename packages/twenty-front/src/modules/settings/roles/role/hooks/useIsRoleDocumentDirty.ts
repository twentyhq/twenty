import { useRoleDocumentMetadata } from '@/settings/roles/role/hooks/useRoleDocumentMetadata';
import { getRoleDocument } from '@/settings/roles/role/utils/getRoleDocument';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import { isDefined } from 'twenty-shared/utils';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const useIsRoleDocumentDirty = ({
  role,
  initialRole,
}: {
  role: RoleWithPartialMembers;
  initialRole: RoleWithPartialMembers | undefined;
}): boolean => {
  const metadata = useRoleDocumentMetadata();

  if (!isDefined(initialRole)) {
    return true;
  }

  return !isDeeplyEqual(
    getRoleDocument({ role, metadata }),
    getRoleDocument({ role: initialRole, metadata }),
  );
};
