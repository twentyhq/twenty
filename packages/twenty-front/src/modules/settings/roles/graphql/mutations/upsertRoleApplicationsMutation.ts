import { gql } from '@apollo/client';

export const UPSERT_ROLE_APPLICATIONS = gql`
  mutation UpsertRoleApplications(
    $upsertRoleApplicationsInput: UpsertRoleApplicationsInput!
  ) {
    upsertRoleApplications(
      upsertRoleApplicationsInput: $upsertRoleApplicationsInput
    ) {
      id
      roleId
      authorizedApplicationId
      canAccessApplication
      canAccessAllPermissionFlags
    }
  }
`;
