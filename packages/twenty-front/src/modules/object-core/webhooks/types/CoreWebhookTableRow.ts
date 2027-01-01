import { type WebhookFragmentFragment } from '~/generated-metadata/graphql';

export type CoreWebhookTableRow = Pick<
  WebhookFragmentFragment,
  'id' | 'targetUrl' | 'operations' | 'description' | 'updatedAt'
>;
