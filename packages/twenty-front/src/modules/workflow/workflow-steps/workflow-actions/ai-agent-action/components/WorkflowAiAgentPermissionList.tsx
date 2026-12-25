import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { type RecordsPermissionAction } from 'twenty-shared/application';
import { SidePanelGroup } from '@/side-panel/components/SidePanelGroup';
import { isDefined } from 'twenty-shared/utils';
import { type WorkflowAiAgentObjectPermissionChange } from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/types/WorkflowAiAgentObjectPermissionChange';
import { type WorkflowAiAgentObjectPermission } from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/types/WorkflowAiAgentObjectPermission';
import { filterBySearchQuery } from '~/utils/filterBySearchQuery';
import {
  CRUD_PERMISSIONS,
  type WorkflowAiAgentCrudPermission,
} from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/constants/WorkflowAiAgentCrudPermissions';
import { WorkflowAiAgentPermissionsPermissionRow } from './WorkflowAiAgentPermissionsPermissionRow';
import { useLingui } from '@lingui/react/macro';

const CRUD_PERMISSION_ORDER = CRUD_PERMISSIONS.reduce<
  Record<RecordsPermissionAction, number>
>(
  (orderMap, permission, index) => {
    orderMap[permission.key] = index;
    return orderMap;
  },
  {} as Record<RecordsPermissionAction, number>,
);

type WorkflowAiAgentPermissionListProps = {
  readonly: boolean;
  objectPermissions: WorkflowAiAgentObjectPermission[];
  onDeletePermission?: (change: WorkflowAiAgentObjectPermissionChange) => void;
  searchQuery: string;
};

export const WorkflowAiAgentPermissionList = ({
  readonly,
  objectPermissions,
  onDeletePermission,
  searchQuery,
}: WorkflowAiAgentPermissionListProps) => {
  const { t } = useLingui();
  const { activeObjectMetadataItems: objectMetadataItems } =
    useFilteredObjectMetadataItems();

  const allObjectsLabel = t`all objects`;

  const sortedExistingPermissions = objectPermissions
    .reduce<
      Array<{
        objectMetadataId: string | null;
        objectLabel: string;
        permissionKey: RecordsPermissionAction;
        iconPermission: WorkflowAiAgentCrudPermission['iconPermission'];
        permissionLabel: string;
      }>
    >((permissions, objectPermission) => {
      const objectLabel = isDefined(objectPermission.objectMetadataId)
        ? objectMetadataItems.find(
            (item) => item.id === objectPermission.objectMetadataId,
          )?.labelPlural
        : allObjectsLabel;

      if (!isDefined(objectLabel)) {
        return permissions;
      }

      CRUD_PERMISSIONS.forEach((crud) => {
        if (objectPermission[crud.key]) {
          permissions.push({
            objectMetadataId: objectPermission.objectMetadataId,
            objectLabel,
            permissionKey: crud.key,
            iconPermission: crud.iconPermission,
            permissionLabel: crud.label(objectLabel),
          });
        }
      });

      return permissions;
    }, [])
    .sort((permissionA, permissionB) => {
      if (
        permissionA.objectMetadataId === permissionB.objectMetadataId &&
        permissionA.permissionKey !== permissionB.permissionKey
      ) {
        return (
          CRUD_PERMISSION_ORDER[permissionA.permissionKey] -
          CRUD_PERMISSION_ORDER[permissionB.permissionKey]
        );
      }

      const isPermissionAOnAllObjects = !isDefined(
        permissionA.objectMetadataId,
      );

      if (
        isPermissionAOnAllObjects !== !isDefined(permissionB.objectMetadataId)
      ) {
        return isPermissionAOnAllObjects ? -1 : 1;
      }

      return permissionA.objectLabel.localeCompare(permissionB.objectLabel);
    });

  const filteredPermissions = filterBySearchQuery({
    items: sortedExistingPermissions,
    searchQuery,
    getSearchableValues: (permission) => [
      permission.permissionLabel,
      permission.objectLabel,
    ],
  });

  if (filteredPermissions.length === 0) {
    return null;
  }

  return (
    <SidePanelGroup heading={t`CRUD`}>
      {filteredPermissions.map((permission) => (
        <WorkflowAiAgentPermissionsPermissionRow
          key={`${permission.objectMetadataId}-${permission.permissionKey}`}
          permission={{
            key: permission.permissionKey,
            iconPermission: permission.iconPermission,
            label: permission.permissionLabel,
          }}
          isEnabled={true}
          readonly={readonly}
          shouldShowDeleteButton={!readonly && isDefined(onDeletePermission)}
          onDelete={() =>
            onDeletePermission?.({
              objectMetadataId: permission.objectMetadataId,
              permissionKey: permission.permissionKey,
            })
          }
        />
      ))}
    </SidePanelGroup>
  );
};
