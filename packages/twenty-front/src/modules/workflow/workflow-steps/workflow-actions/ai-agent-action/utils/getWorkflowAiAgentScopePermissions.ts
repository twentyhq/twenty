import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { CRUD_PERMISSIONS } from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/constants/WorkflowAiAgentCrudPermissions';
import { type WorkflowAiAgentObjectPermission } from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/types/WorkflowAiAgentObjectPermission';
import { t } from '@lingui/core/macro';
import { type AiRunScope } from 'twenty-shared/ai';
import { PERMISSION_FLAG_TYPE_BY_UNIVERSAL_IDENTIFIER } from 'twenty-shared/constants';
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
  permissionFlagKeys: string[];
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
      CRUD_PERMISSIONS.filter(
        ({ key }) => isDefined(objectPermission[key]) && !objectPermission[key],
      ).map(({ label }) => {
        const permissionLabel = label(objectMetadataItem.labelPlural);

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
    permissionFlagKeys: (scope?.permissionFlagUniversalIdentifiers ?? [])
      .map((universalIdentifier) =>
        PERMISSION_FLAG_TYPE_BY_UNIVERSAL_IDENTIFIER.get(universalIdentifier),
      )
      .filter(isDefined),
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
