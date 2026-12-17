import { LightIconButton } from 'twenty-ui/components/input';
import { isDefined } from 'twenty-shared/utils';
import { ListItemButton } from 'twenty-ui/components/navigation';
import { ListItem } from 'twenty-ui/primitives/navigation';
import { IconTrash } from 'twenty-ui/icon';
import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';

type WorkflowAiAgentPermissionsGrantRowProps = {
  label: string;
  startIcon: ReactNode;
  isEnabled: boolean;
  readonly: boolean;
  shouldShowDeleteButton?: boolean;
  onAdd?: () => void;
  onDelete?: () => void;
};

export const WorkflowAiAgentPermissionsGrantRow = ({
  label,
  startIcon,
  isEnabled,
  readonly,
  shouldShowDeleteButton = false,
  onAdd,
  onDelete,
}: WorkflowAiAgentPermissionsGrantRowProps) => {
  const { t } = useLingui();
  const isClickable = !readonly && !isEnabled && isDefined(onAdd);
  const isDisabled = isEnabled && !shouldShowDeleteButton;
  const shouldShowTrashButton = isEnabled && shouldShowDeleteButton;

  if (isClickable) {
    return (
      <ListItemButton startIcon={startIcon} onClick={onAdd}>
        {label}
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
      {label}
    </ListItem>
  );
};
