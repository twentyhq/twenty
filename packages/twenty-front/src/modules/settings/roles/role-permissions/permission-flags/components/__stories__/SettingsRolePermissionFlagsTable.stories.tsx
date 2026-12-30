import { SettingsRolePermissionFlagsTable } from '@/settings/roles/role-permissions/permission-flags/components/SettingsRolePermissionFlagsTable';
import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { IconSend, IconSettings } from 'twenty-ui/icon';
import { ComponentDecorator } from 'twenty-ui/testing';

const ROLE_ID = 'role-id';

const PERMISSIONS: SettingsRolePermissionsSettingPermission[] = [
  {
    universalIdentifier: 'configure-notifications-flag',
    applicationId: 'notifications-application-id',
    permissionType: 'settings',
    label: 'Configure notifications',
    description: 'Manage notification preferences',
    Icon: IconSettings,
    isRelevantForUsers: true,
    isRelevantForAgents: true,
    isRelevantForApiKeys: true,
  },
  {
    universalIdentifier: 'send-notification-flag',
    applicationId: 'notifications-application-id',
    permissionType: 'tool',
    label: 'Send notification',
    description: '',
    Icon: IconSend,
    isRelevantForUsers: true,
    isRelevantForAgents: true,
    isRelevantForApiKeys: true,
  },
];

const meta: Meta<typeof SettingsRolePermissionFlagsTable> = {
  title:
    'Modules/Settings/Roles/RolePermissions/SettingsRolePermissionFlagsTable',
  component: SettingsRolePermissionFlagsTable,
  decorators: [ComponentDecorator],
  args: {
    roleId: ROLE_ID,
    permissions: PERMISSIONS,
    isEditable: true,
    hasAllAccess: false,
  },
  beforeEach: () => {
    const roleAtom = settingsDraftRoleFamilyState.atomFamily(ROLE_ID);
    jotaiStore.set(roleAtom, {
      ...jotaiStore.get(roleAtom),
      permissionFlagUniversalIdentifiers: ['send-notification-flag'],
    });
  },
};

export default meta;
type Story = StoryObj<typeof SettingsRolePermissionFlagsTable>;

export const ToggleFlags: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const configure = await canvas.findByRole('checkbox', {
      name: 'Configure notifications',
    });
    const send = canvas.getByRole('checkbox', { name: 'Send notification' });
    await expect(
      canvas.getByText('Manage notification preferences'),
    ).toBeVisible();
    await expect(configure).not.toBeChecked();
    await expect(send).toBeChecked();
    await userEvent.click(configure);
    await expect(configure).toBeChecked();
    await userEvent.click(send);
    await expect(send).not.toBeChecked();
  },
};

export const ToggleAll: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggleAll = await canvas.findByRole('checkbox', {
      name: 'Toggle all permissions',
    });
    await userEvent.click(toggleAll);
    await expect(
      canvas.getByRole('checkbox', { name: 'Configure notifications' }),
    ).toBeChecked();
    await expect(
      canvas.getByRole('checkbox', { name: 'Send notification' }),
    ).toBeChecked();
    await userEvent.click(toggleAll);
    await expect(
      canvas.getByRole('checkbox', { name: 'Send notification' }),
    ).not.toBeChecked();
  },
};

export const AllAccess: Story = {
  args: { hasAllAccess: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const configure = await canvas.findByRole('checkbox', {
      name: 'Configure notifications',
    });
    await expect(configure).toBeChecked();
    await expect(configure).toHaveAttribute('aria-disabled', 'true');
    await expect(
      canvas.getByRole('checkbox', { name: 'Toggle all permissions' }),
    ).toHaveAttribute('aria-disabled', 'true');
  },
};

export const ReadOnly: Story = {
  args: { isEditable: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const configure = await canvas.findByRole('checkbox', {
      name: 'Configure notifications',
    });
    await userEvent.click(configure);
    await expect(configure).not.toBeChecked();
    await expect(
      canvas.getByRole('checkbox', { name: 'Send notification' }),
    ).toBeChecked();
  },
};

export const RequestedByApplication: Story = {
  args: {
    requiredUniversalIdentifiers: ['send-notification-flag'],
    requestingApplicationName: 'Lead enricher',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const requestedFlag = await canvas.findByRole('checkbox', {
      name: 'Send notification',
    });

    expect(canvas.getByText('Requested by Lead enricher')).toBeVisible();

    const toggleAll = canvas.getByRole('checkbox', {
      name: 'Toggle all permissions',
    });

    await userEvent.click(toggleAll);
    await userEvent.click(toggleAll);

    expect(requestedFlag).toBeChecked();
    expect(
      canvas.getByRole('checkbox', { name: 'Configure notifications' }),
    ).not.toBeChecked();
  },
};
