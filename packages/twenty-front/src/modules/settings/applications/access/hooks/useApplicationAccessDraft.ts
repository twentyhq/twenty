import { useRefetchOnApplicationOperation } from '@/applications/hooks/useRefetchOnApplicationOperation';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { type ApplicationAccessDraft } from '@/settings/applications/access/types/ApplicationAccessDraft';
import { applyApplicationAccessDraft } from '@/settings/applications/access/utils/applyApplicationAccessDraft';
import { getApplicationAccess } from '@/settings/applications/access/utils/getApplicationAccess';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { SETTINGS_ROLE_OBJECT_LEVEL_PERMISSION_TO_ROLE_OBJECT_PERMISSION_MAPPING } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectLevelPermissionToRoleObjectPermissionMapping';
import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { useMutation, useQuery } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import {
  ApplicationRegistrationSourceType,
  FindOneApplicationDocument,
  type FindOneApplicationQuery,
  GetApplicationGrantRoleDocument,
  PermissionFlagType,
  UpdateApplicationGrantRoleDocument,
  UpsertApplicationGrantObjectPermissionsDocument,
} from '~/generated-metadata/graphql';

const EMPTY_DRAFT: ApplicationAccessDraft = { objects: {} };

const toPermissionValues = (operations: SettingsRoleObjectPermissionKey[]) =>
  Object.fromEntries(
    SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.map((operation) => [
      operation,
      operations.includes(operation),
    ]),
  );

export const useApplicationAccessDraft = (
  application: FindOneApplicationQuery['findOneApplication'] | undefined,
) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const canManageApplications = useHasPermissionFlag(
    PermissionFlagType.APPLICATIONS,
  );
  const canManageRoles = useHasPermissionFlag(PermissionFlagType.ROLES);
  const [draft, setDraft] = useState<ApplicationAccessDraft>(EMPTY_DRAFT);
  const [isSaving, setIsSaving] = useState(false);

  const grantRoleId = application?.grantRoleId;

  const { data, refetch: refetchGrantRole } = useQuery(
    GetApplicationGrantRoleDocument,
    {
      variables: { id: grantRoleId ?? '' },
      skip: !isDefined(grantRoleId) || !canManageRoles,
      fetchPolicy: 'cache-and-network',
    },
  );

  // An upgrade rewrites the grant on the server, so it is refetched with the application
  useRefetchOnApplicationOperation({
    applicationId: application?.id,
    refetch: refetchGrantRole,
  });

  const refetchQueries = [
    {
      query: GetApplicationGrantRoleDocument,
      variables: { id: grantRoleId ?? '' },
    },
    {
      query: FindOneApplicationDocument,
      variables: { id: application?.id ?? '' },
    },
  ];

  const [upsertObjectPermissions] = useMutation(
    UpsertApplicationGrantObjectPermissionsDocument,
  );
  const [updateRole] = useMutation(UpdateApplicationGrantRoleDocument);

  const grantRole = data?.getRole;

  const savedAccess = isDefined(grantRole)
    ? getApplicationAccess({
        grantRole,
        requestedPermissions: application?.requestedPermissions,
      })
    : undefined;

  const access = isDefined(savedAccess)
    ? applyApplicationAccessDraft({ access: savedAccess, draft })
    : undefined;

  const isEditable =
    canManageApplications &&
    canManageRoles &&
    application?.applicationRegistration?.sourceType !==
      ApplicationRegistrationSourceType.LOCAL;

  const hasUnsavedChanges =
    isDefined(draft.allObjects) || Object.keys(draft.objects).length > 0;

  const setAllObjectsOperations = (
    operations: SettingsRoleObjectPermissionKey[],
  ) =>
    setDraft((currentDraft) => ({ ...currentDraft, allObjects: operations }));

  const setObjectOperations = (
    objectMetadataId: string,
    operations: SettingsRoleObjectPermissionKey[],
  ) =>
    setDraft((currentDraft) => ({
      ...currentDraft,
      objects: { ...currentDraft.objects, [objectMetadataId]: operations },
    }));

  const removeObject = (objectMetadataId: string) => {
    const isSaved = (grantRole?.objectPermissions ?? []).some(
      (objectPermission) =>
        objectPermission.objectMetadataId === objectMetadataId,
    );

    setDraft((currentDraft) => {
      const { [objectMetadataId]: _removedObject, ...otherObjects } =
        currentDraft.objects;

      return {
        ...currentDraft,
        objects: isSaved
          ? { ...otherObjects, [objectMetadataId]: null }
          : otherObjects,
      };
    });
  };

  const cancel = () => setDraft(EMPTY_DRAFT);

  // The role API replaces the role's whole object list, so untouched rows are sent back as they are
  const buildObjectPermissionsInput = () =>
    [
      ...new Set([
        ...(grantRole?.objectPermissions ?? []).map(
          ({ objectMetadataId }) => objectMetadataId,
        ),
        ...Object.keys(draft.objects),
      ]),
    ]
      .filter((objectMetadataId) => draft.objects[objectMetadataId] !== null)
      .map((objectMetadataId) => {
        const draftOperations = draft.objects[objectMetadataId];

        return {
          objectMetadataId,
          ...(isDefined(draftOperations)
            ? toPermissionValues(draftOperations)
            : {}),
        };
      });

  const save = async () => {
    if (!isDefined(grantRoleId) || !hasUnsavedChanges) {
      return;
    }

    setIsSaving(true);

    try {
      const hasObjectChanges = Object.keys(draft.objects).length > 0;

      if (isDefined(draft.allObjects)) {
        const allObjectsPermissionValues = toPermissionValues(draft.allObjects);

        await updateRole({
          variables: {
            updateRoleInput: {
              id: grantRoleId,
              update: Object.fromEntries(
                SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.map((operation) => [
                  SETTINGS_ROLE_OBJECT_LEVEL_PERMISSION_TO_ROLE_OBJECT_PERMISSION_MAPPING[
                    operation
                  ],
                  allObjectsPermissionValues[operation],
                ]),
              ),
            },
          },
          ...(hasObjectChanges
            ? {}
            : { refetchQueries, awaitRefetchQueries: true }),
        });
      }

      if (hasObjectChanges) {
        await upsertObjectPermissions({
          variables: {
            upsertObjectPermissionsInput: {
              roleId: grantRoleId,
              objectPermissions: buildObjectPermissionsInput(),
            },
          },
          refetchQueries,
          awaitRefetchQueries: true,
        });
      }

      setDraft(EMPTY_DRAFT);
      enqueueToast({ status: 'success', children: t`Access saved` });
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
    } finally {
      setIsSaving(false);
    }
  };

  return {
    access,
    savedAccess,
    isEditable,
    hasUnsavedChanges,
    isSaving,
    setAllObjectsOperations,
    setObjectOperations,
    removeObject,
    cancel,
    save,
  };
};
