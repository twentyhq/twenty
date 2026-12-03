import { gql } from '@apollo/client';

export const GET_ROLES_BYPASSING_CHANNEL_VISIBILITY = gql`
  query RolesBypassingChannelVisibility {
    rolesBypassingChannelVisibility {
      messages {
        isAdminRoleIncluded
        otherRoleCount
      }
      calendarEvents {
        isAdminRoleIncluded
        otherRoleCount
      }
    }
  }
`;
