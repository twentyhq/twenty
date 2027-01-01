import gql from 'graphql-tag';

export const GET_WEBHOOK_ROLES = gql`
  query GetWebhookRoles {
    getRoles {
      id
      label
      icon
      canBeAssignedToApiKeys
    }
  }
`;
