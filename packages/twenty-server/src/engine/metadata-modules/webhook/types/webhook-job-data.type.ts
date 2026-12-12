import { type EncryptedString } from 'src/engine/core-modules/secret-encryption/branded-strings/encrypted-string.type';
import { type MetadataEvent } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/metadata-event.type';

type WebhookJobBase = {
  targetUrl: string;
  eventName: string;
  workspaceId: string;
  webhookId: string;
  eventDate: Date;
  userId?: string;
  apiKeyId?: string;
  secret?: EncryptedString;
};

export type CallWebhookJobData = WebhookJobBase & {
  eventId: string;
  objectMetadata: { id: string; nameSingular: string };
  workspaceMemberId?: string;
  applicationId?: string;
  // oxlint-disable-next-line typescript/no-explicit-any
  record: any;
  updatedFields?: string[];
};

export type CallMetadataWebhookJobData = WebhookJobBase & {
  event: MetadataEvent;
};

export type WebhookJobData = CallWebhookJobData | CallMetadataWebhookJobData;
