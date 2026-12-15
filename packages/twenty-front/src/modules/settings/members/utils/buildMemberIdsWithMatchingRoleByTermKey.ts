import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import { normalizeSearchText } from 'twenty-ui/utilities';

export const buildMemberIdsWithMatchingRoleByTermKey = ({
  roles,
  searchTerms,
}: {
  roles: RoleWithPartialMembers[];
  searchTerms: string[];
}) =>
  searchTerms
    .map((term) =>
      roles
        .filter((role) => normalizeSearchText(role.label).includes(term))
        .flatMap((role) => role.workspaceMembers.map((member) => member.id))
        .join(','),
    )
    .join('|');
