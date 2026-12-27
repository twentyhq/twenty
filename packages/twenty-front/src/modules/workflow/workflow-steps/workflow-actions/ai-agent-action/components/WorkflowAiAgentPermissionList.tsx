import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { PermissionIcon } from '@/settings/roles/role-permissions/object-overrides/components/PermissionIcon';
import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { getOperationLabel } from '@/settings/roles/role-permissions/object-overrides/utils/getOperationLabel';
import { SidePanelGroup } from '@/side-panel/components/SidePanelGroup';
import { type WorkflowAiAgentObjectPermission } from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/types/WorkflowAiAgentObjectPermission';
import { type WorkflowAiAgentObjectPermissionChange } from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/types/WorkflowAiAgentObjectPermissionChange';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { filterBySearchQuery } from '~/utils/filterBySearchQuery';
import { WorkflowAiAgentPermissionsGrantRow } from './WorkflowAiAgentPermissionsGrantRow';

type WorkflowAiAgentPermissionListProps = {
  readonly: boolean;
  objectPermissions: WorkflowAiAgentObjectPermission[];
  onDeletePermission: (change: WorkflowAiAgentObjectPermissionChange) => void;
  searchQuery: string;
};

export const WorkflowAiAgentPermissionList = ({
  readonly,
  objectPermissions,
  onDeletePermission,
  searchQuery,
}: WorkflowAiAgentPermissionListProps) => {
  const { t } = useLingui();
  const { activeObjectMetadataItems } = useFilteredObjectMetadataItems();

  const permissions = objectPermissions
    .map((objectPermission) => ({
      objectPermission,
      objectLabel: isDefined(objectPermission.objectMetadataId)
        ? activeObjectMetadataItems.find(
            ({ id }) => id === objectPermission.objectMetadataId,
          )?.labelPlural
        : t`all objects`,
    }))
    .toSorted(
      (first, second) =>
        Number(isDefined(first.objectPermission.objectMetadataId)) -
          Number(isDefined(second.objectPermission.objectMetadataId)) ||
        (first.objectLabel ?? '').localeCompare(second.objectLabel ?? ''),
    )
    .flatMap(({ objectPermission, objectLabel }) =>
      isDefined(objectLabel)
        ? SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.filter(
            (operation) => objectPermission[operation],
          ).map((operation) => ({
            objectMetadataId: objectPermission.objectMetadataId,
            operation,
            label: getOperationLabel({ operation, objectLabel }),
          }))
        : [],
    );

  const filteredPermissions = filterBySearchQuery({
    items: permissions,
    searchQuery,
    getSearchableValues: ({ label }) => [label],
  });

  if (filteredPermissions.length === 0) {
    return null;
  }

  return (
    <SidePanelGroup heading={t`CRUD`}>
      {filteredPermissions.map(({ objectMetadataId, operation, label }) => (
        <WorkflowAiAgentPermissionsGrantRow
          key={`${objectMetadataId}-${operation}`}
          label={label}
          startIcon={<PermissionIcon operation={operation} />}
          isEnabled
          readonly={readonly}
          shouldShowDeleteButton={!readonly}
          onDelete={() => onDeletePermission({ objectMetadataId, operation })}
        />
      ))}
    </SidePanelGroup>
  );
};
