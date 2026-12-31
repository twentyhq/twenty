import gql from 'graphql-tag';
import { WEBHOOK_FRAGMENT } from '@/webhooks/graphql/fragments/webhookFragment';

export const CREATE_WEBHOOK = gql`
  mutation CreateWebhook($input: CreateWebhookInput!) {
    createWebhook(input: $input) {
      ...WebhookFragment
    }
  }
  ${WEBHOOK_FRAGMENT}
`;
