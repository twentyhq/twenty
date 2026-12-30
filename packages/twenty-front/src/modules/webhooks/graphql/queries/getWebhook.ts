import gql from 'graphql-tag';
import { WEBHOOK_FRAGMENT } from '@/webhooks/graphql/fragments/webhookFragment';

export const GET_WEBHOOK = gql`
  query GetWebhook($id: UUID!) {
    webhook(id: $id) {
      ...WebhookFragment
    }
  }
  ${WEBHOOK_FRAGMENT}
`;
