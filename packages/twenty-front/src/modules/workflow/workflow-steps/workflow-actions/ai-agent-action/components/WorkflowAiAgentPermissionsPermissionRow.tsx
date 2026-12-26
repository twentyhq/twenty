import { PermissionIcon } from '@/settings/roles/role-permissions/object-overrides/components/PermissionIcon';
import { type WorkflowAiAgentCrudPermission } from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/constants/WorkflowAiAgentCrudPermissions';
import { isDefined } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { ListItemButton } from 'twenty-ui/components/navigation';
import { ListItem } from 'twenty-ui/primitives/navigation';
import { IconTrash } from 'twenty-ui/icon';
import { useLingui } from '@lingui/react/macro';

type WorkflowAiAgentPermissionsPermissionRowProps = {
  permission: Pick<WorkflowAiAgentCrudPermission, 'key' | 'iconPermission'> & {
    label: string;
  };
  isEnabled: boolean;
  readonly: boolean;
  shouldShowDeleteButton?: boolean;
  alwaysShowGranted?: boolean;
  onAdd?: () => void;
  onDelete?: () => void;
};

export const WorkflowAiAgentPermissionsPermissionRow = ({
  permission,
  isEnabled,
  readonly,
  shouldShowDeleteButton = true,
  alwaysShowGranted = false,
  onAdd,
  onDelete,
}: WorkflowAiAgentPermissionsPermissionRowProps) => {
  const { t } = useLingui();
  const isClickable = !readonly && !isEnabled && isDefined(onAdd);
  const isDisabled = isEnabled && !shouldShowDeleteButton;
  const shouldShowTrashButton = isEnabled && shouldShowDeleteButton;

  const startIcon = (
    <PermissionIcon
      permission={permission.iconPermission}
      state={alwaysShowGranted || isEnabled ? 'granted' : 'revoked'}
    />
  );

  if (isClickable) {
    return (
      <ListItemButton startIcon={startIcon} onClick={onAdd}>
        {permission.label}
      </ListItemButton>
    );
  }

  return (
    <ListItem
      startIcon={startIcon}
      disabled={isDisabled}
      actions={
        shouldShowTrashButton && (
          <LightIconButton aria-label={t`Remove permission`} onClick={onDelete}>
            <IconTrash />
          </LightIconButton>
        )
      }
    >
      {permission.label}
    </ListItem>
  );
};
