import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { getRoleWithPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/utils/getRoleWithPermissionFlags';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { workflowAiAgentPermissionsIsAddingPermissionState } from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/states/workflowAiAgentPermissionsIsAddingPermissionState';
import { workflowAiAgentPermissionsIsSystemObjectsListOpenState } from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/states/workflowAiAgentPermissionsIsSystemObjectsListOpenState';
import { workflowAiAgentPermissionsSelectedObjectIdState } from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/states/workflowAiAgentPermissionsSelectedObjectIdState';
import { type WorkflowAiAgentObjectPermissionChange } from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/types/WorkflowAiAgentObjectPermissionChange';
import { applyWorkflowAiAgentScopeApplicationChange } from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/utils/applyWorkflowAiAgentScopeApplicationChange';
import { applyWorkflowAiAgentScopeObjectPermissionChange } from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/utils/applyWorkflowAiAgentScopeObjectPermissionChange';
import { isUndefined } from '@sniptt/guards';
import { type AiRunScope } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

type UseWorkflowAiAgentScopePermissionActionsParams = {
  scope: AiRunScope | undefined;
  onScopeChange: (scope: AiRunScope) => void;
};

export const useWorkflowAiAgentScopePermissionActions = ({
  scope,
  onScopeChange,
}: UseWorkflowAiAgentScopePermissionActionsParams) => {
  const { objectMetadataItems } = useFilteredObjectMetadataItems();
  const setWorkflowAiAgentPermissionsSelectedObjectId = useSetAtomState(
    workflowAiAgentPermissionsSelectedObjectIdState,
  );
  const setWorkflowAiAgentPermissionsIsAddingPermission = useSetAtomState(
    workflowAiAgentPermissionsIsAddingPermissionState,
  );
  const setWorkflowAiAgentPermissionsIsSystemObjectsListOpen = useSetAtomState(
    workflowAiAgentPermissionsIsSystemObjectsListOpenState,
  );

  const closeAddPermission = () => {
    setWorkflowAiAgentPermissionsIsAddingPermission(false);
    setWorkflowAiAgentPermissionsSelectedObjectId(undefined);
    setWorkflowAiAgentPermissionsIsSystemObjectsListOpen(false);
  };

  const changeObjectPermission = (
    { objectMetadataId, operation }: WorkflowAiAgentObjectPermissionChange,
    isGranted: boolean,
  ) => {
    const objectUniversalIdentifier = isDefined(objectMetadataId)
      ? objectMetadataItems.find((item) => item.id === objectMetadataId)
          ?.universalIdentifier
      : null;

    if (isUndefined(objectUniversalIdentifier)) {
      return;
    }

    onScopeChange(
      applyWorkflowAiAgentScopeObjectPermissionChange({
        scope,
        objectUniversalIdentifier,
        operation,
        isGranted,
      }),
    );
  };

  const changePermissionFlag = (
    permissionFlagUniversalIdentifier: string,
    isGranted: boolean,
  ) =>
    onScopeChange(
      getRoleWithPermissionFlags({
        role: scope ?? {},
        changeableUniversalIdentifiers: [permissionFlagUniversalIdentifier],
        grantedUniversalIdentifiers: isGranted
          ? [permissionFlagUniversalIdentifier]
          : [],
      }),
    );

  const changeApplication = (
    applicationUniversalIdentifier: string,
    isGranted: boolean,
  ) =>
    onScopeChange(
      applyWorkflowAiAgentScopeApplicationChange({
        scope,
        applicationUniversalIdentifier,
        isGranted,
      }),
    );

  return {
    onAddPermission: (change: WorkflowAiAgentObjectPermissionChange) => {
      changeObjectPermission(change, true);
      closeAddPermission();
    },
    onDeletePermission: (change: WorkflowAiAgentObjectPermissionChange) =>
      changeObjectPermission(change, false),
    onAddPermissionFlag: (permissionFlagUniversalIdentifier: string) => {
      changePermissionFlag(permissionFlagUniversalIdentifier, true);
      closeAddPermission();
    },
    onDeletePermissionFlag: (permissionFlagUniversalIdentifier: string) =>
      changePermissionFlag(permissionFlagUniversalIdentifier, false),
    onAddApplication: (applicationUniversalIdentifier: string) => {
      changeApplication(applicationUniversalIdentifier, true);
      closeAddPermission();
    },
    onDeleteApplication: (applicationUniversalIdentifier: string) =>
      changeApplication(applicationUniversalIdentifier, false),
  };
};
