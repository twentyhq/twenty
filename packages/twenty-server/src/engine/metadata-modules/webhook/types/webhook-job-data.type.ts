import { type AllMetadataName } from 'twenty-shared/metadata';

import {
  type CreateMetadataEvent,
  type MetadataEvent,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/metadata-event.type';

type WebhookJobBase = {
  targetUrl: string;
  eventName: string;
  workspaceId: string;
  webhookId: string;
  eventDate: Date;
  userId?: string;
  apiKeyId?: string;
  secret?: string;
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
  event:
    | MetadataEvent
    | (Omit<CreateMetadataEvent<AllMetadataName>, 'type'> & {
        type: 'updated';
      });
};

export type WebhookJobData = CallWebhookJobData | CallMetadataWebhookJobData;
