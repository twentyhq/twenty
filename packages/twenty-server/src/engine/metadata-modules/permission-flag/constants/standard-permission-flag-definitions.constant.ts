import { msg } from '@lingui/core/macro';
import {
  getGrantingPermissionFlagType,
  type ItemPermissionFlagType,
  type TwentyPermissionFlag,
} from 'twenty-shared/application';
import {
  ItemPermissionFlag,
  PERMISSION_FLAG_TYPE_BY_ITEM_PERMISSION_FLAG,
  PermissionFlagType,
  TOOL_PERMISSION_FLAGS,
  TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { type PermissionFlagEntity } from 'src/engine/metadata-modules/permission-flag/permission-flag.entity';
import { i18nLabel } from 'src/engine/workspace-manager/twenty-standard-application/utils/i18n-label.util';

type PermissionFlagRelevance = Required<
  Pick<
    PermissionFlagEntity,
    'isRelevantForUsers' | 'isRelevantForAgents' | 'isRelevantForApiKeys'
  >
>;

export type StandardPermissionFlagDefinition = Pick<
  PermissionFlagEntity,
  'universalIdentifier' | 'label' | 'description' | 'icon' | 'permissionType'
> &
  PermissionFlagRelevance & {
    key: TwentyPermissionFlag;
    position: number;
  };

const RELEVANT_FOR_EVERYONE: PermissionFlagRelevance = {
  isRelevantForUsers: true,
  isRelevantForAgents: true,
  isRelevantForApiKeys: true,
};

const RELEVANT_FOR_USERS_ONLY: PermissionFlagRelevance = {
  isRelevantForUsers: true,
  isRelevantForAgents: false,
  isRelevantForApiKeys: false,
};

const RELEVANT_FOR_USERS_AND_API_KEYS: PermissionFlagRelevance = {
  isRelevantForUsers: true,
  isRelevantForAgents: false,
  isRelevantForApiKeys: true,
};

type StandardPermissionFlag = Pick<
  StandardPermissionFlagDefinition,
  'key' | 'label' | 'description' | 'icon'
> &
  PermissionFlagRelevance;

// In display order
const BROAD_PERMISSION_FLAGS: (StandardPermissionFlag & {
  key: PermissionFlagType;
})[] = [
  {
    key: PermissionFlagType.API_KEYS_AND_WEBHOOKS,
    label: i18nLabel(
      msg({ message: 'Developers', context: 'permissionFlag.label' }),
    ),
    description: i18nLabel(
      msg({
        message: 'Manage API keys, webhooks, and apps',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconCode',
    ...RELEVANT_FOR_EVERYONE,
  },
  {
    key: PermissionFlagType.WORKSPACE,
    label: i18nLabel(
      msg({ message: 'Workspace', context: 'permissionFlag.label' }),
    ),
    description: i18nLabel(
      msg({
        message: 'Set global workspace preferences',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconSettings',
    ...RELEVANT_FOR_EVERYONE,
  },
  {
    key: PermissionFlagType.WORKSPACE_MEMBERS,
    label: i18nLabel(
      msg({ message: 'Users', context: 'permissionFlag.label' }),
    ),
    description: i18nLabel(
      msg({
        message: 'Add or remove users',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconUsers',
    ...RELEVANT_FOR_EVERYONE,
  },
  {
    key: PermissionFlagType.ROLES,
    label: i18nLabel(
      msg({ message: 'Roles', context: 'permissionFlag.label' }),
    ),
    description: i18nLabel(
      msg({
        message: 'Define user roles and access levels',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconLock',
    ...RELEVANT_FOR_EVERYONE,
  },
  {
    key: PermissionFlagType.DATA_MODEL,
    label: i18nLabel(
      msg({ message: 'Data Model', context: 'permissionFlag.label' }),
    ),
    description: i18nLabel(
      msg({
        message: 'Edit data structure and fields',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconHierarchy',
    ...RELEVANT_FOR_EVERYONE,
  },
  {
    key: PermissionFlagType.SECURITY,
    label: i18nLabel(
      msg({ message: 'Security', context: 'permissionFlag.label' }),
    ),
    description: i18nLabel(
      msg({
        message: 'Manage security policies',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconKey',
    ...RELEVANT_FOR_EVERYONE,
  },
  {
    key: PermissionFlagType.WORKFLOWS,
    label: i18nLabel(
      msg({ message: 'Workflows', context: 'permissionFlag.label' }),
    ),
    description: i18nLabel(
      msg({
        message: 'Manage workflows',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconSettingsAutomation',
    ...RELEVANT_FOR_EVERYONE,
  },
  {
    key: PermissionFlagType.SSO_BYPASS,
    label: i18nLabel(
      msg({ message: 'SSO Bypass', context: 'permissionFlag.label' }),
    ),
    description: i18nLabel(
      msg({
        message: 'Log in with another method when single sign-on is required',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconShield',
    ...RELEVANT_FOR_USERS_ONLY,
  },
  {
    key: PermissionFlagType.IMPERSONATE,
    label: i18nLabel(
      msg({ message: 'Impersonate', context: 'permissionFlag.label' }),
    ),
    description: i18nLabel(
      msg({
        message: 'Impersonate workspace users',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconSpy',
    ...RELEVANT_FOR_USERS_ONLY,
  },
  {
    key: PermissionFlagType.APPLICATIONS,
    label: i18nLabel(
      msg({ message: 'Workspace Apps', context: 'permissionFlag.label' }),
    ),
    description: i18nLabel(
      msg({
        message: 'Install and manage workspace apps',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconApps',
    ...RELEVANT_FOR_EVERYONE,
  },
  {
    key: PermissionFlagType.MARKETPLACE_APPS,
    label: i18nLabel(
      msg({ message: 'Marketplace Apps', context: 'permissionFlag.label' }),
    ),
    description: i18nLabel(
      msg({
        message: 'Browse and install marketplace apps',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconShoppingBag',
    ...RELEVANT_FOR_EVERYONE,
  },
  {
    key: PermissionFlagType.LAYOUTS,
    label: i18nLabel(
      msg({ message: 'Layouts', context: 'permissionFlag.label' }),
    ),
    description: i18nLabel(
      msg({
        message: 'Customize page layouts and UI structure',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconAppWindow',
    ...RELEVANT_FOR_EVERYONE,
  },
  {
    key: PermissionFlagType.BILLING,
    label: i18nLabel(
      msg({ message: 'Billing', context: 'permissionFlag.label' }),
    ),
    description: i18nLabel(
      msg({
        message: 'Manage billing and subscriptions',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconCreditCard',
    ...RELEVANT_FOR_USERS_ONLY,
  },
  {
    key: PermissionFlagType.AI_SETTINGS,
    label: i18nLabel(msg({ message: 'AI', context: 'permissionFlag.label' })),
    description: i18nLabel(
      msg({
        message: 'Create and configure AI agents',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconSparkles',
    ...RELEVANT_FOR_EVERYONE,
  },
  {
    key: PermissionFlagType.READ_PRIVATE_CHANNELS,
    label: i18nLabel(
      msg({
        message: 'Read Private Channel Info',
        context: 'permissionFlag.label',
      }),
    ),
    description: i18nLabel(
      msg({
        message:
          "Read the address, owner and account status of every member's channels, not their messages or events",
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconAt',
    ...RELEVANT_FOR_EVERYONE,
  },
  {
    key: PermissionFlagType.AI,
    label: i18nLabel(
      msg({ message: 'Ask AI', context: 'permissionFlag.label' }),
    ),
    description: i18nLabel(
      msg({
        message: 'Chat with AI agents and use AI features',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconSparkles',
    ...RELEVANT_FOR_USERS_AND_API_KEYS,
  },
  {
    key: PermissionFlagType.UPLOAD_FILE,
    label: i18nLabel(
      msg({ message: 'Upload Files', context: 'permissionFlag.label' }),
    ),
    description: i18nLabel(
      msg({
        message: 'Upload files and attachments',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconFileUpload',
    ...RELEVANT_FOR_USERS_AND_API_KEYS,
  },
  {
    key: PermissionFlagType.DOWNLOAD_FILE,
    label: i18nLabel(
      msg({ message: 'Download Files', context: 'permissionFlag.label' }),
    ),
    description: i18nLabel(
      msg({
        message: 'Download files and attachments',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconDownload',
    ...RELEVANT_FOR_USERS_AND_API_KEYS,
  },
  {
    key: PermissionFlagType.SEND_EMAIL_TOOL,
    label: i18nLabel(
      msg({ message: 'Send Email', context: 'permissionFlag.label' }),
    ),
    description: i18nLabel(
      msg({
        message: 'Send emails via connected accounts',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconMail',
    ...RELEVANT_FOR_EVERYONE,
  },
  {
    key: PermissionFlagType.CREATE_CALENDAR_EVENT_TOOL,
    label: i18nLabel(
      msg({
        message: 'Create Calendar Event',
        context: 'permissionFlag.label',
      }),
    ),
    description: i18nLabel(
      msg({
        message: 'Create calendar events via connected accounts',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconCalendarEvent',
    ...RELEVANT_FOR_EVERYONE,
  },
  {
    key: PermissionFlagType.HTTP_REQUEST_TOOL,
    label: i18nLabel(
      msg({ message: 'HTTP Request', context: 'permissionFlag.label' }),
    ),
    description: i18nLabel(
      msg({
        message: 'Make HTTP requests to external APIs',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconApi',
    isRelevantForUsers: false,
    isRelevantForAgents: true,
    isRelevantForApiKeys: false,
  },
  {
    key: PermissionFlagType.CODE_INTERPRETER_TOOL,
    label: i18nLabel(
      msg({ message: 'Code Interpreter', context: 'permissionFlag.label' }),
    ),
    description: i18nLabel(
      msg({
        message: 'Run code to analyze files and data',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconCode',
    isRelevantForUsers: true,
    isRelevantForAgents: true,
    isRelevantForApiKeys: false,
  },
  {
    key: PermissionFlagType.IMPORT_CSV,
    label: i18nLabel(
      msg({ message: 'Import CSV', context: 'permissionFlag.label' }),
    ),
    description: i18nLabel(
      msg({
        message: 'Import data from CSV files',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconFileImport',
    ...RELEVANT_FOR_USERS_AND_API_KEYS,
  },
  {
    key: PermissionFlagType.EXPORT_CSV,
    label: i18nLabel(
      msg({ message: 'Export CSV', context: 'permissionFlag.label' }),
    ),
    description: i18nLabel(
      msg({
        message: 'Export data to CSV files',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconFileExport',
    ...RELEVANT_FOR_USERS_AND_API_KEYS,
  },
  {
    key: PermissionFlagType.CONNECTED_ACCOUNTS,
    label: i18nLabel(
      msg({ message: 'User Apps', context: 'permissionFlag.label' }),
    ),
    description: i18nLabel(
      msg({
        message: 'Manage own app preferences and accounts',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconApps',
    ...RELEVANT_FOR_USERS_ONLY,
  },
  {
    key: PermissionFlagType.PROFILE_INFORMATION,
    label: i18nLabel(
      msg({ message: 'Edit Profile', context: 'permissionFlag.label' }),
    ),
    description: i18nLabel(
      msg({
        message: 'Edit own profile information',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconUser',
    ...RELEVANT_FOR_USERS_ONLY,
  },
  {
    key: PermissionFlagType.VIEWS,
    label: i18nLabel(
      msg({ message: 'Manage Views', context: 'permissionFlag.label' }),
    ),
    description: i18nLabel(
      msg({
        message: 'Create, edit, and delete workspace views',
        context: 'permissionFlag.description',
      }),
    ),
    icon: 'IconTable',
    ...RELEVANT_FOR_EVERYONE,
  },
];

const ITEM_PERMISSION_FLAG_LABELS: Record<ItemPermissionFlagType, string> = {
  [ItemPermissionFlag.WORKFLOW_READ]: i18nLabel(
    msg({ message: 'See workflows', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.WORKFLOW_CREATE]: i18nLabel(
    msg({ message: 'Create workflows', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.WORKFLOW_CREATE_PRIVATE]: i18nLabel(
    msg({
      message: 'Create private workflows',
      context: 'permissionFlag.label',
    }),
  ),
  [ItemPermissionFlag.WORKFLOW_UPDATE]: i18nLabel(
    msg({ message: 'Edit workflows', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.WORKFLOW_DELETE]: i18nLabel(
    msg({ message: 'Delete workflows', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.WORKFLOW_RUN]: i18nLabel(
    msg({ message: 'Run workflows', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.WORKFLOW_SHARE]: i18nLabel(
    msg({ message: 'Share workflows', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.LOGIC_FUNCTION_READ]: i18nLabel(
    msg({ message: 'See functions', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.LOGIC_FUNCTION_CREATE]: i18nLabel(
    msg({ message: 'Create functions', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.LOGIC_FUNCTION_UPDATE]: i18nLabel(
    msg({ message: 'Edit functions', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.LOGIC_FUNCTION_DELETE]: i18nLabel(
    msg({ message: 'Delete functions', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.LOGIC_FUNCTION_RUN]: i18nLabel(
    msg({ message: 'Run functions', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.AGENT_READ]: i18nLabel(
    msg({ message: 'See agents', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.AGENT_CREATE]: i18nLabel(
    msg({ message: 'Create agents', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.AGENT_CREATE_PRIVATE]: i18nLabel(
    msg({ message: 'Create private agents', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.AGENT_UPDATE]: i18nLabel(
    msg({ message: 'Edit agents', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.AGENT_DELETE]: i18nLabel(
    msg({ message: 'Delete agents', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.AGENT_RUN]: i18nLabel(
    msg({ message: 'Run agents', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.AGENT_SHARE]: i18nLabel(
    msg({ message: 'Share agents', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.WEBHOOK_READ]: i18nLabel(
    msg({ message: 'See webhooks', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.WEBHOOK_CREATE]: i18nLabel(
    msg({ message: 'Create webhooks', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.WEBHOOK_UPDATE]: i18nLabel(
    msg({ message: 'Edit webhooks', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.WEBHOOK_DELETE]: i18nLabel(
    msg({ message: 'Delete webhooks', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.VIEW_READ]: i18nLabel(
    msg({ message: 'See views', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.VIEW_CREATE]: i18nLabel(
    msg({ message: 'Create views', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.VIEW_UPDATE]: i18nLabel(
    msg({ message: 'Edit views', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.VIEW_DELETE]: i18nLabel(
    msg({ message: 'Delete views', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.VIEW_SHARE]: i18nLabel(
    msg({ message: 'Share views', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.PAGE_READ]: i18nLabel(
    msg({ message: 'See pages', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.PAGE_CREATE]: i18nLabel(
    msg({ message: 'Create pages', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.PAGE_CREATE_PRIVATE]: i18nLabel(
    msg({ message: 'Create private pages', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.PAGE_UPDATE]: i18nLabel(
    msg({ message: 'Edit pages', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.PAGE_DELETE]: i18nLabel(
    msg({ message: 'Delete pages', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.PAGE_SHARE]: i18nLabel(
    msg({ message: 'Share pages', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.RECORD_LAYOUT_UPDATE]: i18nLabel(
    msg({
      message: 'Customize record pages and forms',
      context: 'permissionFlag.label',
    }),
  ),
  [ItemPermissionFlag.NAVIGATION_UPDATE]: i18nLabel(
    msg({
      message: 'Customize the workspace navigation',
      context: 'permissionFlag.label',
    }),
  ),
  [ItemPermissionFlag.FRONT_COMPONENT_CREATE]: i18nLabel(
    msg({
      message: 'Create front components',
      context: 'permissionFlag.label',
    }),
  ),
  [ItemPermissionFlag.FRONT_COMPONENT_UPDATE]: i18nLabel(
    msg({ message: 'Edit front components', context: 'permissionFlag.label' }),
  ),
  [ItemPermissionFlag.FRONT_COMPONENT_DELETE]: i18nLabel(
    msg({
      message: 'Delete front components',
      context: 'permissionFlag.label',
    }),
  ),
  [ItemPermissionFlag.INBOX_CHANNEL_OPEN]: i18nLabel(
    msg({ message: 'Open inbox channels', context: 'permissionFlag.label' }),
  ),
};

const ITEM_PERMISSION_FLAGS: StandardPermissionFlag[] = Object.values(
  ItemPermissionFlag,
).flatMap((key) =>
  BROAD_PERMISSION_FLAGS.filter(
    (broadPermissionFlag) =>
      broadPermissionFlag.key ===
      PERMISSION_FLAG_TYPE_BY_ITEM_PERMISSION_FLAG[key],
  ).map((broadPermissionFlag) => ({
    ...broadPermissionFlag,
    key,
    label: ITEM_PERMISSION_FLAG_LABELS[key],
    description: null,
  })),
);

const STANDALONE_ITEM_PERMISSION_FLAGS: StandardPermissionFlag[] = [
  {
    key: ItemPermissionFlag.VIEW_READ,
    label: ITEM_PERMISSION_FLAG_LABELS[ItemPermissionFlag.VIEW_READ],
    description: null,
    icon: 'IconTable',
    ...RELEVANT_FOR_EVERYONE,
  },
  {
    key: ItemPermissionFlag.PAGE_READ,
    label: ITEM_PERMISSION_FLAG_LABELS[ItemPermissionFlag.PAGE_READ],
    description: null,
    icon: 'IconLayoutDashboard',
    ...RELEVANT_FOR_EVERYONE,
  },
  {
    key: ItemPermissionFlag.INBOX_CHANNEL_OPEN,
    label: ITEM_PERMISSION_FLAG_LABELS[ItemPermissionFlag.INBOX_CHANNEL_OPEN],
    description: null,
    icon: 'IconHash',
    ...RELEVANT_FOR_EVERYONE,
  },
];

export const STANDARD_PERMISSION_FLAG_DEFINITIONS: StandardPermissionFlagDefinition[] =
  [
    ...BROAD_PERMISSION_FLAGS,
    ...ITEM_PERMISSION_FLAGS,
    ...STANDALONE_ITEM_PERMISSION_FLAGS,
  ].map((standardPermissionFlag, position) => {
    const grantingPermissionFlagType = getGrantingPermissionFlagType(
      standardPermissionFlag.key,
    );

    return {
      ...standardPermissionFlag,
      universalIdentifier:
        TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[standardPermissionFlag.key],
      permissionType:
        isDefined(grantingPermissionFlagType) &&
        TOOL_PERMISSION_FLAGS.includes(grantingPermissionFlagType)
          ? 'tool'
          : 'settings',
      position,
    };
  });
