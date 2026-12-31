import {
  getGrantingPermissionFlagTypes,
  TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/application';
import {
  ItemPermissionFlag,
  TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/constants';

import { CUSTOM_WORKSPACE_APPLICATION_MOCK } from '@/object-metadata/hooks/__tests__/constants/CustomWorkspaceApplicationMock.test.constant';
import { type GetPermissionFlagsQuery } from '~/generated-metadata/graphql';

export const TWENTY_STANDARD_APPLICATION_MOCK = {
  ...CUSTOM_WORKSPACE_APPLICATION_MOCK,
  id: '3c7c4e1d-8f2a-4b6e-9d1c-5a0b7e2f4c18',
  name: 'Twenty',
  description: 'Twenty standard application',
  universalIdentifier: TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
};

const buildTwentyPermissionFlag = ({
  key,
  label,
  description,
  icon,
  permissionType,
  isRelevantForAgents = true,
  position,
}: {
  key: keyof typeof TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER;
  label: string;
  description: string;
  icon: string;
  permissionType: 'settings' | 'tool';
  isRelevantForAgents?: boolean;
  position: number;
}): GetPermissionFlagsQuery['getPermissionFlags'][number] => ({
  __typename: 'PermissionFlag',
  id: TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[key],
  universalIdentifier: TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[key],
  applicationId: TWENTY_STANDARD_APPLICATION_MOCK.id,
  key,
  label,
  description,
  icon,
  permissionType,
  isRelevantForUsers: true,
  isRelevantForAgents,
  isRelevantForApiKeys: true,
  position,
});

export const mockedPermissionFlags: GetPermissionFlagsQuery['getPermissionFlags'] =
  [
    buildTwentyPermissionFlag({
      key: 'API_KEYS_AND_WEBHOOKS',
      label: 'Developers',
      description: 'Manage API keys, webhooks, and apps',
      icon: 'IconCode',
      permissionType: 'settings',
      position: 0,
    }),
    buildTwentyPermissionFlag({
      key: 'WORKSPACE',
      label: 'Workspace',
      description: 'Set global workspace preferences',
      icon: 'IconSettings',
      permissionType: 'settings',
      position: 1,
    }),
    buildTwentyPermissionFlag({
      key: 'WORKFLOWS',
      label: 'Workflows',
      description: 'Manage workflows',
      icon: 'IconSettingsAutomation',
      permissionType: 'settings',
      position: 7,
    }),
    buildTwentyPermissionFlag({
      key: 'AI_SETTINGS',
      label: 'AI',
      description: 'Create and configure AI agents',
      icon: 'IconSparkles',
      permissionType: 'settings',
      position: 14,
    }),
    buildTwentyPermissionFlag({
      key: 'AI',
      label: 'Ask AI',
      description: 'Chat with AI agents and use AI features',
      icon: 'IconSparkles',
      permissionType: 'tool',
      isRelevantForAgents: false,
      position: 15,
    }),
    buildTwentyPermissionFlag({
      key: 'UPLOAD_FILE',
      label: 'Upload Files',
      description: 'Upload files and attachments',
      icon: 'IconFileUpload',
      permissionType: 'tool',
      isRelevantForAgents: false,
      position: 16,
    }),
    buildTwentyPermissionFlag({
      key: 'SEND_EMAIL_TOOL',
      label: 'Send Email',
      description: 'Send emails via connected accounts',
      icon: 'IconMail',
      permissionType: 'tool',
      position: 18,
    }),
    buildTwentyPermissionFlag({
      key: 'VIEWS',
      label: 'Manage Views',
      description: 'Create, edit, and delete views',
      icon: 'IconTable',
      permissionType: 'tool',
      position: 19,
    }),
    buildTwentyPermissionFlag({
      key: 'DATA_MODEL',
      label: 'Data Model',
      description: 'Edit CRM data structure and fields',
      icon: 'IconHierarchy',
      permissionType: 'settings',
      position: 5,
    }),
    ...Object.values(ItemPermissionFlag).map((itemPermissionFlag, index) =>
      buildTwentyPermissionFlag({
        key: itemPermissionFlag,
        label: itemPermissionFlag,
        description: '',
        icon: 'IconLock',
        permissionType: [
          undefined,
          'WORKFLOWS',
          'AI_SETTINGS',
          'LAYOUTS',
          'APPLICATIONS',
        ].includes(getGrantingPermissionFlagTypes(itemPermissionFlag)[0])
          ? 'settings'
          : 'tool',
        position: 20 + index,
      }),
    ),
  ];
