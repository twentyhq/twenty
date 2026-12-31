import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { PermissionFlagType } from 'twenty-shared/constants';
import { type InputJsonSchema } from 'twenty-shared/logic-function';

export type StandardEventMetadataDefinition = {
  universalIdentifier: string;
  // Stored in ClickHouse rows, so it cannot change
  logName: string;
  label: MessageDescriptor;
  description: MessageDescriptor;
  icon: string;
  schema: InputJsonSchema;
  // What it takes to start a trigger from it, unset when it cannot: record events have a trigger type of their own
  triggerPermissionFlag?: PermissionFlagType;
};

const defineStandardEventMetadata = <
  const TDefinitions extends Record<string, StandardEventMetadataDefinition>,
>(
  definitions: TDefinitions,
): TDefinitions => definitions;

const RECORD_EVENT_SCHEMA = {
  type: 'object',
  properties: {
    objectMetadataId: { type: 'string', label: 'Object ID' },
    recordId: { type: 'string', label: 'Record ID' },
    before: { label: 'Before' },
    after: { label: 'After' },
    diff: { label: 'Changes' },
    updatedFields: { label: 'Updated fields' },
  },
  required: ['objectMetadataId', 'recordId'] as (
    | 'objectMetadataId'
    | 'recordId'
  )[],
  additionalProperties: true as const,
} satisfies InputJsonSchema;

export const STANDARD_EVENT_METADATA_DEFINITIONS = defineStandardEventMetadata({
  recordCreated: {
    universalIdentifier: '20202020-e7e4-4a1c-9b3d-000000000001',
    logName: 'Object Record Created',
    label: msg({ message: `Record created`, context: 'eventMetadata.label' }),
    description: msg({
      message: `A record was created on any object`,
      context: 'eventMetadata.description',
    }),
    icon: 'IconCirclePlus',
    schema: RECORD_EVENT_SCHEMA,
  },
  recordUpdated: {
    universalIdentifier: '20202020-e7e4-4a1c-9b3d-000000000002',
    logName: 'Object Record Updated',
    label: msg({ message: `Record updated`, context: 'eventMetadata.label' }),
    description: msg({
      message: `A record was updated on any object`,
      context: 'eventMetadata.description',
    }),
    icon: 'IconEditCircle',
    schema: RECORD_EVENT_SCHEMA,
  },
  recordDeleted: {
    universalIdentifier: '20202020-e7e4-4a1c-9b3d-000000000003',
    logName: 'Object Record Deleted',
    label: msg({ message: `Record deleted`, context: 'eventMetadata.label' }),
    description: msg({
      message: `A record was moved to trash on any object`,
      context: 'eventMetadata.description',
    }),
    icon: 'IconTrash',
    schema: RECORD_EVENT_SCHEMA,
  },
  recordRestored: {
    universalIdentifier: '20202020-e7e4-4a1c-9b3d-000000000004',
    logName: 'Object Record Restored',
    label: msg({
      message: `Record restored`,
      context: 'eventMetadata.label',
    }),
    description: msg({
      message: `A record was restored from trash on any object`,
      context: 'eventMetadata.description',
    }),
    icon: 'IconRestore',
    schema: RECORD_EVENT_SCHEMA,
  },
  recordDestroyed: {
    universalIdentifier: '20202020-e7e4-4a1c-9b3d-000000000005',
    logName: 'Object Record Destroyed',
    label: msg({
      message: `Record destroyed`,
      context: 'eventMetadata.label',
    }),
    description: msg({
      message: `A record was permanently deleted on any object`,
      context: 'eventMetadata.description',
    }),
    icon: 'IconTrashX',
    schema: RECORD_EVENT_SCHEMA,
  },
  recordUpserted: {
    universalIdentifier: '20202020-e7e4-4a1c-9b3d-000000000006',
    logName: 'Object Record Upserted',
    label: msg({
      message: `Record created or updated`,
      context: 'eventMetadata.label',
    }),
    description: msg({
      message: `A record was created, or updated when it already existed, on any object`,
      context: 'eventMetadata.description',
    }),
    icon: 'IconRefresh',
    schema: RECORD_EVENT_SCHEMA,
  },
  authSession: {
    universalIdentifier: '20202020-e7e4-4a1c-9b3d-000000000007',
    logName: 'AuthSession',
    triggerPermissionFlag: PermissionFlagType.SECURITY,
    label: msg({
      message: `Sign-in and sessions`,
      context: 'eventMetadata.label',
    }),
    description: msg({
      message: `A member signed in or out, or a session was revoked`,
      context: 'eventMetadata.description',
    }),
    icon: 'IconLogin',
    schema: {
      type: 'object',
      properties: {
        actorUserId: { type: 'string', label: 'User ID' },
        action: {
          type: 'string',
          label: 'Action',
          enum: ['user_signed_in', 'user_signed_out', 'session_revoked'],
        },
        message: { type: 'string', label: 'Message' },
      },
      required: ['action'],
    },
  },
  impersonation: {
    universalIdentifier: '20202020-e7e4-4a1c-9b3d-000000000008',
    logName: 'Impersonation',
    triggerPermissionFlag: PermissionFlagType.SECURITY,
    label: msg({ message: `Impersonation`, context: 'eventMetadata.label' }),
    description: msg({
      message: `Someone requested, started or ended the impersonation of a member`,
      context: 'eventMetadata.description',
    }),
    icon: 'IconSpy',
    schema: {
      type: 'object',
      properties: {
        actorUserId: { type: 'string', label: 'Impersonated by' },
        level: {
          type: 'string',
          label: 'Level',
          enum: ['server', 'workspace'],
        },
        action: {
          type: 'string',
          label: 'Action',
          enum: [
            'attempt',
            'attempted',
            'issued',
            'ended',
            'login_token_attempt',
            'login_token_generated',
            'login_token_failed',
            'token_exchange_attempt',
            'token_exchange_success',
            'token_exchange_failed',
          ],
        },
        message: { type: 'string', label: 'Message' },
      },
      required: ['level', 'action'],
    },
  },
  serverAdminAccessChanged: {
    universalIdentifier: '20202020-e7e4-4a1c-9b3d-000000000009',
    logName: 'ServerAdminAccessChanged',
    triggerPermissionFlag: PermissionFlagType.SECURITY,
    label: msg({
      message: `Server administrator access updated`,
      context: 'eventMetadata.label',
    }),
    description: msg({
      message: `A member's access to server administration changed`,
      context: 'eventMetadata.description',
    }),
    icon: 'IconServer',
    schema: {
      type: 'object',
      properties: {
        actorUserId: { type: 'string', label: 'Changed by' },
        targetUserId: { type: 'string', label: 'User ID' },
        canAccessFullAdminPanel: {
          type: 'boolean',
          label: 'Can access the admin panel',
        },
        canImpersonate: { type: 'boolean', label: 'Can impersonate' },
        message: { type: 'string', label: 'Message' },
      },
      required: ['targetUserId', 'canAccessFullAdminPanel', 'canImpersonate'],
    },
  },
  applicationRegistrationVariableUpdated: {
    universalIdentifier: '20202020-e7e4-4a1c-9b3d-00000000000a',
    logName: 'ApplicationRegistrationVariableUpdated',
    triggerPermissionFlag: PermissionFlagType.SECURITY,
    label: msg({
      message: `App server variable updated`,
      context: 'eventMetadata.label',
    }),
    description: msg({
      message: `A server variable of an app changed. Its value is never included`,
      context: 'eventMetadata.description',
    }),
    icon: 'IconKey',
    schema: {
      type: 'object',
      properties: {
        actorUserId: { type: 'string', label: 'Changed by' },
        applicationRegistrationId: {
          type: 'string',
          label: 'App registration ID',
        },
        variableId: { type: 'string', label: 'Variable ID' },
        key: { type: 'string', label: 'Variable' },
        isSecret: { type: 'boolean', label: 'Secret' },
        changes: { label: 'Changes' },
        source: {
          type: 'string',
          label: 'Changed from',
          enum: ['adminPanel', 'workspace', 'application'],
        },
        callingApplicationId: { type: 'string', label: 'Calling app ID' },
      },
      required: [
        'applicationRegistrationId',
        'variableId',
        'key',
        'isSecret',
        'changes',
        'source',
      ],
    },
  },
  userSignedUp: {
    universalIdentifier: '20202020-e7e4-4a1c-9b3d-00000000000b',
    logName: 'User Signup',
    triggerPermissionFlag: PermissionFlagType.SECURITY,
    label: msg({
      message: `Member signed up`,
      context: 'eventMetadata.label',
    }),
    description: msg({
      message: `Someone created their account`,
      context: 'eventMetadata.description',
    }),
    icon: 'IconUserPlus',
    schema: {
      type: 'object',
      properties: {
        actorUserId: { type: 'string', label: 'User ID' },
      },
    },
  },
  userEmailChanged: {
    universalIdentifier: '20202020-e7e4-4a1c-9b3d-00000000000c',
    logName: 'UserEmailChanged',
    triggerPermissionFlag: PermissionFlagType.SECURITY,
    label: msg({ message: `Email changed`, context: 'eventMetadata.label' }),
    description: msg({
      message: `A member confirmed a new email address`,
      context: 'eventMetadata.description',
    }),
    icon: 'IconMail',
    schema: {
      type: 'object',
      properties: {
        actorUserId: { type: 'string', label: 'User ID' },
        previousEmail: { type: 'string', label: 'Previous email' },
        newEmail: { type: 'string', label: 'New email' },
      },
      required: ['previousEmail', 'newEmail'],
    },
  },
  customDomainActivated: {
    universalIdentifier: '20202020-e7e4-4a1c-9b3d-00000000000d',
    logName: 'Custom Domain Activated',
    triggerPermissionFlag: PermissionFlagType.SECURITY,
    label: msg({
      message: `Custom domain activated`,
      context: 'eventMetadata.label',
    }),
    description: msg({
      message: `The custom domain of the workspace became active`,
      context: 'eventMetadata.description',
    }),
    icon: 'IconWorld',
    schema: { type: 'object', properties: {} },
  },
  customDomainDeactivated: {
    universalIdentifier: '20202020-e7e4-4a1c-9b3d-00000000000e',
    logName: 'Custom Domain Deactivated',
    triggerPermissionFlag: PermissionFlagType.SECURITY,
    label: msg({
      message: `Custom domain deactivated`,
      context: 'eventMetadata.label',
    }),
    description: msg({
      message: `The custom domain of the workspace stopped being active`,
      context: 'eventMetadata.description',
    }),
    icon: 'IconWorld',
    schema: { type: 'object', properties: {} },
  },
  workspaceDataExportRequested: {
    universalIdentifier: '20202020-e7e4-4a1c-9b3d-00000000000f',
    logName: 'WorkspaceDataExportRequested',
    triggerPermissionFlag: PermissionFlagType.SECURITY,
    label: msg({
      message: `Data export requested`,
      context: 'eventMetadata.label',
    }),
    description: msg({
      message: `A member requested an export of the workspace data`,
      context: 'eventMetadata.description',
    }),
    icon: 'IconDatabaseExport',
    schema: {
      type: 'object',
      properties: {
        exportId: { type: 'string', label: 'Export ID' },
        actorUserId: { type: 'string', label: 'Requested by' },
      },
      required: ['exportId', 'actorUserId'],
    },
  },
  paymentReceived: {
    universalIdentifier: '20202020-e7e4-4a1c-9b3d-000000000010',
    logName: 'Payment Received',
    triggerPermissionFlag: PermissionFlagType.SECURITY,
    label: msg({
      message: `Payment received`,
      context: 'eventMetadata.label',
    }),
    description: msg({
      message: `A payment for the workspace succeeded`,
      context: 'eventMetadata.description',
    }),
    icon: 'IconCreditCard',
    schema: {
      type: 'object',
      properties: {
        amountPaid: {
          type: 'number',
          label: 'Amount paid',
          description: 'In the smallest unit of the currency, such as cents',
        },
      },
      required: ['amountPaid'],
    },
  },
  webhookDelivered: {
    universalIdentifier: '20202020-e7e4-4a1c-9b3d-000000000011',
    logName: 'Webhook Response',
    triggerPermissionFlag: PermissionFlagType.SECURITY,
    label: msg({
      message: `Webhook delivered`,
      context: 'eventMetadata.label',
    }),
    description: msg({
      message: `A webhook was called, whether or not the endpoint accepted it`,
      context: 'eventMetadata.description',
    }),
    icon: 'IconWebhook',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'number', label: 'Status code' },
        success: { type: 'boolean', label: 'Success' },
        url: { type: 'string', label: 'Endpoint URL' },
        webhookId: { type: 'string', label: 'Webhook ID' },
        eventName: { type: 'string', label: 'Event' },
        error: { type: 'string', label: 'Error' },
      },
      required: ['success', 'url', 'webhookId', 'eventName'],
    },
  },
});
