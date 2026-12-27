import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { getOperationLabel } from '@/settings/roles/role-permissions/object-overrides/utils/getOperationLabel';
import { type WorkflowAiAgentObjectPermission } from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/types/WorkflowAiAgentObjectPermission';
import { t } from '@lingui/core/macro';
import { type AiRunScope } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

// rows show the scope as written, not what all objects imply, so removing a row removes exactly that grant
export const getWorkflowAiAgentScopePermissions = ({
  scope,
  objectMetadataItems,
}: {
  scope: AiRunScope | undefined;
  objectMetadataItems: Pick<
    EnrichedObjectMetadataItem,
    'id' | 'universalIdentifier' | 'labelPlural'
  >[];
}): {
  objectPermissions: WorkflowAiAgentObjectPermission[];
  permissionFlagUniversalIdentifiers: string[];
  applicationUniversalIdentifiers: string[];
  otherPermissionLabels: string[];
} => {
  const findObjectMetadataItem = (objectUniversalIdentifier: string) =>
    objectMetadataItems.find(
      (item) => item.universalIdentifier === objectUniversalIdentifier,
    );

  const { objects = [], ...allRecordsPermissions } =
    scope?.recordsPermissions ?? {};

  const objectPermissions = objects.flatMap((objectRecordsPermissions) => {
    const objectMetadataItem = findObjectMetadataItem(
      objectRecordsPermissions.objectUniversalIdentifier,
    );

    return isDefined(objectMetadataItem)
      ? [{ ...objectRecordsPermissions, objectMetadataItem }]
      : [];
  });

  const deniedPermissionLabels = objectPermissions.flatMap(
    ({ objectMetadataItem, ...objectPermission }) =>
      SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.filter(
        (operation) => objectPermission[operation] === false,
      ).map((operation) => {
        const permissionLabel = getOperationLabel({
          operation,
          objectLabel: objectMetadataItem.labelPlural,
        });

        return t`${permissionLabel} (denied)`;
      }),
  );

  const fieldPermissionLabels = objects
    .filter(
      ({ unreadableFields = [], uneditableFields = [] }) =>
        unreadableFields.length > 0 || uneditableFields.length > 0,
    )
    .map(
      ({ objectUniversalIdentifier }) =>
        findObjectMetadataItem(objectUniversalIdentifier)?.labelPlural,
    )
    .filter(isDefined)
    .map((objectLabel) => t`Field permissions on ${objectLabel}`);

  return {
    objectPermissions: [
      { objectMetadataId: null, ...allRecordsPermissions },
      ...objectPermissions.map(
        ({ objectMetadataItem, ...objectRecordsPermissions }) => ({
          ...objectRecordsPermissions,
          objectMetadataId: objectMetadataItem.id,
        }),
      ),
    ],
    permissionFlagUniversalIdentifiers:
      scope?.permissionFlagUniversalIdentifiers ?? [],
    applicationUniversalIdentifiers: (scope?.applicationPermissions ?? [])
      .filter(({ canAccessApplication }) => canAccessApplication === true)
      .map(
        ({ applicationUniversalIdentifier }) => applicationUniversalIdentifier,
      ),
    otherPermissionLabels: [
      ...(scope?.canUpdateAllSettings ? [t`All settings`] : []),
      ...(scope?.canAccessAllTools ? [t`All tools`] : []),
      ...(scope?.canAccessAllApplications ? [t`All apps`] : []),
      ...deniedPermissionLabels,
      ...fieldPermissionLabels,
    ],
  };
};
