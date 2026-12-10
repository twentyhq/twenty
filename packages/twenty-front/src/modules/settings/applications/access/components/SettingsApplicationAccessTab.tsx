import { useRefetchOnApplicationOperation } from '@/applications/hooks/useRefetchOnApplicationOperation';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SettingsOptionCardContentSelect } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSelect';
import { StyledSettingsSelectGroup } from '@/settings/components/SettingsOptions/StyledSettingsSelectGroup';
import { SettingsApplicationAccessAddObjectDropdown } from '@/settings/applications/access/components/SettingsApplicationAccessAddObjectDropdown';
import { SettingsApplicationAccessObjectRow } from '@/settings/applications/access/components/SettingsApplicationAccessObjectRow';
import { getApplicationAccess } from '@/settings/applications/access/utils/getApplicationAccess';
import { getNextApplicationAccessOperations } from '@/settings/applications/access/utils/getNextApplicationAccessOperations';
import { SettingsApplicationPendingPermissionsSection } from '@/settings/applications/components/SettingsApplicationPendingPermissionsSection';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { SettingsRolePermissionsObjectOperationsSelect } from '@/settings/roles/role-permissions/object-overrides/components/SettingsRolePermissionsObjectOperationsSelect';
import { OBJECT_OVERRIDE_TABLE_GRID_TEMPLATE_COLUMNS } from '@/settings/roles/role-permissions/object-overrides/constants/ObjectOverrideTableGridTemplateColumns';
import { SETTINGS_ROLE_OBJECT_LEVEL_PERMISSION_TO_ROLE_OBJECT_PERMISSION_MAPPING } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectLevelPermissionToRoleObjectPermissionMapping';
import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { useObjectMetadataItemsThatCanHavePermission } from '@/settings/roles/role-permissions/object-overrides/hooks/useObjectMetadataItemsThatCanHavePermission';
import { Table } from '@/ui/layout/table/components/Table';
import { TableBody } from '@/ui/layout/table/components/TableBody';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableFooter } from '@/ui/layout/table/components/TableFooter';
import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { useMutation, useQuery } from '@apollo/client/react';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { Section } from 'twenty-ui/components/layout';
import { IconDatabase } from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';
import {
  ApplicationRegistrationSourceType,
  FindOneApplicationDocument,
  type FindOneApplicationQuery,
  GetApplicationGrantRoleDocument,
  PermissionFlagType,
  UpdateApplicationGrantRoleDocument,
  UpsertApplicationGrantObjectPermissionsDocument,
} from '~/generated-metadata/graphql';

const ALL_OBJECTS_SELECT_WIDTH = 312;

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[8]};
`;

const StyledOverridesTable = styled.div`
  margin-top: ${themeCssVariables.spacing[4]};
`;

type SettingsApplicationAccessTabProps = {
  application: NonNullable<FindOneApplicationQuery['findOneApplication']>;
};

const toObjectPermissionInput = (
  objectMetadataId: string,
  operations?: SettingsRoleObjectPermissionKey[],
) => ({
  objectMetadataId,
  ...(isDefined(operations)
    ? Object.fromEntries(
        SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.map((operation) => [
          operation,
          operations.includes(operation),
        ]),
      )
    : {}),
});

const toReasons = (
  operations: SettingsRoleObjectPermissionKey[],
  reason: string,
): Partial<Record<SettingsRoleObjectPermissionKey, string>> =>
  Object.fromEntries(operations.map((operation) => [operation, reason]));

export const SettingsApplicationAccessTab = ({
  application,
}: SettingsApplicationAccessTabProps) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const { objectMetadataItemsThatCanHavePermission } =
    useObjectMetadataItemsThatCanHavePermission();
  const canManageApplications = useHasPermissionFlag(
    PermissionFlagType.APPLICATIONS,
  );
  const canManageRoles = useHasPermissionFlag(PermissionFlagType.ROLES);

  const grantRoleId = application.grantRoleId;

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
    applicationId: application.id,
    refetch: refetchGrantRole,
  });

  const refetchQueries = [
    {
      query: GetApplicationGrantRoleDocument,
      variables: { id: grantRoleId ?? '' },
    },
    { query: FindOneApplicationDocument, variables: { id: application.id } },
  ];

  const [upsertObjectPermissions] = useMutation(
    UpsertApplicationGrantObjectPermissionsDocument,
    { refetchQueries, awaitRefetchQueries: true },
  );
  const [updateRole] = useMutation(UpdateApplicationGrantRoleDocument, {
    refetchQueries,
    awaitRefetchQueries: true,
  });

  const grantRole = data?.getRole;

  if (!isDefined(grantRoleId) || !isDefined(grantRole)) {
    return null;
  }

  const isEditable =
    canManageApplications &&
    canManageRoles &&
    application.applicationRegistration?.sourceType !==
      ApplicationRegistrationSourceType.LOCAL;

  const access = getApplicationAccess({
    grantRole,
    requestedPermissions: application.requestedPermissions,
  });

  const objectMetadataItemById = new Map(
    objectMetadataItemsThatCanHavePermission.map((objectMetadataItem) => [
      objectMetadataItem.id,
      objectMetadataItem,
    ]),
  );

  const rows = access.objects
    .filter(({ objectMetadataId }) =>
      objectMetadataItemById.has(objectMetadataId),
    )
    .sort((first, second) =>
      (
        objectMetadataItemById.get(first.objectMetadataId)?.labelPlural ?? ''
      ).localeCompare(
        objectMetadataItemById.get(second.objectMetadataId)?.labelPlural ?? '',
      ),
    );

  const addableObjectMetadataItems = objectMetadataItemsThatCanHavePermission
    .filter(
      (objectMetadataItem) =>
        !access.objects.some(
          ({ objectMetadataId }) => objectMetadataId === objectMetadataItem.id,
        ),
    )
    .filter((objectMetadataItem) => !objectMetadataItem.isSystem);

  const runSave = async (save: () => Promise<unknown>) => {
    try {
      await save();
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
    }
  };

  // The role API replaces the role's whole object list, so untouched rows are sent back as they are
  const saveObjectPermissions = ({
    changedObjectMetadataId,
    operations,
    removedObjectMetadataId,
  }: {
    changedObjectMetadataId?: string;
    operations?: SettingsRoleObjectPermissionKey[];
    removedObjectMetadataId?: string;
  }) => {
    const existingObjectMetadataIds = (grantRole.objectPermissions ?? []).map(
      ({ objectMetadataId }) => objectMetadataId,
    );

    return runSave(() =>
      upsertObjectPermissions({
        variables: {
          upsertObjectPermissionsInput: {
            roleId: grantRoleId,
            objectPermissions: [
              ...existingObjectMetadataIds,
              ...(isDefined(changedObjectMetadataId) &&
              !existingObjectMetadataIds.includes(changedObjectMetadataId)
                ? [changedObjectMetadataId]
                : []),
            ]
              .filter(
                (objectMetadataId) =>
                  objectMetadataId !== removedObjectMetadataId,
              )
              .map((objectMetadataId) =>
                toObjectPermissionInput(
                  objectMetadataId,
                  objectMetadataId === changedObjectMetadataId
                    ? operations
                    : undefined,
                ),
              ),
          },
        },
      }),
    );
  };

  const handleAllObjectsChange = (
    nextOperations: SettingsRoleObjectPermissionKey[],
  ) => {
    const operations = getNextApplicationAccessOperations({
      access: access.allObjects,
      nextOperations,
    });

    void runSave(() =>
      updateRole({
        variables: {
          updateRoleInput: {
            id: grantRoleId,
            update: Object.fromEntries(
              SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.map((operation) => [
                SETTINGS_ROLE_OBJECT_LEVEL_PERMISSION_TO_ROLE_OBJECT_PERMISSION_MAPPING[
                  operation
                ],
                operations.includes(operation),
              ]),
            ),
          },
        },
      }),
    );
  };

  const handleAddObject = (objectMetadataItem: EnrichedObjectMetadataItem) =>
    void saveObjectPermissions({
      changedObjectMetadataId: objectMetadataItem.id,
      operations: ['canReadObjectRecords'],
    });

  const allObjectsPendingOperations = access.allObjects.required.filter(
    (operation) => !access.allObjects.granted.includes(operation),
  );

  return (
    <StyledContainer>
      {isDefined(application.pendingPermissions) &&
        isDefined(application.version) && (
          <SettingsApplicationPendingPermissionsSection
            applicationId={application.id}
            version={application.version}
            pendingPermissions={application.pendingPermissions}
          />
        )}
      <Section.Root>
        <Section.Header
          title={t`Objects`}
          description={t`What this app can do with records. What it asks for stays on; you can give it more.`}
        />
        <StyledSettingsSelectGroup controlWidth={ALL_OBJECTS_SELECT_WIDTH}>
          <Card.Root>
            <SettingsOptionCardContentSelect
              Icon={IconDatabase}
              title={t`All objects`}
              description={t`Applies to all objects before overrides`}
            >
              <SettingsRolePermissionsObjectOperationsSelect
                dropdownId={`settings-application-access-all-objects-${application.id}`}
                selectedOperations={access.allObjects.granted}
                onChange={handleAllObjectsChange}
                disabled={!isEditable}
                requiredOperationReasons={toReasons(
                  access.allObjects.required.filter((operation) =>
                    access.allObjects.granted.includes(operation),
                  ),
                  t`Requested by the app`,
                )}
                disabledOperationReasons={toReasons(
                  allObjectsPendingOperations,
                  t`Waiting for an admin to approve`,
                )}
              />
            </SettingsOptionCardContentSelect>
          </Card.Root>
        </StyledSettingsSelectGroup>
        <StyledOverridesTable>
          <Table>
            <TableRow
              gridTemplateColumns={OBJECT_OVERRIDE_TABLE_GRID_TEMPLATE_COLUMNS}
            >
              <TableHeader>{t`Overrides`}</TableHeader>
              <TableHeader>{t`Access`}</TableHeader>
              <TableHeader />
            </TableRow>
            <TableBody>
              {rows.length > 0 ? (
                rows.map(({ objectMetadataId, granted, required }) => {
                  const objectMetadataItem =
                    objectMetadataItemById.get(objectMetadataId);

                  if (!isDefined(objectMetadataItem)) {
                    return null;
                  }

                  return (
                    <SettingsApplicationAccessObjectRow
                      key={objectMetadataId}
                      objectMetadataItem={objectMetadataItem}
                      access={{ granted, required }}
                      isEditable={isEditable}
                      onChange={(operations) =>
                        void saveObjectPermissions({
                          changedObjectMetadataId: objectMetadataId,
                          operations,
                        })
                      }
                      onRemove={() =>
                        void saveObjectPermissions({
                          removedObjectMetadataId: objectMetadataId,
                        })
                      }
                    />
                  );
                })
              ) : (
                <TableCell color={themeCssVariables.font.color.tertiary}>
                  {t`Every object follows the all objects access.`}
                </TableCell>
              )}
            </TableBody>
          </Table>
          {isEditable && (
            <TableFooter>
              <SettingsApplicationAccessAddObjectDropdown
                applicationId={application.id}
                objectMetadataItems={addableObjectMetadataItems}
                onAdd={handleAddObject}
              />
            </TableFooter>
          )}
        </StyledOverridesTable>
      </Section.Root>
    </StyledContainer>
  );
};
