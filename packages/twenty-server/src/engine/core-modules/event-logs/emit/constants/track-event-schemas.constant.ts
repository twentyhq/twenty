import { OBJECT_RECORD_CREATED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/object-event/object-record-created';
import { OBJECT_RECORD_DELETED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/object-event/object-record-delete';
import { OBJECT_RECORD_DESTROYED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/object-event/object-record-destroyed';
import { OBJECT_RECORD_RESTORED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/object-event/object-record-restored';
import { OBJECT_RECORD_UPDATED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/object-event/object-record-updated';
import { OBJECT_RECORD_UPSERTED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/object-event/object-record-upserted';
import { APPLICATION_REGISTRATION_VARIABLE_UPDATED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/application-registration-variable/application-registration-variable-updated';
import { AUTH_SESSION_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/auth-session/auth-session';
import { PAYMENT_RECEIVED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/billing/payment-received';
import { CUSTOM_DOMAIN_ACTIVATED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/custom-domain/custom-domain-activated';
import { CUSTOM_DOMAIN_DEACTIVATED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/custom-domain/custom-domain-deactivated';
import { IMPERSONATION_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/impersonation/impersonation';
import { LOGIC_FUNCTION_EXECUTED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/logic-function/logic-function-executed';
import { SERVER_ADMIN_ACCESS_CHANGED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/server-admin/server-admin-access-changed';
import { USER_EMAIL_CHANGED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/user/user-email-changed';
import { USER_SIGNUP_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/user/user-signup';
import { WEBHOOK_RESPONSE_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/webhook/webhook-response';
import { WORKSPACE_DATA_EXPORT_REQUESTED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/workspace-data-export/workspace-data-export-requested';
import { WORKSPACE_CREATED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/workspace/workspace-created';
import { STANDARD_EVENT_METADATA_DEFINITIONS } from 'src/engine/metadata-modules/event-metadata/constants/standard-event-metadata-definitions.constant';
import { defineEventSchemas } from 'src/engine/core-modules/event-logs/emit/utils/define-event-schemas.util';

// Keyed by the names stored in ClickHouse, which predate event types
export const TRACK_EVENT_SCHEMAS = {
  [OBJECT_RECORD_CREATED_EVENT]:
    STANDARD_EVENT_METADATA_DEFINITIONS.recordCreated.schema,
  [OBJECT_RECORD_DELETED_EVENT]:
    STANDARD_EVENT_METADATA_DEFINITIONS.recordDeleted.schema,
  [OBJECT_RECORD_DESTROYED_EVENT]:
    STANDARD_EVENT_METADATA_DEFINITIONS.recordDestroyed.schema,
  [OBJECT_RECORD_RESTORED_EVENT]:
    STANDARD_EVENT_METADATA_DEFINITIONS.recordRestored.schema,
  [OBJECT_RECORD_UPDATED_EVENT]:
    STANDARD_EVENT_METADATA_DEFINITIONS.recordUpdated.schema,
  [OBJECT_RECORD_UPSERTED_EVENT]:
    STANDARD_EVENT_METADATA_DEFINITIONS.recordUpserted.schema,
  [APPLICATION_REGISTRATION_VARIABLE_UPDATED_EVENT]:
    STANDARD_EVENT_METADATA_DEFINITIONS.applicationRegistrationVariableUpdated
      .schema,
  [AUTH_SESSION_EVENT]: STANDARD_EVENT_METADATA_DEFINITIONS.authSession.schema,
  [PAYMENT_RECEIVED_EVENT]:
    STANDARD_EVENT_METADATA_DEFINITIONS.paymentReceived.schema,
  [CUSTOM_DOMAIN_ACTIVATED_EVENT]:
    STANDARD_EVENT_METADATA_DEFINITIONS.customDomainActivated.schema,
  [CUSTOM_DOMAIN_DEACTIVATED_EVENT]:
    STANDARD_EVENT_METADATA_DEFINITIONS.customDomainDeactivated.schema,
  [IMPERSONATION_EVENT]:
    STANDARD_EVENT_METADATA_DEFINITIONS.impersonation.schema,
  [SERVER_ADMIN_ACCESS_CHANGED_EVENT]:
    STANDARD_EVENT_METADATA_DEFINITIONS.serverAdminAccessChanged.schema,
  [USER_EMAIL_CHANGED_EVENT]:
    STANDARD_EVENT_METADATA_DEFINITIONS.userEmailChanged.schema,
  [USER_SIGNUP_EVENT]: STANDARD_EVENT_METADATA_DEFINITIONS.userSignedUp.schema,
  [WEBHOOK_RESPONSE_EVENT]:
    STANDARD_EVENT_METADATA_DEFINITIONS.webhookDelivered.schema,
  [WORKSPACE_DATA_EXPORT_REQUESTED_EVENT]:
    STANDARD_EVENT_METADATA_DEFINITIONS.workspaceDataExportRequested.schema,
  ...defineEventSchemas({
    [WORKSPACE_CREATED_EVENT]: { type: 'object', properties: {} },
    [LOGIC_FUNCTION_EXECUTED_EVENT]: {
      type: 'object',
      properties: {
        duration: { type: 'number' },
        status: { type: 'string', enum: ['IDLE', 'SUCCESS', 'ERROR'] },
        errorType: { type: 'string' },
        functionId: { type: 'string' },
        functionName: { type: 'string' },
      },
      required: ['duration', 'status', 'functionId', 'functionName'],
    },
  }),
};
