import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { type ThemeColor } from 'twenty-ui/theme';

import { type LogConsoleSeverity } from '@/log-console/types/LogConsoleSeverity';
import { type EventLogRecord } from '~/generated-metadata/graphql';

export const getLogConsoleSecurityEvent = (
  entry: EventLogRecord,
):
  | {
      label: MessageDescriptor;
      color: ThemeColor;
      severity?: LogConsoleSeverity;
    }
  | undefined => {
  switch (entry.properties?.action ?? entry.event) {
    case 'user_signed_in':
      return { label: msg`Signed in`, color: 'blue' };
    case 'user_signed_out':
      return { label: msg`Logged out`, color: 'gray' };
    case 'session_revoked':
      return { label: msg`Session revoked`, color: 'orange' };
    case 'attempt':
    case 'attempted':
    case 'login_token_attempt':
    case 'login_token_generated':
    case 'token_exchange_attempt':
      return {
        label: msg`Impersonation requested`,
        color: 'orange',
      };
    case 'token_exchange_success':
    case 'issued':
      return {
        label: msg`Impersonation started`,
        color: 'orange',
      };
    case 'ended':
      return {
        label: msg`Impersonation ended`,
        color: 'orange',
      };
    case 'login_token_failed':
    case 'token_exchange_failed':
      return {
        label: msg`Impersonation failed`,
        color: 'red',
        severity: 'error',
      };
    case 'User Signup':
      return { label: msg`Signed up`, color: 'green' };
    case 'UserEmailChanged':
      return {
        label: msg`Email changed`,
        color: 'orange',
        severity: 'warning',
      };
    case 'Custom Domain Activated':
      return {
        label: msg`Custom domain activated`,
        color: 'turquoise',
      };
    case 'Custom Domain Deactivated':
      return {
        label: msg`Custom domain deactivated`,
        color: 'orange',
      };
    case 'ServerAdminAccessChanged':
      return {
        label: msg`Server administrator access updated`,
        color: 'orange',
        severity: 'warning',
      };
    case 'ApplicationRegistrationVariableUpdated':
      return {
        label: msg`App server variable updated`,
        color: 'orange',
        severity: 'warning',
      };
    case 'WorkspaceDataExportRequested':
      return {
        label: msg`Data export requested`,
        color: 'orange',
        severity: 'warning',
      };
    case 'Workspace Created':
      return { label: msg`Workspace created`, color: 'green' };
    case 'Payment Received':
      return { label: msg`Payment received`, color: 'green' };
    default:
      return undefined;
  }
};
