import { PermissionIcon } from '@/settings/roles/role-permissions/object-overrides/components/PermissionIcon';
import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { getOperationLabel } from '@/settings/roles/role-permissions/object-overrides/utils/getOperationLabel';
import { SidePanelGroup } from '@/side-panel/components/SidePanelGroup';
import { type WorkflowAiAgentObjectPermission } from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/types/WorkflowAiAgentObjectPermission';
import { useLingui } from '@lingui/react/macro';
import { WorkflowAiAgentPermissionsGrantRow } from './WorkflowAiAgentPermissionsGrantRow';

type WorkflowAiAgentPermissionsCrudListProps = {
  operations: SettingsRoleObjectPermissionKey[];
  objectLabel: string;
  objectPermissions?: WorkflowAiAgentObjectPermission;
  readonly: boolean;
  onAddOperation: (operation: SettingsRoleObjectPermissionKey) => void;
};

export const WorkflowAiAgentPermissionsCrudList = ({
  operations,
  objectLabel,
  objectPermissions,
  readonly,
  onAddOperation,
}: WorkflowAiAgentPermissionsCrudListProps) => {
  const { t } = useLingui();

  return (
    <SidePanelGroup heading={t`CRUD`}>
      {operations.map((operation) => (
        <WorkflowAiAgentPermissionsGrantRow
          key={operation}
          label={getOperationLabel({ operation, objectLabel })}
          startIcon={<PermissionIcon operation={operation} />}
          isEnabled={objectPermissions?.[operation] ?? false}
          readonly={readonly}
          onAdd={() => onAddOperation(operation)}
        />
      ))}
    </SidePanelGroup>
  );
};
