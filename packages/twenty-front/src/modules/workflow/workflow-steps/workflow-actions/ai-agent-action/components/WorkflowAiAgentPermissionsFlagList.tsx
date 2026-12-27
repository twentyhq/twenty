import { SidePanelGroup } from '@/side-panel/components/SidePanelGroup';
import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { ListItemIconContainer } from '@/ui/navigation/list-item/components/ListItemIconContainer';
import { useTheme } from 'twenty-ui/theme';
import { WorkflowAiAgentPermissionsGrantRow } from './WorkflowAiAgentPermissionsGrantRow';

type WorkflowAiAgentPermissionsFlagListProps = {
  title: string;
  permissions: SettingsRolePermissionsSettingPermission[];
  enabledPermissionFlagUniversalIdentifiers: string[];
  readonly: boolean;
  shouldShowDeleteButton?: boolean;
  onAddPermissionFlag?: (permissionFlagUniversalIdentifier: string) => void;
  onDeletePermissionFlag?: (permissionFlagUniversalIdentifier: string) => void;
};

export const WorkflowAiAgentPermissionsFlagList = ({
  title,
  permissions,
  enabledPermissionFlagUniversalIdentifiers,
  readonly,
  shouldShowDeleteButton = false,
  onAddPermissionFlag,
  onDeletePermissionFlag,
}: WorkflowAiAgentPermissionsFlagListProps) => {
  const theme = useTheme();

  if (permissions.length === 0) {
    return null;
  }

  return (
    <SidePanelGroup heading={title}>
      {permissions.map((permission) => (
        <WorkflowAiAgentPermissionsGrantRow
          key={permission.universalIdentifier}
          label={permission.label}
          startIcon={
            <ListItemIconContainer>
              <permission.Icon
                size={theme.icon.size.md}
                stroke={theme.icon.stroke.sm}
              />
            </ListItemIconContainer>
          }
          isEnabled={enabledPermissionFlagUniversalIdentifiers.includes(
            permission.universalIdentifier,
          )}
          readonly={readonly}
          shouldShowDeleteButton={shouldShowDeleteButton}
          onAdd={() => onAddPermissionFlag?.(permission.universalIdentifier)}
          onDelete={() =>
            onDeletePermissionFlag?.(permission.universalIdentifier)
          }
        />
      ))}
    </SidePanelGroup>
  );
};
