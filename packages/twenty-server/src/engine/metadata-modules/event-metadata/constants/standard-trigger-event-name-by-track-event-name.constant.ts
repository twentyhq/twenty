import { type TrackEventName } from 'src/engine/core-modules/event-logs/emit/events.type';
import { APPLICATION_REGISTRATION_VARIABLE_UPDATED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/application-registration-variable/application-registration-variable-updated';
import { AUTH_SESSION_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/auth-session/auth-session';
import { PAYMENT_RECEIVED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/billing/payment-received';
import { CUSTOM_DOMAIN_ACTIVATED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/custom-domain/custom-domain-activated';
import { CUSTOM_DOMAIN_DEACTIVATED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/custom-domain/custom-domain-deactivated';
import { IMPERSONATION_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/impersonation/impersonation';
import { SERVER_ADMIN_ACCESS_CHANGED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/server-admin/server-admin-access-changed';
import { USER_EMAIL_CHANGED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/user/user-email-changed';
import { USER_SIGNUP_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/user/user-signup';
import { WEBHOOK_RESPONSE_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/webhook/webhook-response';
import { WORKSPACE_DATA_EXPORT_REQUESTED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/workspace-data-export/workspace-data-export-requested';
import { type STANDARD_EVENT_METADATA_DEFINITIONS } from 'src/engine/metadata-modules/event-metadata/constants/standard-event-metadata-definitions.constant';

// Record events are left out: they start triggers through DATABASE_EVENT
export const STANDARD_TRIGGER_EVENT_NAME_BY_TRACK_EVENT_NAME = {
  [APPLICATION_REGISTRATION_VARIABLE_UPDATED_EVENT]:
    'applicationRegistrationVariableUpdated',
  [AUTH_SESSION_EVENT]: 'authSession',
  [PAYMENT_RECEIVED_EVENT]: 'paymentReceived',
  [CUSTOM_DOMAIN_ACTIVATED_EVENT]: 'customDomainActivated',
  [CUSTOM_DOMAIN_DEACTIVATED_EVENT]: 'customDomainDeactivated',
  [IMPERSONATION_EVENT]: 'impersonation',
  [SERVER_ADMIN_ACCESS_CHANGED_EVENT]: 'serverAdminAccessChanged',
  [USER_EMAIL_CHANGED_EVENT]: 'userEmailChanged',
  [USER_SIGNUP_EVENT]: 'userSignedUp',
  [WEBHOOK_RESPONSE_EVENT]: 'webhookDelivered',
  [WORKSPACE_DATA_EXPORT_REQUESTED_EVENT]: 'workspaceDataExportRequested',
} as const satisfies Partial<
  Record<TrackEventName, keyof typeof STANDARD_EVENT_METADATA_DEFINITIONS>
>;
