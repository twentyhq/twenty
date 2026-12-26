import { SidePanelGroup } from '@/side-panel/components/SidePanelGroup';
import { type WorkflowAiAgentCrudPermission } from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/constants/WorkflowAiAgentCrudPermissions';
import { type WorkflowAiAgentObjectPermissionChange } from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/types/WorkflowAiAgentObjectPermissionChange';
import { type WorkflowAiAgentObjectPermission } from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/types/WorkflowAiAgentObjectPermission';
import { WorkflowAiAgentPermissionsPermissionRow } from './WorkflowAiAgentPermissionsPermissionRow';
import { useLingui } from '@lingui/react/macro';

type WorkflowAiAgentPermissionsCrudListProps = {
  permissions: (Pick<
    WorkflowAiAgentCrudPermission,
    'key' | 'iconPermission'
  > & {
    label: string;
  })[];
  objectPermissions?: WorkflowAiAgentObjectPermission;
  readonly: boolean;
  onAddPermission?: (change: WorkflowAiAgentObjectPermissionChange) => void;
  objectMetadataId: string;
};

export const WorkflowAiAgentPermissionsCrudList = ({
  permissions,
  objectPermissions,
  readonly,
  onAddPermission,
  objectMetadataId,
}: WorkflowAiAgentPermissionsCrudListProps) => {
  const { t } = useLingui();
  return (
    <SidePanelGroup heading={t`CRUD`}>
      {permissions.map((permission) => {
        const isEnabled = objectPermissions?.[permission.key] ?? false;

        return (
          <WorkflowAiAgentPermissionsPermissionRow
            key={permission.key}
            permission={permission}
            isEnabled={isEnabled}
            readonly={readonly}
            shouldShowDeleteButton={false}
            alwaysShowGranted={true}
            onAdd={() =>
              onAddPermission?.({
                objectMetadataId,
                permissionKey: permission.key,
              })
            }
          />
        );
      })}
    </SidePanelGroup>
  );
};
