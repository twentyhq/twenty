import { type AlloApiKeyInfo } from 'src/logic-functions/types/allo-api-key-info.type';
import { type AlloWebhook } from 'src/logic-functions/types/allo-webhook.type';

export type AlloApiClient = {
  getApiKeyInfo: () => Promise<AlloApiKeyInfo>;
  listWebhooks: () => Promise<AlloWebhook[]>;
  getWebhookSigningSecret: (webhookId: string) => Promise<string | null>;
  createWebhook: (input: {
    url: string;
    topics: string[];
  }) => Promise<{ id: string; signingSecret: string }>;
  deleteWebhook: (webhookId: string) => Promise<void>;
};
