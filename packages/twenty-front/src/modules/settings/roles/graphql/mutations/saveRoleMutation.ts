import { ROLE_FRAGMENT } from '@/settings/roles/graphql/fragments/roleFragment';
import { gql } from '@apollo/client';

export const SAVE_ROLE = gql`
  ${ROLE_FRAGMENT}
  mutation SaveRole($role: RoleManifest!) {
    saveRole(role: $role) {
      ...RoleFragment
    }
  }
`;
