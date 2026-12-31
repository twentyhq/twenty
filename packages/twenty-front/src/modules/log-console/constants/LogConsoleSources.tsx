import { msg, plural, t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { AppPath } from 'twenty-shared/types';
import {
  getAppPath,
  getUrlHostnameOrThrow,
  isDefined,
  isValidUrl,
} from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import {
  IconAddressBook,
  IconAlertCircle,
  IconAlertTriangle,
  IconApps,
  IconArrowUpRight,
  IconBox,
  IconBrandTypescript,
  IconClock,
  IconCoins,
  IconEye,
  IconGauge,
  IconHistory,
  IconKey,
  IconLink,
  IconMail,
  IconStatusChange,
  IconSum,
  IconTerminal,
  IconUsers,
  IconVersions,
  IconWebhook,
} from 'twenty-ui/icon';
import { Status, Tag } from 'twenty-ui/primitives/data-display';

import { LogConsoleCredits } from '@/log-console/components/LogConsoleCredits';
import { LogConsoleMemberChip } from '@/log-console/components/LogConsoleMemberChip';
import { LogConsoleRecordChangeDetail } from '@/log-console/components/LogConsoleRecordChangeDetail';
import { LogConsoleWebhookEndpointLink } from '@/log-console/components/LogConsoleWebhookEndpointLink';
import { LOG_CONSOLE_ACTOR_FILTER_FIELD } from '@/log-console/constants/LogConsoleActorFilterField';
import { LOG_CONSOLE_APPLICATION_LOG_APP_COLUMN } from '@/log-console/constants/LogConsoleApplicationLogAppColumn';
import { LOG_CONSOLE_APPLICATION_LOG_COLUMNS } from '@/log-console/constants/LogConsoleApplicationLogColumns';
import { LOG_CONSOLE_APPLICATION_LOG_FILTER_FIELDS } from '@/log-console/constants/LogConsoleApplicationLogFilterFields';
import { LOG_CONSOLE_FUNCTION_RUN_COLUMNS } from '@/log-console/constants/LogConsoleFunctionRunColumns';
import { LOG_CONSOLE_FUNCTION_RUN_STATUSES } from '@/log-console/constants/LogConsoleFunctionRunStatuses';
import { LOG_CONSOLE_LEVELS } from '@/log-console/constants/LogConsoleLevels';
import { LOG_CONSOLE_PAGE_VIEW_COLUMNS } from '@/log-console/constants/LogConsolePageViewColumns';
import { LOG_CONSOLE_RECORD_ACTIONS } from '@/log-console/constants/LogConsoleRecordActions';
import { LOG_CONSOLE_RECORD_CHANGE_ACTOR_COLUMN } from '@/log-console/constants/LogConsoleRecordChangeActorColumn';
import { LOG_CONSOLE_RECORD_CHANGE_COLUMNS } from '@/log-console/constants/LogConsoleRecordChangeColumns';
import { LOG_CONSOLE_RECORD_CHANGE_FILTER_FIELDS } from '@/log-console/constants/LogConsoleRecordChangeFilterFields';
import { LOG_CONSOLE_SECURITY_COLUMNS } from '@/log-console/constants/LogConsoleSecurityColumns';
import { LOG_CONSOLE_SECURITY_FILTER_FIELDS } from '@/log-console/constants/LogConsoleSecurityFilterFields';
import { LOG_CONSOLE_USAGE_EVENT_COLUMNS } from '@/log-console/constants/LogConsoleUsageEventColumns';
import { LOG_CONSOLE_WEBHOOK_COLUMNS } from '@/log-console/constants/LogConsoleWebhookColumns';
import { type LogConsoleDetailField } from '@/log-console/types/LogConsoleDetailField';
import { type LogConsoleSource } from '@/log-console/types/LogConsoleSource';
import { getLogConsoleApplicationLogEventIcon } from '@/log-console/utils/getLogConsoleApplicationLogEventIcon';
import { getLogConsoleFunctionRunDuration } from '@/log-console/utils/getLogConsoleFunctionRunDuration';
import { getLogConsoleRecordLabel } from '@/log-console/utils/getLogConsoleRecordLabel';
import { getLogConsoleSecurityEvent } from '@/log-console/utils/getLogConsoleSecurityEvent';
import { FocusedPaneNavigatorProvider } from '@/pane-page/components/FocusedPaneNavigatorProvider';
import { getApplicationLogFunctionOrEventLabel } from '@/settings/application-monitoring/utils/getApplicationLogFunctionOrEventLabel';
import { getApplicationLogSourceLabel } from '@/settings/application-monitoring/utils/getApplicationLogSourceLabel';
import { getUsageOperationTypeLabel } from '@/settings/usage/utils/getUsageOperationTypeLabel';
import { NavigationButton } from '@/ui/input/components/NavigationButton';
import {
  EventLogFilterOperand,
  EventLogTable,
} from '~/generated-metadata/graphql';
import { formatNumber } from '@/localization/utils/formatNumber';

const TIME_DETAIL_FIELD: LogConsoleDetailField = {
  label: msg`Time`,
  Icon: IconClock,
  renderValue: (_entry, { formattedTimestamp }) => formattedTimestamp,
};

export const LOG_CONSOLE_SOURCES: LogConsoleSource[] = [
  {
    id: 'record-changes',
    label: msg`Record changes`,
    Icon: IconAddressBook,
    table: EventLogTable.OBJECT_EVENT,
    filterFields: LOG_CONSOLE_RECORD_CHANGE_FILTER_FIELDS,
    requiresAuditLogs: false,
    columns: LOG_CONSOLE_RECORD_CHANGE_COLUMNS,
    detailFields: [
      {
        label: msg`Action`,
        Icon: IconHistory,
        renderValue: (entry) => {
          const action = LOG_CONSOLE_RECORD_ACTIONS[entry.event];

          return isDefined(action) ? (
            <Status color={action.color}>{t(action.label)}</Status>
          ) : null;
        },
      },
      TIME_DETAIL_FIELD,
      {
        label: msg`Actor`,
        Icon: IconUsers,
        renderValue: (entry) =>
          LOG_CONSOLE_RECORD_CHANGE_ACTOR_COLUMN.renderCell(entry),
      },
      {
        label: msg`Object`,
        Icon: IconBox,
        renderValue: (_entry, { objectMetadataItem }) =>
          objectMetadataItem?.labelPlural,
      },
    ],
    idFields: [
      { label: msg`Record ID`, getId: (entry) => entry.recordId },
      { label: msg`User ID`, getId: (entry) => entry.userId },
    ],
    getCountLabel: ({ count, formattedCount }) =>
      plural(count, {
        one: `${formattedCount} change`,
        other: `${formattedCount} changes`,
      }),
    getDetailTitle: (entry, { objectMetadataItem }) =>
      getLogConsoleRecordLabel({ entry, objectMetadataItem }),
    renderDetailContent: (entry) => (
      <FocusedPaneNavigatorProvider>
        <LogConsoleRecordChangeDetail entry={entry} />
      </FocusedPaneNavigatorProvider>
    ),
  },
  {
    id: 'security',
    label: msg`Security`,
    Icon: IconKey,
    table: EventLogTable.WORKSPACE_EVENT,
    fieldFilters: [
      {
        field: 'event',
        operand: EventLogFilterOperand.IS,
        values: doNotTranslate([
          'AuthSession',
          'Impersonation',
          'ServerAdminAccessChanged',
          'ApplicationRegistrationVariableUpdated',
          'User Signup',
          'UserEmailChanged',
          'Custom Domain Activated',
          'Custom Domain Deactivated',
          'WorkspaceDataExportRequested',
          'Workspace Created',
          'Payment Received',
        ]),
      },
    ],
    filterFields: LOG_CONSOLE_SECURITY_FILTER_FIELDS,
    requiresAuditLogs: true,
    columns: LOG_CONSOLE_SECURITY_COLUMNS,
    detailFields: [
      {
        label: msg`Event`,
        Icon: IconHistory,
        renderValue: (entry) => {
          const securityEvent = getLogConsoleSecurityEvent(entry);

          return isDefined(securityEvent) ? (
            <Tag color={securityEvent.color}>{t(securityEvent.label)}</Tag>
          ) : null;
        },
      },
      TIME_DETAIL_FIELD,
      {
        label: msg`Actor`,
        Icon: IconUsers,
        renderValue: (entry) => (
          <LogConsoleMemberChip
            userId={entry.userId}
            isImpersonator={entry.event === 'Impersonation'}
          />
        ),
      },
      {
        label: msg`Previous email`,
        Icon: IconMail,
        renderValue: (entry) => entry.properties?.previousEmail,
      },
      {
        label: msg`New email`,
        Icon: IconMail,
        renderValue: (entry) => entry.properties?.newEmail,
      },
    ],
    idFields: [
      { label: msg`User ID`, getId: (entry) => entry.userId },
      { label: msg`Variable`, getId: (entry) => entry.properties?.key },
      {
        label: msg`App registration ID`,
        getId: (entry) => entry.properties?.applicationRegistrationId,
      },
      { label: msg`Export ID`, getId: (entry) => entry.properties?.exportId },
    ],
    getSeverity: (entry) => getLogConsoleSecurityEvent(entry)?.severity,
    getDetailTitle: (entry) => {
      const securityEvent = getLogConsoleSecurityEvent(entry);

      return isDefined(securityEvent) ? t(securityEvent.label) : entry.event;
    },
  },
  {
    id: 'app-logs',
    label: msg`App logs`,
    Icon: IconTerminal,
    getDetailIcon: (entry) => getLogConsoleApplicationLogEventIcon(entry.event),
    table: EventLogTable.APPLICATION_LOG,
    filterFields: LOG_CONSOLE_APPLICATION_LOG_FILTER_FIELDS,
    requiresAuditLogs: false,
    columns: LOG_CONSOLE_APPLICATION_LOG_COLUMNS,
    detailFields: [
      {
        label: msg`Level`,
        Icon: IconAlertTriangle,
        renderValue: (entry) => {
          const level = LOG_CONSOLE_LEVELS[entry.properties?.level];

          return isDefined(level) ? (
            <Tag color={level.color}>{t(level.label)}</Tag>
          ) : null;
        },
      },
      {
        label: msg`Source`,
        Icon: IconApps,
        renderValue: (entry) => {
          const sourceLabel = getApplicationLogSourceLabel(
            entry.properties?.source ?? '',
          );

          return isDefined(sourceLabel) ? t(sourceLabel) : null;
        },
      },
      {
        label: msg`Error code`,
        Icon: IconAlertCircle,
        renderValue: (entry) =>
          isNonEmptyString(entry.properties?.errorCode)
            ? entry.properties.errorCode
            : null,
      },
      {
        label: msg`Version`,
        Icon: IconVersions,
        renderValue: (entry) =>
          isNonEmptyString(entry.properties?.applicationVersion)
            ? entry.properties.applicationVersion
            : null,
      },
      TIME_DETAIL_FIELD,
      {
        label: msg`App`,
        Icon: IconApps,
        renderValue: (entry) =>
          LOG_CONSOLE_APPLICATION_LOG_APP_COLUMN.renderCell(entry),
      },
    ],
    idFields: [
      {
        label: msg`Execution`,
        Icon: IconTerminal,
        getId: (entry) => entry.properties?.executionId,
      },
    ],
    getSeverity: (entry) =>
      LOG_CONSOLE_LEVELS[entry.properties?.level]?.severity,
    getDetailTitle: (entry) =>
      getApplicationLogFunctionOrEventLabel({
        logicFunctionName: entry.event,
        source: entry.properties?.source ?? '',
      }),
  },
  {
    id: 'function-runs',
    label: msg`Function runs`,
    Icon: IconBrandTypescript,
    table: EventLogTable.WORKSPACE_EVENT,
    fieldFilters: [
      {
        field: 'event',
        operand: EventLogFilterOperand.IS,
        values: [doNotTranslate('Logic Function Executed')],
      },
    ],
    requiresAuditLogs: true,
    columns: LOG_CONSOLE_FUNCTION_RUN_COLUMNS,
    detailFields: [
      {
        label: msg`Status`,
        Icon: IconStatusChange,
        renderValue: (entry) => {
          const status =
            LOG_CONSOLE_FUNCTION_RUN_STATUSES[entry.properties?.status];

          return isDefined(status) ? (
            <Tag color={status.color}>{t(status.label)}</Tag>
          ) : null;
        },
      },
      TIME_DETAIL_FIELD,
      {
        label: msg`Duration`,
        Icon: IconGauge,
        renderValue: (entry) => getLogConsoleFunctionRunDuration(entry),
      },
      {
        label: msg`Error`,
        Icon: IconAlertCircle,
        renderValue: (entry) => entry.properties?.errorType,
      },
    ],
    idFields: [
      {
        label: msg`Function ID`,
        getId: (entry) => entry.properties?.functionId,
      },
    ],
    getSeverity: (entry) =>
      LOG_CONSOLE_FUNCTION_RUN_STATUSES[entry.properties?.status]?.severity,
    getCountLabel: ({ count, formattedCount }) =>
      plural(count, {
        one: `${formattedCount} run`,
        other: `${formattedCount} runs`,
      }),
    getDetailTitle: (entry) => entry.properties?.functionName ?? entry.event,
  },
  {
    id: 'webhooks',
    label: msg`Webhooks`,
    Icon: IconWebhook,
    table: EventLogTable.WORKSPACE_EVENT,
    fieldFilters: [
      {
        field: 'event',
        operand: EventLogFilterOperand.IS,
        values: [doNotTranslate('Webhook Response')],
      },
    ],
    requiresAuditLogs: true,
    columns: LOG_CONSOLE_WEBHOOK_COLUMNS,
    detailFields: [
      {
        label: msg`Status`,
        Icon: IconStatusChange,
        renderValue: (entry) => (
          <Tag color={entry.properties?.success ? 'green' : 'red'}>
            {entry.properties?.status ?? t`Network error`}
          </Tag>
        ),
      },
      TIME_DETAIL_FIELD,
      {
        label: msg`Event`,
        Icon: IconWebhook,
        renderValue: (entry) => entry.properties?.eventName,
      },
      {
        label: msg`Endpoint URL`,
        Icon: IconLink,
        renderValue: (entry) =>
          isNonEmptyString(entry.properties?.url) ? (
            <LogConsoleWebhookEndpointLink url={entry.properties.url} />
          ) : null,
      },
    ],
    idFields: [
      { label: msg`Webhook ID`, getId: (entry) => entry.properties?.webhookId },
    ],
    getSeverity: (entry) => (entry.properties?.success ? undefined : 'error'),
    getDetailTitle: (entry) => {
      const url = entry.properties?.url ?? '';

      return `${entry.properties?.eventName} → ${isValidUrl(url) ? getUrlHostnameOrThrow(url) : url}`;
    },
    renderDetailContent: (entry) => (
      <NavigationButton
        size="sm"
        startIcon={<IconArrowUpRight />}
        to={getAppPath(AppPath.WebhookShowPage, {
          webhookId: entry.properties?.webhookId,
        })}
        style={{ alignSelf: 'flex-start' }}
      >
        {t`Open webhook`}
      </NavigationButton>
    ),
  },
  {
    id: 'page-views',
    label: msg`Page views`,
    Icon: IconEye,
    table: EventLogTable.PAGEVIEW,
    filterFields: [{ ...LOG_CONSOLE_ACTOR_FILTER_FIELD, label: msg`Member` }],
    requiresAuditLogs: true,
    columns: LOG_CONSOLE_PAGE_VIEW_COLUMNS,
    detailFields: [
      TIME_DETAIL_FIELD,
      {
        label: msg`Member`,
        Icon: IconUsers,
        renderValue: (entry) => <LogConsoleMemberChip userId={entry.userId} />,
      },
    ],
    idFields: [
      { label: msg`User ID`, getId: (entry) => entry.userId },
      {
        label: msg`Session ID`,
        getId: (entry) => entry.properties?.sessionId,
      },
    ],
    getCountLabel: ({ count, formattedCount }) =>
      plural(count, {
        one: `${formattedCount} page view`,
        other: `${formattedCount} page views`,
      }),
    getDetailTitle: (entry) => entry.properties?.pathname ?? entry.event,
  },
  {
    id: 'usage',
    label: msg`Usage`,
    Icon: IconGauge,
    table: EventLogTable.USAGE_EVENT,
    requiresAuditLogs: true,
    columns: LOG_CONSOLE_USAGE_EVENT_COLUMNS,
    detailFields: [
      TIME_DETAIL_FIELD,
      {
        label: msg`Spender`,
        Icon: IconUsers,
        renderValue: (entry) => (
          <LogConsoleMemberChip userWorkspaceId={entry.userId} />
        ),
      },
      {
        label: msg`Quantity`,
        Icon: IconSum,
        renderValue: (entry) => formatNumber(entry.properties?.quantity),
      },
      {
        label: msg`Usage`,
        Icon: IconCoins,
        renderValue: (entry) => (
          <LogConsoleCredits
            creditsUsedMicro={entry.properties?.creditsUsedMicro}
          />
        ),
      },
    ],
    idFields: [
      { label: msg`User workspace ID`, getId: (entry) => entry.userId },
    ],
    getCountLabel: ({ count, formattedCount }) =>
      plural(count, {
        one: `${formattedCount} usage event`,
        other: `${formattedCount} usage events`,
      }),
    getDetailTitle: (entry) => {
      const operationTypeLabel = getUsageOperationTypeLabel(
        entry.properties?.operationType,
      );

      return isDefined(operationTypeLabel)
        ? t(operationTypeLabel)
        : (entry.properties?.operationType ?? entry.event);
    },
  },
];
