import {
  PermissionFlagType,
  SystemPermissionFlag,
  TOOL_PERMISSION_FLAGS,
} from 'twenty-shared/constants';

import { type PermissionFlagPermissionType } from 'src/engine/metadata-modules/permission-flag/constants/permission-flag-permission-type.constant';

export type StandardPermissionFlagDefinition = {
  key: PermissionFlagType;
  universalIdentifier: string;
  label: string;
  description: string | null;
  icon: string | null;
  permissionType: PermissionFlagPermissionType;
};

type StandardPermissionFlagMetadata = Pick<
  StandardPermissionFlagDefinition,
  'label' | 'description' | 'icon'
>;

const STANDARD_PERMISSION_FLAG_METADATA: Record<
  PermissionFlagType,
  StandardPermissionFlagMetadata
> = {
  [PermissionFlagType.API_KEYS_AND_WEBHOOKS]: {
    label: 'MCP & APIs',
    description: 'Manage MCP, API keys, and webhooks',
    icon: 'IconPlug',
  },
  [PermissionFlagType.WORKSPACE]: {
    label: 'Workspace',
    description: 'Set global workspace preferences',
    icon: 'IconSettings',
  },
  [PermissionFlagType.WORKSPACE_MEMBERS]: {
    label: 'Users',
    description: 'Add or remove users',
    icon: 'IconUsers',
  },
  [PermissionFlagType.ROLES]: {
    label: 'Roles',
    description: 'Define user roles and access levels',
    icon: 'IconLock',
  },
  [PermissionFlagType.DATA_MODEL]: {
    label: 'Data Model',
    description: 'Edit data structure and fields',
    icon: 'IconHierarchy',
  },
  [PermissionFlagType.SECURITY]: {
    label: 'Security',
    description: 'Manage security policies',
    icon: 'IconKey',
  },
  [PermissionFlagType.WORKFLOWS]: {
    label: 'Workflows',
    description: 'Manage workflows',
    icon: 'IconSettingsAutomation',
  },
  [PermissionFlagType.IMPERSONATE]: {
    label: 'Impersonate',
    description: 'Impersonate workspace users',
    icon: 'IconSpy',
  },
  [PermissionFlagType.SSO_BYPASS]: {
    label: 'SSO Bypass',
    description: 'Enable bypass options',
    icon: 'IconShield',
  },
  [PermissionFlagType.APPLICATIONS]: {
    label: 'Workspace Apps',
    description: 'Install and manage workspace apps',
    icon: 'IconApps',
  },
  [PermissionFlagType.MARKETPLACE_APPS]: {
    label: 'Marketplace Apps',
    description: 'Browse and install marketplace apps',
    icon: 'IconShoppingBag',
  },
  [PermissionFlagType.LAYOUTS]: {
    label: 'Layouts',
    description: 'Customize page layouts and UI structure',
    icon: 'IconAppWindow',
  },
  [PermissionFlagType.BILLING]: {
    label: 'Billing',
    description: 'Manage billing and subscriptions',
    icon: 'IconCreditCard',
  },
  [PermissionFlagType.AI_SETTINGS]: {
    label: 'AI',
    description: 'Create and configure AI agents',
    icon: 'IconSparkles',
  },
  [PermissionFlagType.AI]: {
    label: 'Ask AI',
    description: 'Chat with AI agents and use AI features',
    icon: 'IconSparkles',
  },
  [PermissionFlagType.VIEWS]: {
    label: 'Manage Views',
    description: 'Create, edit, and delete workspace views',
    icon: 'IconTable',
  },
  [PermissionFlagType.UPLOAD_FILE]: {
    label: 'Upload Files',
    description: 'Allow uploading files and attachments',
    icon: 'IconFileUpload',
  },
  [PermissionFlagType.DOWNLOAD_FILE]: {
    label: 'Download Files',
    description: 'Allow downloading files and attachments',
    icon: 'IconDownload',
  },
  [PermissionFlagType.SEND_EMAIL_TOOL]: {
    label: 'Send Email',
    description: 'Send emails via connected accounts',
    icon: 'IconMail',
  },
  [PermissionFlagType.CREATE_CALENDAR_EVENT_TOOL]: {
    label: 'Create Calendar Event',
    description: 'Create calendar events via connected accounts',
    icon: 'IconCalendarEvent',
  },
  [PermissionFlagType.HTTP_REQUEST_TOOL]: {
    label: 'HTTP Request',
    description: 'Make HTTP requests to external APIs',
    icon: 'IconApi',
  },
  [PermissionFlagType.CODE_INTERPRETER_TOOL]: {
    label: 'Code Interpreter',
    description: 'Run code to analyze files and data',
    icon: 'IconCode',
  },
  [PermissionFlagType.IMPORT_CSV]: {
    label: 'Import CSV',
    description: 'Allow importing data from CSV files',
    icon: 'IconFileImport',
  },
  [PermissionFlagType.EXPORT_CSV]: {
    label: 'Export CSV',
    description: 'Allow exporting data to CSV files',
    icon: 'IconFileExport',
  },
  [PermissionFlagType.CONNECTED_ACCOUNTS]: {
    label: 'User Apps',
    description: 'Manage own app preferences and accounts',
    icon: 'IconApps',
  },
  [PermissionFlagType.PROFILE_INFORMATION]: {
    label: 'Edit Profile',
    description: 'Edit own profile information',
    icon: 'IconUser',
  },
  [PermissionFlagType.READ_PRIVATE_CHANNELS]: {
    label: 'Read Private Channel Info',
    description:
      "Read the address, owner and account status of every member's channels, not their messages or events",
    icon: 'IconAt',
  },
  [PermissionFlagType.RUN_AS_WORKSPACE_MEMBER]: {
    label: 'Run as Workspace Member',
    description:
      'Run workflows bound to a personal connected account as the member who owns it',
    icon: 'IconSpy',
  },
};

export const STANDARD_PERMISSION_FLAG_DEFINITIONS: StandardPermissionFlagDefinition[] =
  Object.values(PermissionFlagType).map((key) => ({
    key,
    universalIdentifier: SystemPermissionFlag[key],
    ...STANDARD_PERMISSION_FLAG_METADATA[key],
    permissionType: TOOL_PERMISSION_FLAGS.includes(key) ? 'tool' : 'settings',
  }));
