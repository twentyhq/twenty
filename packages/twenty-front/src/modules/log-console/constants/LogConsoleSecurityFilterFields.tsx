import { msg, t } from '@lingui/core/macro';
import {
  IconBuildingSkyscraper,
  IconCreditCard,
  IconDatabaseExport,
  IconKey,
  IconLogin2,
  IconMail,
  IconServer,
  IconSpy,
  IconTimelineEvent,
  IconUserPlus,
  IconWorld,
} from 'twenty-ui/icon';

import { LOG_CONSOLE_ACTOR_FILTER_FIELD } from '@/log-console/constants/LogConsoleActorFilterField';
import { type LogConsoleFilterField } from '@/log-console/types/LogConsoleFilterField';
import { doNotTranslate } from 'twenty-shared/i18n';

export const LOG_CONSOLE_SECURITY_FILTER_FIELDS: LogConsoleFilterField[] = [
  {
    id: 'event',
    label: msg`Event`,
    Icon: IconTimelineEvent,
    serverField: 'event',
    getOptions: () => [
      {
        label: t`Sessions`,
        values: ['AuthSession'],
        startIcon: <IconLogin2 />,
      },
      {
        label: t`Impersonation`,
        values: [doNotTranslate('Impersonation')],
        startIcon: <IconSpy />,
      },
      {
        label: t`Signed up`,
        values: [doNotTranslate('User Signup')],
        startIcon: <IconUserPlus />,
      },
      {
        label: t`Email changed`,
        values: ['UserEmailChanged'],
        startIcon: <IconMail />,
      },
      {
        label: t`Custom domain`,
        values: doNotTranslate([
          'Custom Domain Activated',
          'Custom Domain Deactivated',
        ]),
        startIcon: <IconWorld />,
      },
      {
        label: t`Server administrator access updated`,
        values: ['ServerAdminAccessChanged'],
        startIcon: <IconServer />,
      },
      {
        label: t`App server variable updated`,
        values: [doNotTranslate('ApplicationRegistrationVariableUpdated')],
        startIcon: <IconKey />,
      },
      {
        label: t`Data export requested`,
        values: [doNotTranslate('WorkspaceDataExportRequested')],
        startIcon: <IconDatabaseExport />,
      },
      {
        label: t`Workspace created`,
        values: [doNotTranslate('Workspace Created')],
        startIcon: <IconBuildingSkyscraper />,
      },
      {
        label: t`Payment received`,
        values: [doNotTranslate('Payment Received')],
        startIcon: <IconCreditCard />,
      },
    ],
  },
  LOG_CONSOLE_ACTOR_FILTER_FIELD,
];
