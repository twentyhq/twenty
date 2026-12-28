import { SettingsApplicationPendingPermissionsSection } from '@/settings/applications/components/SettingsApplicationPendingPermissionsSection';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { ComponentDecorator } from 'twenty-ui/testing';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { PermissionFlagsDecorator } from '~/testing/decorators/PermissionFlagsDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { PermissionFlagType } from '~/generated-metadata/graphql';

const meta: Meta<typeof SettingsApplicationPendingPermissionsSection> = {
  title:
    'Modules/Settings/Applications/SettingsApplicationPendingPermissionsSection',
  component: SettingsApplicationPendingPermissionsSection,
  decorators: [
    ObjectMetadataItemsDecorator,
    PermissionFlagsDecorator,
    ToastDecorator,
    ComponentDecorator,
  ],
  args: {
    applicationId: '20202020-6a7b-4c3d-8e4f-000000000002',
    version: '2.0.0',
    pendingPermissions: {
      __typename: 'ApplicationPendingPermissions',
      recordsPermissions: {
        __typename: 'ApplicationPendingRecordsPermissions',
        canReadAllRecords: false,
        canCreateAllRecords: false,
        canUpdateAllRecords: false,
        canSoftDeleteAllRecords: false,
        canDestroyAllRecords: false,
        objects: [
          {
            __typename: 'ApplicationPendingObjectRecordsPermissions',
            objectMetadataId: '20202020-0000-4000-8000-000000000001',
            objectUniversalIdentifier:
              STANDARD_OBJECTS.company.universalIdentifier,
            canReadAllRecords: true,
            canCreateAllRecords: false,
            canUpdateAllRecords: true,
            canSoftDeleteAllRecords: false,
            canDestroyAllRecords: false,
          },
        ],
      },
      canUpdateAllSettings: false,
      canAccessAllTools: true,
      canAccessAllInboxChannels: false,
      canAccessAllApplications: false,
      applicationPermissions: [
        {
          __typename: 'ApplicationPendingApplicationPermission',
          applicationUniversalIdentifier:
            '20202020-6a7b-4c3d-8e4f-000000000003',
          canAccessApplication: true,
          canAccessAllPermissionFlags: false,
        },
      ],
      permissionFlagUniversalIdentifiers: [SystemPermissionFlag.WORKFLOWS],
    },
  },
};

export default meta;

type Story = StoryObj<typeof meta>;

export const ApprovableByAdmin: Story = {
  parameters: {
    permissionFlags: [
      PermissionFlagType.APPLICATIONS,
      PermissionFlagType.ROLES,
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(
      await canvas.findByText('Version 2.0.0 asks for more access'),
    ).toBeVisible();
    expect(canvas.getByRole('button', { name: 'Approve' })).toBeVisible();
  },
};

export const WaitingForAnAdmin: Story = {
  parameters: {
    permissionFlags: [PermissionFlagType.APPLICATIONS],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(
      await canvas.findByText(
        'Ask an admin who can manage apps and roles to approve.',
      ),
    ).toBeVisible();
  },
};
