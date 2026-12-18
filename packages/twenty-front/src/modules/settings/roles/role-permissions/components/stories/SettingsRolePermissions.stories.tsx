import { DEFAULT_SETTINGS_DRAFT_ROLE } from '@/settings/roles/constants/DefaultSettingsDraftRole';
import { SettingsRolePermissions } from '@/settings/roles/role-permissions/components/SettingsRolePermissions';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { isDefined } from 'twenty-shared/utils';
import { ComponentDecorator } from 'twenty-ui/testing';
import { mockedRoles } from '~/testing/mock-data/generated/metadata/roles/mock-roles-data';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';

const SettingsRolePermissionsWrapper = (
  args: React.ComponentProps<typeof SettingsRolePermissions>,
) => {
  const setSettingsDraftRole = useSetAtomFamilyState(
    settingsDraftRoleFamilyState,
    args.roleId,
  );

  const role = mockedRoles.find((role) => role.id === args.roleId);

  if (isDefined(role)) {
    setSettingsDraftRole({ ...DEFAULT_SETTINGS_DRAFT_ROLE, ...role });
  }

  return (
    <SettingsRolePermissions
      roleId={args.roleId}
      areRecordPermissionsEditable={args.areRecordPermissionsEditable}
      arePermissionFlagsEditable={args.arePermissionFlagsEditable}
    />
  );
};

const meta: Meta<typeof SettingsRolePermissionsWrapper> = {
  title: 'Modules/Settings/Roles/RolePermissions/SettingsRolePermissions',
  component: SettingsRolePermissionsWrapper,
  decorators: [MemoryRouterDecorator, ComponentDecorator],
};

export default meta;
type Story = StoryObj<typeof SettingsRolePermissionsWrapper>;

export const Default: Story = {
  args: {
    roleId: mockedRoles[0].id,
    areRecordPermissionsEditable: true,
    arePermissionFlagsEditable: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const settingsPages = await canvas.findByRole('link', {
      name: /Settings pages/,
    });

    await expect(
      within(settingsPages).getByText('All, including later ones'),
    ).toBeVisible();
    await expect(canvas.getByRole('link', { name: /Actions/ })).toBeVisible();
    await expect(
      canvas.getByRole('switch', { name: 'Apps installed later' }),
    ).toBeChecked();
  },
};

export const ReadOnly: Story = {
  args: {
    roleId: mockedRoles[0].id,
    areRecordPermissionsEditable: false,
    arePermissionFlagsEditable: false,
  },
};

export const PendingRole: Story = {
  args: {
    roleId: 'newRoleId',
    areRecordPermissionsEditable: true,
    arePermissionFlagsEditable: true,
  },
};
